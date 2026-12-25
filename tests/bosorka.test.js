import test from 'node:test';
import assert from 'node:assert/strict';
import { dialogues, enemies, life, quests, zones, stepOf } from '../src/data/index.js';
import { QuestSystem } from '../src/quests/Quests.js';
import { EventBus } from '../src/core/EventBus.js';
import { Witch, worth } from '../src/quests/Witch.js';
import { nextSpot } from '../src/world/route.js';
import { readFileSync } from 'node:fs';

const MODELS = readFileSync(new URL('../src/render/models.js', import.meta.url), 'utf8');

const side = (id) => quests.side.find((q) => q.id === id);

test('okolo domu bosorky je päť druhov pascí a bránia ho štyri lietajúce klony', () => {
  const W = zones.les.witch; assert.equal(new Set(W.traps.map((t) => t[0])).size, 5); for (const [k] of W.traps) assert.ok(k === 'runa' || life.witch.traps[k], k);
  for (const [k, x, z] of W.traps) assert.ok(Math.hypot(x - W.arena[0], z - W.arena[1]) > (k === 'runa' ? 5 : 8), `${k} ${x},${z} neleží v aréne`);
  assert.equal(zones.les.groups.klony.length, 4); assert.ok(enemies.klon.lift > 0.5); assert.deepEqual(Object.values(enemies.klon.abilities).map((a) => a.id), ['flasa_s_elixirom', 'masozrave_kvety', 'cary_mary_fuk']);
});

test('druhá pytliakova úloha príde až po prvej', () => {
  const bus = new EventBus(), q = new QuestSystem({ data: quests, zones, bus, run() {} }); q.zone = 'les';
  assert.equal(q.sideFor('lubor').id, 's_stopy'); q.startSide(side('s_stopy')); assert.equal(q.sideFor('lubor'), undefined); q.finishSide(side('s_stopy')); assert.equal(q.sideFor('lubor').id, 's_bosorka');
});

test('bosorka v rozhovore kašle, ospravedlní sa a upozorní, že kompas je na jediné použitie', () => {
  const t = dialogues.fatamorgana.filter((l) => l.who === 'fatamorgana').map((l) => l.text).join(' '); assert.match(t, /Khe/); assert.match(t, /Odpusťte/); assert.match(t, /iba raz/); assert.match(t, /múdro/);
});

const game = (chests) => { const open = new Set(), g = { zone: { id: 'les' }, life: { kompas: 1 }, tell() {}, save() {}, audio: { play() {} }, fx: { dust() {} }, hero: { pos: { clone: () => ({ setY: () => ({}) }), y: 0 } }, data: { life }, bag: { items: [], get: (id) => ({ tier: +id.slice(1) }), in: () => chests, opened: (c) => open.has(c.id) } }; return { g, open, w: new Witch(g) }; };
test('kompas ukáže najcennejšiu truhlicu a dá sa použiť iba raz', () => {
  const C = [{ id: 'a', x: 1, z: 1, coins: 20 }, { id: 'b', x: 2, z: 2, item: 'x3', locked: true }, { id: 'c', x: 3, z: 3, item: 'x2' }], { g, open, w } = game(C);
  assert.ok(worth(C[1], g.bag) > worth(C[2], g.bag) && worth(C[2], g.bag) > worth(C[0], g.bag)); assert.equal(w.target(), null); assert.ok(w.use()); assert.equal(g.life.kompas, 'b'); assert.equal(w.target().x, 2); assert.equal(w.use(), false);
  open.add('c'); w.opened(C[2]); assert.equal(g.life.kompas, 'b'); w.opened(C[1]); assert.equal(g.life.kompas, 'prach'); assert.equal(w.target(), null); assert.equal(w.use(), false);
});
test('bez zatvorenej truhlice sa kompas nespotrebuje', () => { const { g, w } = game([]); assert.equal(w.use(), false); assert.equal(g.life.kompas, 1); });

test('Xavier a Džafar sa po každej návšteve presunú a nikdy nestoja na tom istom mieste', () => {
  const seen = []; for (const id of ['xavier', 'dzafar']) {
    const T = life.traders[id]; assert.ok(T.say.length >= 5); for (const l of T.say) assert.ok(l.every((x) => x.who === id && x.text)); for (const s of T.spots) { assert.ok(zones[s[0]], s[0]); if (s[4]) stepOf(s[4]); seen.push(s); } for (const [m] of T.animals) assert.ok(MODELS.includes(`  ${m}: () => beast(`), m);
    for (const step of [0, 9, 20, 49]) for (let i = 0; i < T.spots.length; i++) assert.notEqual(nextSpot(T.spots, i, step), i);
  }
  for (let i = 0; i < seen.length; i++) for (let j = 0; j < i; j++) assert.ok(seen[i][0] !== seen[j][0] || Math.hypot(seen[i][1] - seen[j][1], seen[i][2] - seen[j][2]) > 9);
  assert.match(life.traders.xavier.say.flat().map((l) => l.text).join(), /Džafar/); assert.match(life.traders.dzafar.say.flat().map((l) => l.text).join(), /Xavier/);
});

test('manželia o sebe hovoria a Wilburga so Štefanom sa zdôveria iba hrdinovi', () => {
  const says = (id) => life.chat[id].flatMap((v) => v.lines).map((l) => l.text).join(' ');
  for (const [a, re] of [['radim', /ženu Lenku/], ['lenka', /muž je kováč Radim/], ['ehtna', /žena Elina/], ['elina', /manžel, doktor Ehtna/], ['wilburga', /Štefan/], ['stefan', /Wilburga/]]) assert.match(says(a), re);
  assert.match(says('wilburga'), /ďalekohľad/i); for (const [id, list] of Object.entries(life.chat)) { assert.ok(dialogues.idle[id], id); for (const v of list) { if (v.after) stepOf(v.after); if (v.till) stepOf(v.till); } }
});
