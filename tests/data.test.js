import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE, SLOTS, characters, enemies, zones, quests, dialogues, triggers, difficulty, stepOf, reached, rad } from '../src/data/index.js';
import { scaling, tuned } from '../src/combat/difficulty.js';
import { nextDoor, roomAt, waypoint } from '../src/world/route.js';
import { ABILITY_TYPES } from '../src/combat/abilities.js';
import { ICONS } from '../src/ui/icons.js';
import { QuestSystem } from '../src/quests/Quests.js';
import { EventBus } from '../src/core/EventBus.js';

const ACTIONS = new Set(['bark', 'dialogue', 'spawn', 'hope', 'xp', 'flag', 'perk', 'heal', 'ending', 'travel', 'kiss', 'pay', 'party']);
const near = (a, b) => Math.abs(a - b) < 1e-6;

test('hrateľné postavy majú 3 útoky, bonus, obranu a super podľa špecifikácie', () => {
  const spec = {
    gadin: ['bodnutie', 'drvivy_sek', 'hodenie_meca', 'superrychlost', 'stit', 'rozziarenie_meca_a_stitu'],
    mussuh: ['ohniva_gula', 'tornado', 'bleskove_paste', 'neviditelnost', 'carovne_steny', 'hnev_lesa'],
    belle: ['strela', 'dashkick', 'vybusna_strela', 'neznicitelna_korunka', 'korunka', 'dazd_sipov'],
  };
  for (const id of PLAYABLE) assert.deepEqual(SLOTS.map((s) => characters[id].abilities[s].id), spec[id]);
  assert.equal(characters.pirri.immortal, true);
});

test('každá schopnosť má známy typ a ikonu', () => {
  for (const [id, c] of [...Object.entries(characters), ...Object.entries(enemies)]) for (const [slot, a] of Object.entries(c.abilities)) {
    assert.ok(ABILITY_TYPES[a.type], `${id}.${slot}: typ ${a.type}`);
    if (PLAYABLE.includes(id)) assert.ok(ICONS[a.icon], `${id}.${slot}: ikona ${a.icon}`);
  }
});

test('rozdelenie sveta: väčšina v kráľovstve, potom les a podsvetie, a členenie lesa 43 / 33 / 24', () => {
  const sum = (g) => Object.values(zones).filter((z) => z.group === g).reduce((n, z) => n + z.share, 0);
  const K = sum('kralovstvo') + sum('kralovstvo2'); assert.ok(K > 0.6 && K < 0.72, `kráľovstvo ${K}`); assert.ok(Math.abs(sum('les') - 0.2) < 0.045 /* od Ríše faraóna je krajov za lesom o jeden viac */); assert.ok(sum('podsvetie') > 0.05 && sum('podsvetie') < 0.15);
  assert.equal(quests.main.length, 59); assert.equal(quests.side.filter((q) => !q.hero).length, 44); assert.equal(quests.side.filter((q) => q.hero).length, 8); for (const k of ['baziny', 'mraz']) assert.equal([...quests.main, ...quests.side].filter((q) => q.zone === k).length, 8, k);
  for (const k of ['mesto', 'hrad', 'les', 'baziny', 'mraz', 'pust', 'podsvetie', 'arena', 'pristav', 'ticho', 'svadba']) assert.ok(quests.main.some((q) => q.zone === k), `${k} nemá hlavnú úlohu`);
  assert.ok(zones.hrad.share >= zones.mesto.share, 'hrad a mesto nesú väčšinu príbehu');
  for (const s of zones.les.sectors) assert.ok(near((s.to - s.from) / 360, s.share), s.id);
  for (const [id, z] of Object.entries(zones)) assert.ok(near(quests.main.filter((q) => q.zone === id).length / quests.main.length, z.share), `úlohy v zóne ${id}`);
});

test('úlohy, dialógy a spúšťače odkazujú na existujúce veci', () => {
  const run = (list, zone, where) => { for (const a of list ?? []) { assert.ok(ACTIONS.has(a.do), `${where}: ${a.do}`); if (a.do === 'dialogue') assert.ok(dialogues[a.id], `${where}: dialóg ${a.id}`); if (a.do === 'spawn') assert.ok((zone ? [zones[zone]] : Object.values(zones)).some((z) => z.groups[a.group]), `${where}: skupina ${a.group}`); } };
  for (const q of [...quests.main, ...quests.side]) {
    const z = zones[q.zone], o = q.objective; run(q.onStart, q.zone, q.id); run(q.onComplete, null, q.id);
    if (o.type === 'reach') assert.ok(z.areas[o.area] || z.sectors?.some((s) => s.id === o.area), q.id);
    if (o.type === 'kill') for (const g of o.groups) assert.ok(z.groups[g]?.length, `${q.id}: ${g}`);
    if (o.type === 'talk') assert.ok(z.npcs.some((n) => n.id === o.npc) && dialogues[o.dialogue], q.id);
    if (o.tag && !['zbor', 'syry', 'karavana', 'kamziky'].includes(o.tag)) assert.ok(z.props.filter((p) => p.tag === o.tag).length >= (o.count ?? 1), `${q.id}: ${o.tag}`);
    if (q.giver) assert.ok(z.npcs.some((n) => n.id === q.giver) && dialogues[q.dialogue] && dialogues[q.doneDialogue], q.id);
  }
  for (const t of triggers) run(t.do, null, t.id);
  for (const z of Object.values(zones)) for (const g of [...Object.values(z.groups), z.ambient]) for (const [type] of g) assert.ok(enemies[type], type);
});

