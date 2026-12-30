import test from 'node:test';
import assert from 'node:assert/strict';
import { allLines } from '../src/data/lines.js';
import { allies, dialogues, enemies, life, quests, reached, romance, zones } from '../src/data/index.js';
import { EventBus } from '../src/core/EventBus.js';
import { QuestSystem, resolveEnding } from '../src/quests/Quests.js';
import { DialogueSystem } from '../src/quests/Dialogue.js';
import { PINT } from '../src/core/tab.js';
import { BOG, ICE, POOLS, pathDist } from '../src/world/paths.js';
import { readFileSync } from 'node:fs';
import plany from '../src/data/mapa/plany.json' with { type: 'json' };
import endings from '../src/data/endings.json' with { type: 'json' };

const homes = ['mesto', 'hrad'].flatMap((z) => zones[z].homes.map((h) => ({ ...h, zone: z })));
const inside = (h, x, z) => { const a = h.pos[2] * Math.PI / 180, dx = x - h.pos[0], dz = z - h.pos[1], u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a), [w, d] = h.size ?? [6.5, 8]; return Math.abs(u) < w / 2 && Math.abs(v) < d / 2; };

test('do domov sa dá vojsť a zamknutá je desatina', () => {
  const locked = homes.filter((h) => h.locked); assert.ok(homes.length >= 40, `iba ${homes.length} domov`);
  assert.ok(Math.abs(locked.length / homes.length - 0.1) < 0.02, `zamknutých ${locked.length} z ${homes.length}`);
  assert.equal(new Set(homes.map((h) => h.id)).size, homes.length); for (const h of locked) assert.ok([1, 2, 3].includes(h.locked), h.id);
});

test('domy sa neprekrývajú', () => {
  for (const [i, a] of homes.entries()) for (const b of homes.slice(i + 1)) if (a.zone === b.zone) assert.ok(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]) > 6, `${a.id} a ${b.id}`);
});

test('domy majú vnútro aj za hradbami a žiadny plný dom nestojí v dosahu hráča', () => {
  for (const [z, n] of [['pristav', 8], ['les', 1], ['baziny', 2], ['mraz', 1]]) { const L = zones[z].homes; assert.equal(L.length, n, z); for (const h of L) assert.ok(!h.locked && h.name && h.rovno, h.id); for (const [i, a] of L.entries()) for (const b of L.slice(i + 1)) assert.ok(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]) > 8, `${a.id} a ${b.id}`); }
  for (const [z, L] of Object.entries(plany)) assert.deepEqual(L.filter((k) => k[7]), [], `${z}: dom bez vnútra (homes v zones.json, potom npm run mapa)`);
  const b = zones.les.homes[0]; assert.equal(b.kuzlo, 'klony_porazene'); assert.deepEqual(b.pos, zones.les.witch.house); assert.match(life.witch.dom.list[0].text, /Foloktó\.$/);
});

test('obyvatelia stoja vo svojom dome a nikto nebýva za zámkom', () => {
  let n = 0; for (const z of Object.keys(zones)) for (const p of zones[z].npcs) { if (!p.home) continue; n++; const h = zones[z].homes.find((x) => x.id === p.home); assert.ok(h, `${p.id}: dom ${p.home}`); assert.ok(!h.locked, p.id); assert.ok(inside(h, p.pos[0], p.pos[1]), `${p.id} stojí mimo domu ${p.home}`); }
  assert.ok(n >= 12);
});

test('v krčme je plno, doma sa varí a deti sa hrajú', () => {
  const at = (h) => zones.mesto.npcs.filter((n) => n.home === h); assert.ok(at('krcma').length >= 6); assert.ok(at('krcma').some((n) => n.id === life.tavern.npc && n.pose === 'pour'));
  assert.ok(zones.mesto.npcs.some((n) => n.home && n.pose === 'stir')); assert.ok(zones.mesto.npcs.filter((n) => n.home && n.scale < 0.75).length >= 2);
  assert.ok(quests.side.filter((q) => q.giver === life.tavern.npc).length >= 2);
});

test('každá činnosť obyvateľov má svoju animáciu', () => {
  const src = readFileSync(new URL('../src/render/anim.js', import.meta.url), 'utf8'), loop = src.slice(src.indexOf('const LOOP'), src.indexOf('export const POSES')); for (const z of Object.values(zones)) for (const n of z.npcs) if (n.pose) assert.match(loop, new RegExp(`\\b${n.pose}: \\{`), `${n.id}: ${n.pose}`);
});

test('pivo na splátky: prvá hneď, dlh rastie a plná doska ďalšie nedovolí', () => {
  const T = life.tavern, tab = { debt: 0, n: 0 }; let coins = 1000, beers = 0; while (PINT.can(tab, T, coins)) { coins -= PINT.drink(tab, T); beers++; }
  assert.equal(beers, T.limit); assert.equal(1000 - coins, beers * T.price / T.parts); assert.ok(PINT.full(tab, T)); let n = 0; while (tab.debt > 0) { coins -= PINT.pay(tab, T, coins); n++; } assert.equal(n, T.limit * (T.parts - 1)); assert.equal(1000 - coins, beers * T.price);
  assert.ok(!PINT.can({ debt: 0, n: 0 }, T, PINT.part(T) - 1)); assert.equal(PINT.pay({ debt: 9 }, T, 2), 2);
});

