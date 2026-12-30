import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { endings, life, quests, romance, zones, dialogues, zmeny, characters, upgrades } from '../src/data/index.js';
import { STEPS, transfer } from '../src/core/prenos.js';
import { nextSpot } from '../src/world/route.js';
import { EventBus } from '../src/core/EventBus.js';
import { QuestSystem, resolveEnding, storyFlag } from '../src/quests/Quests.js';
import { DialogueSystem } from '../src/quests/Dialogue.js';
import { Romance } from '../src/quests/Romance.js';
import { Road } from '../src/quests/Road.js';
import { Church } from '../src/quests/Church.js';
import { Kat } from '../src/quests/Kat.js';
import { wanted } from '../src/core/Score.js';
import music from '../src/data/music.json' with { type: 'json' };

const step = (id) => quests.main.findIndex((q) => q.id === id), side = (id) => quests.side.find((q) => q.id === id);
const Q = (hero, zone, at, done = []) => { const q = new QuestSystem({ data: quests, zones, bus: new EventBus(), run: () => {} }); q.hero = hero; q.zone = zone; q.step = at; for (const d of done) q.side[d] = { state: 'done', n: 0 }; return q; };

test('láska: v hre je jediný pár a v kóde ani dátach nezostal Mussuhov', () => {
  assert.deepEqual(Object.keys(romance.pairs), ['gadin']); const src = readdirSync(new URL('../src/quests/', import.meta.url)).map((f) => readFileSync(new URL(`../src/quests/${f}`, import.meta.url), 'utf8')).join('') + readFileSync(new URL('../src/Game.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src + JSON.stringify(dialogues), /par_mussuh/); assert.equal(endings.WEDDING_ENDING.only, 'Iba pre Belle a Gadina.');
  const g = (hero) => ({ hero: { id: hero, active: true }, party: ['belle', 'gadin', 'mussuh'].map((id) => ({ id, active: true })), life: { love: { n: 5 } }, flags: {}, quests: { step: 99 }, data: { romance, life } }); assert.ok(!new Romance(g('mussuh')).partner); assert.equal(new Romance(g('mussuh')).open, 0);
});
test('láska: starý postup Mussuha na svadbe sa vráti pred finále a nič nestratí', () => {
  const D = { characters, zones, quests, upgrades, zmeny }, base = { v: 1, hero: 'mussuh', prog: { level: 9, points: 2, up: {} }, flags: { vargo_zije: true, ano: true }, bag: { coins: 77 }, side: {}, life: { love: { n: 5 }, kon: 1 }, usedProps: {} };
  const wed = { ...base, zone: 'svadba', step: step('s_ulicka'), quest: 's_ulicka' }; for (const back of [undefined, { ...base, zone: 'podsvetie', step: step('m20'), quest: 'm20' }]) { const r = transfer({ ...wed, back }, D); assert.equal(r.save.quest, back ? 'm20' : 'f_tmar'); assert.notEqual(r.save.zone, 'svadba'); assert.equal(r.save.bag.coins, 77); assert.equal(r.save.flags.vargo_zije, true); assert.ok(!r.save.life.love && !r.save.flags.ano && r.save.life.kon === 1); assert.match(r.note, /Belle a Gadina/); }
  const b = transfer({ ...wed, hero: 'belle' }, D); assert.equal(b.save.quest, 's_ulicka'); assert.equal(b.save.life.love.n, 5);
});
test('pôvod: tri úlohy vidí iba Mussuh a idú po sebe', () => {
  const end = quests.main.length - 1; for (const h of ['belle', 'gadin']) for (const [z, npc] of [['les', 'neala'], ['hrad', 'stol'], ['les', 'ema']]) assert.equal(Q(h, z, end, ['x_koliska', 'x_stoly']).sideFor(npc), undefined);
  assert.equal(Q('mussuh', 'les', step('m10')).sideFor('neala'), undefined); assert.equal(Q('mussuh', 'les', step('m10') + 1).sideFor('neala').id, 'x_koliska'); assert.equal(Q('mussuh', 'hrad', end).sideFor('stol'), undefined); assert.equal(Q('mussuh', 'hrad', step('h_vespera') + 1, ['x_koliska']).sideFor('stol').id, 'x_stoly'); assert.equal(Q('mussuh', 'les', end, ['x_koliska']).sideFor('ema'), undefined); assert.equal(Q('mussuh', 'les', end, ['x_koliska', 'x_stoly']).sideFor('ema').id, 'x_mlyn');
  assert.deepEqual(['x_koliska', 'x_stoly', 'x_mlyn'].map((q) => [side(q).reward.xp, side(q).reward.points]), [[150, 1], [180, 1], [240, 2]]); assert.equal(side('x_mlyn').reward.flag, 'povod_hotovo'); assert.equal(zones.les.groups.mlyn.length, 4); assert.ok(zones.les.groups.mlyn.every(([t]) => t === 'tien'));
  const L = dialogues.bistusk_uvod, i = L.findIndex((l) => /^Les na teba nezabudol/.test(l.text)); assert.deepEqual(L.slice(i + 1, i + 3).map((l) => [l.who, l.if]), [['mussuh', 'povod_hotovo'], ['bistusk', 'povod_hotovo']]);
});
test('pôvod: Mussuh sa s Pirri rozpráva od začiatku a témy pribúdajú', () => {
  const run = (hero, sides, n) => { const said = [], g = { hero: { id: hero }, quests: { side: sides }, flags: {}, life: {}, data: { life }, bus: { emit: (_, l) => said.push(l.text) }, hud: {}, yeti: {}, wedding: {}, zone: { id: 'les' } }, r = new Road(g); for (let i = 0; i < n; i++) r.tick(1); return [said, r, g]; };
  assert.equal(run('belle', {}, 3000)[0].length, 0); assert.equal(run('mussuh', {}, 58)[0].length, 0); assert.equal(run('mussuh', {}, 61)[0][0], life.cesta.mussuh.start[0][0].text); const M = life.cesta.mussuh, count = (...k) => new Set(k.flatMap((x) => M[x]).flat().map((l) => l.text)).size; assert.equal(new Set(run('mussuh', {}, 5000)[0]).size, count('start'));
  const all = Object.fromEntries(['x_koliska', 'x_stoly', 'x_mlyn'].map((q) => [q, { state: 'done' }])); assert.equal(new Set(run('mussuh', all, 5000)[0]).size, count('start', 'x_koliska', 'x_stoly', 'x_mlyn')); const [said, r, g] = run('mussuh', {}, 50); for (const k of [{ fighting: true }, { zone: { id: 'ticho' } }, { yeti: { angry: true } }, { wedding: { here: true } }]) { const old = { ...g }; Object.assign(g, k); for (let i = 0; i < 400; i++) r.tick(1); Object.assign(g, { fighting: false }, old, { fighting: k.fighting ? false : old.fighting }); } assert.equal(said.length, 0);
});
test('Katov dom: úloha od Kuba na hrade, boj pred domom, hádanka a pivnica', () => {
  const q = side('s_kat'); assert.deepEqual([q.giver, q.requires, q.reward], ['kubo', 'h_kridlo', { xp: 170, points: 1, coins: 25 }]); assert.deepEqual(zones.hrad.groups.kat.map((g) => g[0]).sort(), ['straz', 'vojak', 'vojak', 'vojak']); const h = zones.hrad.homes.find((x) => x.id === life.kat.dom); assert.equal(h.kind, 'kat'); assert.equal(q.zone, 'hrad'); assert.equal(zones.pivnica.portals[0].to, 'hrad'); assert.ok(!Object.keys(dialogues).some((k) => k.startsWith('icbon_kat')));
  const [r] = dialogues.kat_hadanka; assert.deepEqual(r.choices.map((c) => [c.text, !!c.set]), [['Jama', true], ['Daň', false], ['Kráľova pýcha', false]]);
  const g = { quests: { side: { s_kat: { state: 'active' } } }, flags: {}, data: { life }, zone: { id: 'hrad' }, dialogue: { play: (_, end) => { n++; if (n === 4) g.flags.kat_dvere = true; end(); } }, audio: { play() {} }, hud: { quest() {} }, save() {} }; let n = 0; new Kat(g).ask(); assert.equal(n, 4);
});
test('kostol: babky prídu raz za šesť minút, nie v boji, v noci ani pri úlohách mesta', () => {
  const calls = [], g = { zone: { id: 'mesto' }, thief: {}, yeti: {}, quests: { step: 0, current: { id: 'm3' } }, life: {}, data: { life, quests } }, C = new Church(g); C.call = () => { calls.push(1); g.life.kostol = 0; }; const go = (n) => { for (let i = 0; i < n; i++) C.tick(1); };
  g.fighting = true; go(2000); g.fighting = false; g.thief.night = true; go(2000); g.thief.night = false; for (const id of ['t_odveta', 't_noc', 't_zvony']) { g.quests.current = { id }; go(2000); } assert.equal(calls.length, 0); g.quests.current = { id: 'm3' }; go(359); assert.equal(calls.length, 0); go(1); assert.equal(calls.length, 1); go(720); assert.equal(calls.length, 3);
});
test('kapela: hudba oblasti jej ustúpi, boju ustúpi ona a slávnostná skladba príde až po zvonoch', () => {
  for (const p of life.kapela.piesne) assert.ok(music.band.includes(p.id)); assert.deepEqual(wanted({ zone: 'mesto', band: 'kohut' }).list, ['kohut']); assert.equal(wanted({ zone: 'mesto', band: 'kohut', fight: true }).kind, 'fight'); assert.equal(life.kapela.piesne[2].after, 't_zvony'); assert.deepEqual(life.kapela.spots.map((s) => s[4]), [null, null, null, 't_odveta', null, null, 'm14']);
});
test('svadba: Lujza príde iba s otcom a žiadna nová úloha nedáva Nádej', () => {
  assert.equal(zones.svadba.npcs.find((n) => n.id === 'lujza').when, 'vargo_zije'); for (const id of ['x_koliska', 'x_stoly', 'x_mlyn', 's_kat']) for (const d of [side(id).dialogue, side(id).doneDialogue]) assert.doesNotMatch(JSON.stringify([dialogues[d], side(id)]), /hope/);
});
test('obchody: ceny máp a korenín sú po úprave', () => {
  assert.deepEqual(life.traders.xavier.maps.map((m) => m.price).sort(), [23, 26, 28, 30]); assert.deepEqual(life.traders.dzafar.spices.map((m) => m.price).sort(), [16, 20, 25, 28]); assert.match(life.traders.xavier.sold[0].text, /Bodky sú truhlice/);
});
/** Prehrá dialóg s danými príznakmi v danom kroku príbehu a vráti repliky. */
const said = (id, at, flags = {}) => { const q = { step: at, data: quests }, out = [], bus = new EventBus(); bus.on('dialogue:line', (l) => out.push([l.who, l.text])); const flag = (f) => (f[0] === '!' ? !flag(f.slice(1)) : storyFlag(f, q) ?? !!flags[f]), d = new DialogueSystem({ data: dialogues, bus, flag }); d.play(id); while (d.active) d.advance(); return out; };
test('strážca Srdca: s láskou hovorí text o tom druhom, u Mussuha chýba', () => {
  const T = (hero, partner) => resolveEnding({ won: true, path: 'straz', hero, partner }, endings).text.join(' '); assert.match(T('Belle', 'Gadin'), /Gadin nechal dvere/); assert.doesNotMatch(T('Belle', 'Gadin'), /Belle nechala/); assert.match(T('Gadin', 'Gadin'), /Belle nechala dvere/); assert.doesNotMatch(T('Gadin', 'Gadin'), /Gadin nechal/); assert.doesNotMatch(T('Mussuh', null), /dvere za trónom/); assert.equal(characters.belle.name, 'Belle');
});
test('pôvod: stoly, Bistuskov pád a mlyn hovoria podľa toho, čo sa už stalo', () => {
  for (const [at, a, b] of [[step('h_vespera') + 1, 'idem poraziť', 'Poraziť ideš'], [step('m19'), 'idem poraziť', 'Poraziť ideš'], [step('m19') + 1, 'som porazil', 'Porazil si'], [quests.main.length, 'som porazil', 'Porazil si']]) { const l = said('x_stoly_done', at); assert.equal(l.length, 3); assert.ok(l[0][0] === 'mussuh' && l[0][1].includes(a) && l[1][0] === 'pirri' && l[1][1].includes(b)); }
  for (const povod_hotovo of [false, true]) { const l = said('bistusk_koniec', step('m19') + 1, { povod_hotovo }), i = l.findIndex(([, t]) => t.endsWith('Kto ho bude držať teraz?')); assert.equal(l.length, povod_hotovo ? 10 : 8); assert.deepEqual(l.at(-2), ['mussuh', 'Drak.']); assert.equal(i, povod_hotovo ? 2 : 0); assert.deepEqual(l[i + 1], ['smilenus', 'Ja.']); if (povod_hotovo) assert.deepEqual(l.slice(0, 2).map((x) => x[0]), ['mussuh', 'bistusk']); }
  const m = said('x_mlyn_done', 0).map(([, t]) => t), i = m.findIndex((t) => /o tridsať rokov/.test(t)); assert.match(m[i + 1], /^Tridsať\? Veď má bradu/); assert.match(m[i + 2], /^Les si za každé kúzlo/); assert.match(m[i + 3], /^Mama ti na ten tanier vyškrabala meno/); assert.match(m[i + 4], /^Povedz mi ho potichu/); assert.equal(m[i + 5], 'Neplačem. Mám v oku múku.');
  for (const at of [step('t_zvony'), step('t_zvony') + 1]) { const l = said('ynudu_dakuje', at); assert.equal(l.length, 3); assert.match(l[0][1], /ten zvon bol/); }
});
test('kapela hrá najčastejšie v meste a uložená zastávka zo starej hry ostane na svojom mieste', () => {
  const L = life.kapela.spots; let i = 0, n = 0; for (let k = 0; k < 10; k++) { i = nextSpot(L, i, step('m14') + 1); n += L[i][0] === 'mesto'; } assert.ok(n > 5, `${n}`); const seen = []; i = 0; for (let k = 0; k < 7; k++) { seen.push(L[i][0]); i = nextSpot(L, i, 0); } assert.ok(seen.every((z) => z === 'mesto'));
  for (const [old, zone] of [[0, 'mesto'], [1, 'mesto'], [2, 'les'], [3, 'hrad']]) { const s = { life: { kapela: { i: old, n: 3 } } }; STEPS[4](s, { quests }); assert.equal(L[s.life.kapela.i][0], zone); }
});
test('Katov dom v rozohranej hre: hotová úloha ostane, rozrobená sa presunie na hrad a z pivnice sa vyjde tam, kam hráč smie', () => {
  const D = { characters, zones, quests, upgrades, zmeny }, save = (id, state) => ({ v: 3, hero: 'belle', zone: 'pivnica', quest: id, step: step(id), side: { s_kat: { state, n: 0 } }, flags: { kat_boj: true }, prog: {} });
  let r = transfer(save('m8', 'active'), D); assert.deepEqual([r.save.zone, r.save.side.s_kat.state, r.save.flags.kat_boj], ['mesto', 'active', true]); assert.ok(r.save.pos && r.note);
  r = transfer(save('m14', 'active'), D); assert.deepEqual([r.save.zone, r.save.side.s_kat.state, r.note], ['pivnica', 'active', null]); r = transfer({ ...save('m8', 'done'), zone: 'mesto' }, D); assert.deepEqual([r.save.zone, r.save.side.s_kat.state, r.note], ['mesto', 'done', null]);
});
