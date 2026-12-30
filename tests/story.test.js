import test from 'node:test';
import assert from 'node:assert/strict';
import { zones, quests, endings, dialogues, shadow, stepOf, triggers, life } from '../src/data/index.js';
import { EventBus } from '../src/core/EventBus.js';
import { QuestSystem, resolveEnding } from '../src/quests/Quests.js';
import { Road } from '../src/quests/Road.js';
import { DialogueSystem } from '../src/quests/Dialogue.js';
import { Triggers } from '../src/quests/Triggers.js';
import { nextPortal } from '../src/world/route.js';

test('hlavná línia sa dá dohrať iba udalosťami zo sveta', () => {
  const bus = new EventBus(), q = new QuestSystem({ data: quests, zones, bus, run: (_, done) => done?.() }); let guard = 0;
  while (q.step < quests.main.length && guard++ < 500) {
    if (!q.current) { q.side.p_vrak = { state: 'done' }; q.begin(); } // za koncom príbehu čaká Sľub vody na Marínin vrak
    const { zone, objective: o } = q.current; if (q.zone !== zone) q.enterZone(zone); const step = q.step;
    for (let i = 0; q.step === step && i < 40; i++) {
      if (o.type === 'kill') bus.emit('enemy:killed', { char: { group: o.groups[0] } });
      else if (o.type === 'reach') bus.emit('area:enter', { area: o.area });
      else if (o.type === 'talk') bus.emit('npc:talked', { npc: o.npc });
      else if (o.type === 'waves') bus.emit('quest:waves', {});
      else if (o.type === 'bring') bus.emit('quest:bring', { tag: o.tag });
      else if (o.type === 'flag') bus.emit('flag:set', { flag: o.flag });
      else bus.emit('prop:used', { prop: { tag: o.tag } });
    }
    assert.ok(q.step > step, `úloha ${quests.main[step].id} sa zasekla`);
  }
  assert.equal(q.step, quests.main.length);
});

test('šesť koncov podľa rozhodnutí a výsledku súbojov', () => {
  const E = (o) => resolveEnding({ hero: 'Gadin', ...o }, endings), got = [E({ won: true, path: 'spolu' }), E({ won: true, path: 'svadba', partner: 'Gadin' }), E({ won: true, path: 'domov' }), E({ won: true, path: 'straz' }), E({ won: true, path: 'hlas' }), E({ won: false })];
  assert.deepEqual(got.map((e) => e.id), ['GOOD_ENDING', 'WEDDING_ENDING', 'SHADOW_ENDING', 'SACRIFICE_ENDING', 'DARK_ENDING', 'BAD_ENDING']); assert.equal(Object.keys(endings).length, 6);
  for (const e of got) { assert.ok(e.kind && e.title && e.text.length); assert.ok(!e.text.join().match(/[{}]|undefined/), e.id); }
  assert.equal(E({ won: true, knelt: true }).id, 'BAD_ENDING'); assert.notEqual(E({ won: false, last: true }).text[0], E({ won: false }).text[0]);
});

test('posledná voľba ponúka svadbu iba zaľúbeným a každá cesta vedie k záveru', () => {
  const walk = (flag, picks) => { const ran = [], d = new DialogueSystem({ data: dialogues, bus: new EventBus(), flag, run: (a) => ran.push(...a) }); d.play('tmar_koniec'); for (let i = 0; i < 60 && d.active; i++) { if (d.current.choices) d.choose(picks.shift() ?? 0); else d.advance(); } return ran.filter((a) => a.do === 'ending' || a.do === 'travel').map((a) => a.path ?? a.to); };
  const F = (love) => (f) => (f[0] === '!' ? f.slice(1) !== 'laska' || !love : f === 'laska' && love);
  assert.deepEqual(walk(F(true), [0, 0]), ['svadba']); assert.deepEqual(walk(F(true), [0, 1]), ['spolu']); assert.deepEqual(walk(F(false), [0, 0]), ['spolu']); assert.deepEqual(walk(F(false), [1]), ['straz']); assert.deepEqual(walk(F(false), [2]), ['hlas']);
});

test('Tmar je v príbehu od začiatku a v boji odpovedajú tí, ktorých hráč stretol', () => {
  assert.ok(shadow.sightings.length >= 6); assert.ok(new Set(shadow.sightings.map((s) => s.zone)).size >= 4); for (const s of shadow.sightings) { assert.ok(zones[s.zone] && stepOf(s.from) <= stepOf(s.to), s.id); assert.ok(quests.main.slice(stepOf(s.from), stepOf(s.to) + 1).some((q) => q.zone === s.zone), `${s.id}: hrdina tam vtedy nie je`); }
  const set = new Set(JSON.stringify([dialogues, quests, zones]).match(/"flag":\s*"[a-z_]+"|"id":\s*"[a-z_]+"/g).map((x) => x.split('"')[3])); for (const v of [...shadow.voices, ...shadow.lost]) if (v.flag) assert.ok(set.has(v.flag), `príznak ${v.flag} nikto nenastaví`); assert.ok(shadow.voices.filter((v) => !v.flag).length >= 3);
});