test('do bažín aj mrazu vedie cesta z lesa a späť', () => {
  for (const id of ['baziny', 'mraz']) { const to = zones.les.portals.find((p) => p.to === id), back = zones[id].portals.find((p) => p.to === 'les'); assert.ok(to && back, id); assert.equal(to.arrive.length, 3); for (const p of [to, back]) assert.ok(Math.hypot(...p.arrive.slice(0, 2)) < 105, id); }
});

test('nič potrebné v bažinách neleží v kaluži', () => {
  const Z = zones.baziny, list = [...Z.props.map((p) => [p.tag, ...p.pos]), ...Z.npcs.map((n) => [n.id, ...n.pos]), ...Object.values(Z.groups).flat(), ...Z.ambient, ['štart', ...Z.spawn], ...Z.portals.map((p) => [p.to, ...p.pos])];
  for (const [id, x, z] of list) for (const [a, b, r] of POOLS) assert.ok(Math.hypot(a - x, b - z) > r + 0.6, `${id} (${x}, ${z}) je v kaluži ${a}, ${b}`);
  for (const p of BOG) for (let i = 0; i < p.length - 1; i++) for (let t = 0; t <= 1; t += 0.05) { const x = p[i][0] + (p[i + 1][0] - p[i][0]) * t, z = p[i][1] + (p[i + 1][1] - p[i][1]) * t; for (const [a, b, r] of POOLS) assert.ok(Math.hypot(a - x, b - z) > r, `chodník vedie cez kaluž ${a}, ${b}`); }
});

test('postavy nových krajov stoja pri chodníku', () => { for (const [id, P] of [['baziny', BOG], ['mraz', ICE]]) for (const n of zones[id].npcs.filter((x) => x.id !== 'ubrantal')) assert.ok(pathDist(n.pos[0], n.pos[1], P) < 14, n.id); });

test('v bažinách sú nebezpeční aj dobrí a niektorí potrebujú pomoc', () => {
  const Z = zones.baziny; assert.ok(Z.ambient.length > Z.npcs.length, 'väčšina má byť nebezpečná'); assert.ok(Z.npcs.filter((n) => n.helps && life.gifts[n.id]).length >= 2); assert.ok(quests.side.filter((q) => q.zone === 'baziny').length >= 3); assert.ok(enemies.bazo.boss);
});

const world = () => { const bus = new EventBus(), q = new QuestSystem({ data: quests, zones, bus, run() {} }); return { bus, q }; };
test('Bažov spor sa dá skončiť bojom aj mincami', () => {
  const { bus, q } = world(), s = quests.side.find((x) => x.id === 's_bazo'); q.enterZone('baziny'); q.startSide(s); bus.emit('flag:set', { flag: 'bazo_mier' }); assert.equal(q.side.s_bazo.state, 'active'); bus.emit('flag:set', { flag: 'bazo_hotovo' }); assert.equal(q.side.s_bazo.state, 'return');
  for (const [coins, n] of [[0, 2], [40, 3]]) { const ran = [], d = new DialogueSystem({ data: dialogues, bus: new EventBus(), run: (a) => ran.push(...a), can: (x) => coins >= x.coins }); d.play('bazo_uvod'); while (!d.current.choices) d.advance(); assert.equal(d.current.choices.length, n); d.choose(0); assert.ok(ran.some((a) => (coins ? a.do === 'pay' && a.n === 40 : a.do === 'spawn'))); }
});

test('vedľajšie úlohy nových krajov sa dajú splniť', () => {
  for (const s of quests.side.filter((x) => ['baziny', 'mraz'].includes(x.zone))) { const { bus, q } = world(), o = s.objective, Z = zones[s.zone]; q.step = quests.main.length - 1; q.enterZone(s.zone); for (const x of quests.side) if (x.id === s.needs || (x.giver === s.giver && x.id !== s.id) || (s.needs && x.giver === s.giver && quests.side.indexOf(x) < quests.side.indexOf(s))) q.side[x.id] = { state: 'done', n: 0 }; assert.equal(q.sideFor(s.giver)?.id, s.id); q.startSide(s); if (o.type === 'bring') assert.equal(o.miesta.length, o.count); else if (o.tag) assert.ok(Z.props.filter((p) => p.tag === o.tag).length >= (o.count ?? 1), s.id); if (o.type === 'flag') { assert.equal(q.side[s.id].state, 'active'); q.side[s.id].n = (o.count ?? 1) - 1; bus.emit('flag:set', { flag: o.flag }); } else for (let i = 0; i < o.count; i++) { assert.equal(q.side[s.id].state, 'active'); bus.emit(o.type === 'bring' ? 'quest:bring' : 'prop:used', { tag: o.tag, prop: { tag: o.tag } }); } assert.equal(q.side[s.id].state, 'return'); assert.ok(dialogues[s.doneDialogue] && (life.wait[s.id] ?? life.wait[s.giver]), s.id); q.finishSide(s); assert.equal(q.side[s.id].state, 'done'); }
});