test('nepriatelia s postupom príbehu silnejú a odomykajú schopnosti', () => {
  const n = quests.main.length;
  for (const boss of [false, true]) for (let i = 1; i < n; i++) { const a = scaling(difficulty, i - 1, n, boss), b = scaling(difficulty, i, n, boss); assert.ok(b.hp > a.hp && b.damage > a.damage && b.speed > a.speed && b.skill > a.skill && b.cooldown < a.cooldown, `krok ${i}`); }
  for (const e of Object.values(enemies)) for (const a of Object.values(e.abilities)) if (a.from) stepOf(a.from);
  assert.equal(tuned(enemies.vojak, 0, stepOf).abilities.a2, undefined); assert.ok(tuned(enemies.vojak, n - 1, stepOf).abilities.a2); for (const t of difficulty.elite.types) assert.ok(enemies[t]); stepOf(difficulty.elite.from);
});

test('každý cieľ v hrade je dosiahnuteľný cez dvere, ktoré sú v tej chvíli otvorené', () => {
  const z = zones.hrad, at = (p) => ({ x: p[0], z: p[1] });
  for (const x of [...Object.values(zones)].flatMap((q) => [...(q.barriers ?? []), ...q.portals, ...q.npcs])) if (x.after) stepOf(x.after);
  for (const q of quests.main.filter((x) => x.zone === 'hrad')) {
    const o = q.objective, step = stepOf(q.id), goals = o.type === 'reach' ? [z.areas[o.area].pos] : o.type === 'talk' ? z.npcs.filter((n) => n.id === o.npc && reached(step, n.after)).map((n) => n.pos) : o.type === 'kill' ? o.groups.flatMap((g) => z.groups[g].map((e) => e.slice(1))) : z.props.filter((p) => p.tag === o.tag).map((p) => p.pos);
    assert.ok(goals.length, q.id);
    for (const g of goals) { let room = roomAt(z.rooms, at(z.spawn)); for (let i = 0; i < 12 && room !== roomAt(z.rooms, at(g)); i++) { const [x0, z0, x1, z1] = z.rooms[room], d = nextDoor(z, { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }, at(g)), b = z.barriers.find((v) => v.pos.join() === d.pos.join()); assert.ok(!b || reached(step, b.after), `${q.id}: dvere ${d.pos} sú zatvorené`); room = d.rooms.find((r) => r !== room); } assert.equal(room, roomAt(z.rooms, at(g)), q.id); }
  }
  const w = waypoint(z, { x: 0, z: 30 }, { x: 83, z: 24 }); assert.deepEqual([w.x, w.z], [44, 20]);
});

test('schopnosti premien sú známe a vyvolávané jednotky existujú', () => {
  for (const [id, c] of [...Object.entries(characters), ...Object.entries(enemies)]) { for (const f of Object.values(c.forms ?? {})) for (const a of Object.values(f.abilities)) assert.ok(ABILITY_TYPES[a.type], `${id}: ${a.type}`); for (const a of Object.values(c.abilities)) { if (a.unit) assert.ok(enemies[a.unit], a.unit); if (a.type === 'transform') assert.ok(c.forms[a.form], a.form); } }
});

test('každý, kto prehovorí, je postava alebo NPC a každé NPC má čo povedať', () => {
  const npcs = Object.values(zones).flatMap((z) => z.npcs), known = new Set([...Object.keys(characters), ...Object.keys(enemies), 'smilenus', 'napis', ...rad.clenovia.map((n) => n.id), ...npcs.map((n) => n.id)]);
  for (const [id, d] of Object.entries(dialogues)) if (id !== 'idle') for (const l of d) if (l.who) assert.ok(known.has(l.who), `${id}: ${l.who}`);
  for (const n of npcs) if (!n.silent) assert.ok(dialogues.idle[n.idle ?? n.id], n.id);
});

test('Fusalova rodina: traja aj štvrtý škriatok musia von, inak sa quest neuzavrie', () => {
  const q = quests.side.find((x) => x.id === 's_fusal'), z = zones.hrad, o = q.objective, who = z.props.filter((p) => p.tag === o.tag).map((p) => p.who);
  assert.deepEqual([...who].sort(), ['ho', 'nolkin', 'quv', 'tukta']); for (const w of who) assert.ok(o.lines[w] && z.npcs.some((n) => n.id === w && n.out === q.id)); assert.ok(z.areas[o.area]); for (const u of o.guards.units) assert.ok(enemies[u]);
  for (const [x, y] of o.guards.points) assert.ok(['temnica', 'dolne'].includes(roomAt(z.rooms, { x, z: y }))); assert.equal(nextDoor(z, { x: -66, z: 30 }, { x: 0, z: 74 }).pos[0], -44);
  const bus = new EventBus(), s = new QuestSystem({ data: quests, zones, bus, run: (_, d) => d?.() }); s.zone = 'hrad'; s.step = stepOf('m13'); assert.notEqual(s.sideFor('fusal')?.id, q.id); s.step++; assert.equal(s.sideFor('fusal').id, q.id); s.startSide(q);
  for (let i = 0; i < 4; i++) { assert.equal(s.side.s_fusal.state, 'active'); bus.emit('escort:out', { quest: q }); } assert.equal(s.side.s_fusal.state, 'return');
});