test('šípka nájde cestu do každej zóny hlavnej línie', () => {
  let at = 'mesto'; quests.main.forEach((q, i) => { const open = (p) => (!p.after || i > stepOf(p.after)) && (!p.flag || p.flag === 'svadba'); if (q.zone !== at && !q.needs) { let z = at, n = 0; while (z !== q.zone && n++ < 8) { const p = nextPortal(zones, z, q.zone, open); assert.ok(p, `${q.id}: z ${z} niet cesty do ${q.zone}`); z = p.to; } assert.equal(z, q.zone); at = q.zone; } });
});

test('každý dialóg sa dá prejsť do konca každou voľbou', () => {
  for (const id of Object.keys(dialogues).filter((k) => k !== 'idle')) for (const pick of [0, 1]) {
    const d = new DialogueSystem({ data: dialogues, bus: new EventBus(), format: (s) => s, run() {} }); let ended = false; d.play(id, () => { ended = true; });
    for (let i = 0; i < 60 && d.active; i++) { const n = d.current.choices?.length; if (n) d.choose(Math.min(pick, n - 1)); else d.advance(); }
    assert.ok(ended, id);
  }
});

test('podmienená replika zaznie iba s príznakom', () => {
  const lines = (f) => { const d = new DialogueSystem({ data: dialogues, bus: new EventBus(), flag: (x) => x === f }); d.play('prisaha'); return d.lines.length; };
  assert.equal(lines('vargo_zije'), lines('nic') + 1);
});

test('po porážke Smilenusa sa Tmar naozaj postaví hráčovi', () => {
  const bus = new EventBus(), flags = {}, played = []; let step = 'm20'; const run = (l) => { for (const a of l) if (a.do === 'flag') { if (a.off) delete flags[a.id]; else flags[a.id] = true; } else if (a.do === 'dialogue') played.push(a.id); };
  new Triggers({ data: triggers, bus, game: { flags, run, quests: { get current() { return { id: step }; } } } }); const pick = (id) => run(dialogues[id].flatMap((l) => l.choices ?? []).find((c) => c.actions.some((a) => a.do === 'spawn')).actions);
  bus.emit('area:enter', { area: 'srdce' }); assert.equal(played.at(-1), 'smilenus_ponuka'); pick('smilenus_ponuka'); assert.ok(flags.final); run(quests.main.find((q) => q.id === 'm20').onComplete); assert.ok(!flags.final);
  step = 'f_tmar'; bus.emit('area:enter', { area: 'stred' }); assert.equal(played.at(-1), 'tmar_ponuka'); pick('tmar_ponuka'); const n = played.length; bus.emit('area:enter', { area: 'stred' }); assert.equal(played.length, n);
});

test('scenár: osudy Varga a Morvana v dobrom konci sa riadia rozhodnutiami hráča', () => {
  const T = (flags, hope = 5) => resolveEnding({ won: true, path: 'spolu', hope, flags }, endings).text.join(' ');
  assert.match(T({ vargo_zije: true, morvan_zije: true }), /Lujza ich rozdávala.*Morvan strážil bránu/); assert.match(T({ vargo_mrtvy: true, morvan_vyhnany: true }, 0), /popraviť.*Gadin po večeroch/); assert.doesNotMatch(T({ vargo_mrtvy: true, morvan_vyhnany: true }), /Lujza|strážil bránu/);
  const flags = new Set([...JSON.stringify([dialogues, quests]).match(/"flag":"\w+"/g), ...JSON.stringify(zones).match(/"raise":"\w+"/g).map((f) => f.replace('raise', 'flag')), '"flag":"lafta_poznany"' /* zdvihne ho koniec úlohy u_lafta, src/quests/Pust.js */, '"flag":"rad_vstup"' /* scéna Rádu, src/quests/Rad.js */]); for (const f of endings.GOOD_ENDING.fates) assert.ok(flags.has(`"flag":"${f.flag}"`), f.flag);
});

test('rozhovory na ceste: idú podľa voľby v hrobke, iba v pokoji a striedajú sa', () => {
  const said = [], g = { flags: {}, life: {}, data: { life }, bus: { emit: (_, l) => said.push(l) }, hud: {}, yeti: {}, wedding: {}, zone: { id: 'hrad' } }, r = new Road(g), go = (s) => { for (let i = 0; i < s; i++) r.tick(1); };
  go(2000); assert.equal(said.length, 0); g.flags.belle_verime = true; go(90); assert.equal(said.length, 0); g.fighting = true; go(500); assert.equal(said.length, 0); g.fighting = false; go(60); assert.deepEqual(said.map((l) => l.who), ['belle', 'gadin']);
  go(4000); const n = new Set(said.map((l) => l.text)).size; assert.equal(n, 12); assert.ok(said.length < 45); g.flags = { belle_tvrda: true }; said.length = 0; go(400); assert.ok(life.cesta.belle_tvrda.flat().some((l) => l.text === said[0].text));
});
