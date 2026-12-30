import test from 'node:test';
import assert from 'node:assert/strict';
import { medziStromami, miestoVPrirode } from '../src/world/volne.js';
import { CollisionMap } from '../src/world/CollisionMap.js';
import fs from 'node:fs';
import { characters, enemies, items, life, quests, stepOf, zones } from '../src/data/index.js';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';

// Moduly siahajú aj po vykresľovaní. Vo Vite sa JSON a súbory načítajú samy, tu im pomôže tento háčik.
registerHooks({
  resolve: (s, c, next) => (/\?|\.(bin|jpg|png|webp)$/.test(s) ? { url: 'data:text/javascript,export default ""', shortCircuit: true } : next(s, c)),
  load: (url, c, next) => (url.endsWith('.json') && c.importAttributes?.type !== 'json' ? { format: 'module', source: `export default ${readFileSync(new URL(url), 'utf8')}`, shortCircuit: true } : next(url, c)),
});
const { Thief } = await import('../src/quests/Thief.js'), { Unicorn } = await import('../src/quests/Unicorn.js'), { Quirks } = await import('../src/quests/Quirks.js');

/** Hra bez grafiky: dialógy skončia hneď, zaznamená sa iba to, čo sa povedalo a uložilo. */
const game = (over = {}) => {
  const said = [], noop = () => {}, npc = (id) => ({ id, pos: { x: 0, y: 0, z: 0 } }), g = {
    zone: { id: 'mesto' }, life: {}, data: { life, quests }, bag: { coins: 0 }, prog: { points: 0 }, xp: 0, time: 0, npcs: [], party: [], quests: { step: 99, side: {}, here: null }, hero: { pos: { x: 0, y: 0, z: 0, clone: () => ({}) }, idleT: 9 }, said, bus: { emit: (e, l) => said.push(l.text) }, audio: { play: noop }, fx: { healing: noop, burst: noop }, hud: { quest: noop, toast: noop }, romance: { add: noop }, wedding: {}, scene: { add: noop, remove: noop }, zoneMap: { heightAt: () => 0 }, traders: { s: () => ({}), here: ['xavier', 'dzafar'].map((id) => ({ id, npc: npc(id) })) },
    dialogue: { play: (id, end, lines) => { said.push(id); for (const l of lines) assert.ok(l.who && l.text, id); end?.(); } }, save: () => { g.saved = structuredClone(g.life); }, gainXp: (n) => { g.xp += n; }, coins: noop, ...over }; g.thief = new Thief(g); g.unicorn = new Unicorn(g); return g;
};

test('kupci sa obvinia navzájom, tri stopy oboch očistia a až potom sa čaká na noc', () => {
  for (const [a, b] of [['xavier', 'dzafar'], ['dzafar', 'xavier']]) {
    const g = game(), T = g.thief, N = (id) => ({ id }); assert.ok(T.offers(a) && T.offers(b)); assert.ok(T.talk(a, N(a))); assert.deepEqual([T.s.k, T.s.prvy], [1, a]); assert.ok(!T.offers(a) && T.offers(b)); T.talk(a, N(a)); assert.equal(T.s.k, 1, 'ten istý kupec dej neposunie');
    T.talk(b, N(b)); assert.equal(T.s.k, 2); assert.equal(T.marks.length, 3); for (const m of [...T.marks]) { assert.equal(T.s.k, 2); T.look(m); } assert.equal(T.s.k, 3); assert.ok(g.said.includes('kradez_zistenie')); assert.deepEqual(g.saved.kradez, T.s);
    T.set(4); T.talk(a, N(a)); assert.deepEqual([T.s.k, g.bag.coins, g.xp, g.prog.points], [5, life.kradez.reward.coins, life.kradez.reward.xp, 1]); assert.ok(!T.talk(a, N(a)), 'potom už iba obchodujú'); assert.equal(T.target(), null);
  }
});
test('nájdené stopy sa po návrate neukážu znova a pred úlohou Kradoš nezačne', () => {
  const g = game({ life: { kradez: { k: 2, prvy: 'xavier', voz: 1 } } }); g.thief.enter('mesto'); assert.deepEqual(g.thief.marks.map((m) => m.c.id), ['cesnak', 'plast']); g.thief.enter('mesto'); assert.equal(g.thief.marks.length, 2);
  g.life = {}; g.quests.step = 0; assert.ok(!g.thief.offers('xavier') && !g.thief.talk('xavier', {})); stepOf(life.kradez.after); assert.ok(enemies.upir.boss && enemies.upir.name === 'Kradoš');
});