test('Yetoslav je pokojný, kým ho niekto nepodpichne, a potom naháňa dlho', () => {
  const Y = life.yeti; assert.equal(Y.poke, 3); assert.ok(Y.calm.length >= Y.poke - 1); assert.ok(Y.rage >= 120, 'naháňačka má byť dlhá'); assert.ok(Y.chase.length >= 3); assert.equal(zones.mraz.lair.length, 3); assert.ok(allies.yetoslav.scale > 2); assert.ok(!zones.mraz.ambient.some(([t]) => t === 'yetoslav'), 'nesmie byť medzi nepriateľmi');
  const src = readFileSync(new URL('../src/quests/Yeti.js', import.meta.url), 'utf8'); assert.match(src, /Math\.floor\(h\.hp\) - 1/, 'úder nesmie zabiť');
});

test('láska začína v polovici hry, stupňuje sa a končí svadbou', () => {
  const S = romance.stages, at = S.map((s) => quests.main.findIndex((q) => q.id === s.after)); assert.equal(S.length, 5); assert.ok(at.every((n, i) => n >= 0 && (!i || n > at[i - 1]))); assert.ok(at[0] / quests.main.length >= 0.45, 'príliš skoro'); assert.ok(at[4] < quests.main.length - 2);
  const tender = /lásk|ľúb|miluj|srdc|pus|pobozk|zostarn/i;
  for (const [who, p] of Object.entries(romance.pairs)) { assert.equal(p.scenes.length, 5); assert.equal(p.barks.length, 5); const n = p.scenes.map((s, i) => [...s, ...p.barks[i].flat()].filter((l) => tender.test(JSON.stringify(l))).length); assert.ok(n[4] > n[0] && n[3] > n[0], `${who}: ${n}`); for (const s of p.scenes) { assert.ok(s.some((l) => l.who === who) && s.some((l) => l.who === 'belle')); } assert.ok(JSON.stringify(p.scenes).includes('"kiss"')); }
  assert.ok(!reached(at[0], S[0].after) || at[0] === 0); assert.match(resolveEnding({ won: true, partner: 'Gadin' }, endings).text.at(-1), /Gadin/); assert.ok(resolveEnding({ won: true, path: 'svadba', partner: 'Gadin' }, endings).text.some((t) => t.includes('Gadin'))); assert.ok(resolveEnding({ won: true }, endings).text.length < resolveEnding({ won: true, partner: 'Gadin' }, endings).text.length);
});

test('šaš má dosť vtipov a chodí iba po hrade', () => {
  const J = life.jester; assert.equal(J.zone, 'hrad'); assert.ok(J.jokes.length >= 10); assert.equal(new Set(J.jokes.map((j) => j[0].text)).size, J.jokes.length); for (const j of J.jokes) assert.ok(j.length >= 1); assert.ok(J.every[0] < J.every[1] && J.spots.length >= 8);
});

test('hrad má trónnu sieň s novými komnatami a služobníctvom', () => {
  const Z = zones.hrad; for (const r of ['hodovna', 'kralovnina', 'kupele', 'kuchyna', 'zbrojnica', 'hudobna']) assert.ok(JSON.stringify(Z.rooms).includes(r) || Z.rooms[r], r); for (const n of ['bernard', 'lenka', 'dorka', 'ondrej', 'kubo', 'cyril']) assert.ok(Z.npcs.some((x) => x.id === n) && dialogues.idle[n], n); assert.ok(Z.areas.tron);
});

test('nové repliky sú medzi nahrávanými', () => { const T = new Set([...allLines()].map((l) => (Array.isArray(l) ? l.at(-1) : l)).map((l) => `${l.who}|${l.text}`)); for (const t of life.tavern.say) assert.ok(T.has(`${life.tavern.npc}|${t}`)); for (const j of life.jester.jokes) for (const l of j) assert.ok(T.has(`sasko|${l.text}`)); });

test('každá postava a každý nepriateľ má svoj model', () => {
  const src = readFileSync(new URL('../src/render/models.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('const CATALOG'), src.indexOf('const KIND')) + ['pustne', 'prisery', 'gladioti', 'tongovi', 'opice'].map((f) => { const t = readFileSync(new URL(`../src/render/${f}.js`, import.meta.url), 'utf8'); return t.slice(t.search(/export const PUSTNE|export const PRISERY|export const GLADIOTI|export const TONGOVI|export const opice/)); }).join(', '), has = (m) => new RegExp(`(^|[\\s,{])['"]?${m}['"]?(\\(|:|,)`, 'm').test(body);
  const used = [...Object.values(zones).flatMap((z) => z.npcs ?? []), ...Object.values(enemies)].flatMap((x) => [x.model, x.form?.model]).filter(Boolean); assert.ok(used.length > 50); assert.ok(!has('bohus'));
  for (const m of new Set(used)) assert.ok(has(m), m);
});