test('jednorožec sa losuje v pätine príchodov do každého kraja, na slávnosti a v aréne nie', (t) => {
  const g = game(), U = g.unicorn; let n = 0, r = 0; t.mock.method(Math, 'random', () => (r++ % 100) / 100); for (const kde of ['les', 'hrad']) { n = 0; for (let i = 0; i < 100; i++) { U.enter(kde); n += U.ma; } assert.equal(n, 20, kde); } for (const kde of life.jednorozec.mimo) for (let i = 0; i < 100; i++) { U.enter(kde); assert.ok(!U.ma); } assert.equal(life.jednorozec.spots, undefined);
});
test('jednorožec: mimo lesa iba medzi dvadsiatimi stromami, nikdy pri hráčovi, pri bráne, v dome ani vo vode', () => {
  const mapa = (vyska = () => 0) => { const m = new CollisionMap({ bounds: { x: 60, z: 60 } }); m.heightAt = vyska; return m; }, zona = (stromy) => ({ meshes: [{ userData: {} }, { userData: { stromy } }] }), H = { x: -40, z: 0 }, brany = [[30, 30]], domy = [{ pos: [0, 40, 0], size: [8, 8] }], M = mapa();
  const haj = (n, x, z) => Array.from({ length: n }, (_, i) => [x + Math.sin(i * 2.4) * (2 + i * 0.5), 0, z + Math.cos(i * 2.4) * (2 + i * 0.5), 1, 0]), kde = (o) => miestoVPrirode({ id: 'hrad', zona: zona([]), map: M, hrdina: H, les: false, brany, domy, ...o });
  for (let i = 0; i < 20; i++) assert.equal(kde({ zona: zona(haj(19, 20, -10)) }), null);
  const S = haj(24, 20, -10); let ukazal = 0; for (let i = 0; i < 80; i++) { const p = kde({ zona: zona(S) }); if (!p) continue; ukazal++; assert.ok(S.filter((s) => Math.hypot(s[0] - p[0], s[2] - p[1]) <= 25).length >= 20); assert.ok(medziStromami(S, ...p)); } assert.ok(ukazal > 60);
  let volne = 0; for (let i = 0; i < 80; i++) { const p = kde({ id: 'les', les: true, map: mapa((x) => (x > 20 ? -2 : 0)) }); if (!p) continue; volne++; assert.ok(Math.hypot(p[0] - H.x, p[1] - H.z) > 18); assert.ok(Math.hypot(p[0] - 30, p[1] - 30) > 14); assert.ok(Math.hypot(p[0], p[1] - 40) > 7); assert.ok(p[0] <= 20, 'vo vode'); } assert.ok(volne > 60);
});
test('Fusal pribehne iba v lese, mimo neho po dare poradí Pirri', () => { const src = fs.readFileSync(new URL('../src/quests/Unicorn.js', import.meta.url), 'utf8'); assert.match(src, /if \(!this\.fusal && this\.vLese\) this\.call/); });
test('roh kúpi iba zachránená rodina, raz a za sto mincí', () => {
  const g = game({ life: { roh: 1 } }), U = g.unicorn, n = { id: 'quv' }; g.zone.id = 'hrad'; assert.ok(!U.offer(n)); g.quests.side.s_fusal = { state: 'active' }; assert.ok(!U.offer(n)); g.quests.side.s_fusal.state = 'done'; assert.ok(!U.offer({ id: 'radim' })); for (const id of ['fusal', 'quv', 'nolkin', 'tukta', 'ho']) assert.ok(U.offer({ id }), id);
  U.sell(); assert.deepEqual([g.bag.coins, g.life.roh], [100, 0]); U.sell(); assert.equal(g.bag.coins, 100); assert.ok(!U.offer(n)); const q = quests.side.find((s) => s.id === 's_fusal'); assert.equal(q.title, 'Fusalova rodina');
});

test('pohladenie Pirri vylieči partiu, potom si minútu oddýchne', () => {
  const c = (o) => ({ active: true, pos: { x: 0, y: 0, z: 0, clone: () => ({}) }, hp: 10, maxHp: 100, mana: 0, maxMana: 50, ...o }), hero = c(), cat = c({ immortal: true }), g = game({ hero, party: [hero, c(), cat] }), Q = new Quirks(g); Q.stroke(); assert.ok(g.party.every((x) => x.hp === 100 && x.mana === 50)); hero.hp = 5; g.time = 59; Q.stroke(); assert.equal(hero.hp, 5); g.time = 61; Q.stroke(); assert.equal(hero.hp, 100);
});
test('Gadin má prilbu iba v boji: hore ide hneď, dole až po chvíli', () => {
  const g = game({ fighting: false }), Q = new Quirks(g), c = { hitT: 0 }, on = [], r = { parts: { helm: [] }, mask: (v) => on.push(v) }; Q.helm(c, r, 0.1); assert.equal(on.at(-1), false); g.fighting = true; Q.helm(c, r, 0.016); assert.equal(on.at(-1), true); g.fighting = false; Q.helm(c, r, 1); assert.equal(on.at(-1), true); Q.helm(c, r, 2); assert.equal(on.at(-1), false);
});
test('Pišta spí pred hradom, škola má učiteľa aj žiakov a každý hrdina svoju zbraň', () => {
  const p = zones.hrad.npcs.find((n) => n.id === 'pista'); assert.equal(p.pose, 'sleep'); assert.match(life.chat.pista[0].lines.map((l) => l.text).join(' '), /Chrrr.*Mami, nechaj ma spať!/); assert.deepEqual(zones.mesto.npcs.filter((n) => n.home === 'skola').map((n) => n.id).sort(), ['icbon', 'jurko', 'robko', 'terezka']);
  assert.match(characters.belle.weapon, /[Kk]uša/); assert.match(characters.gadin.weapon, /[Dd]iamantový meč/); assert.match(characters.mussuh.weapon, /[Čč]arovná palica/); assert.equal(JSON.stringify(items).match(/"m_lesna":\{[^}]*"kind":"(\w+)"/)[1], 'palica');
});
