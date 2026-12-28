import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { life, zones } from '../src/data/index.js';
import { balance, openAir } from '../src/quests/ride.js';
import { FARM } from '../src/world/farm.js';
import { onFarm } from '../src/world/paths.js';
import { GLADES, RIM, rimAt } from '../src/world/forest.js';

// Vite číta JSON bez atribútu a obrázky ako adresy, Node nie.
registerHooks({ load: (url, ctx, next) => (url.endsWith('.json') ? { format: 'json', source: readFileSync(new URL(url)), shortCircuit: true } : /\.(bin|webp|png|mp3|css)(\?|$)/.test(url) ? { format: 'module', source: 'export default "";', shortCircuit: true } : next(url, ctx)) });
const { Traders } = await import('../src/quests/Traders.js');
const MODELS = readFileSync(new URL('../src/render/models.js', import.meta.url), 'utf8'), HUD = readFileSync(new URL('../src/ui/Hud.js', import.meta.url), 'utf8');
const stub = (coins) => { const g = { bag: { coins }, life: {}, saved: 0, save() { g.saved++; }, audio: { play() {} }, data: { life }, npcs: [] }; return g; };

test('Xavier predáva štyri mapy, každú iba raz', () => {
  assert.deepEqual(life.traders.xavier.maps.map((m) => [m.zone, m.price]), [['hrad', 23], ['baziny', 26], ['mesto', 28], ['les', 30]]); const g = stub(50), T = new Traders(g);
  assert.ok(T.buyMap('hrad')); assert.equal(g.bag.coins, 27); assert.ok(!T.buyMap('hrad')); assert.ok(!T.buyMap('mesto'), 'málo mincí'); assert.ok(T.buyMap('baziny')); assert.deepEqual(g.life.mapy, ['hrad', 'baziny']); assert.equal(g.saved, 2);
});
test('mapy ani minimapa neukazujú truhlice', () => { const src = readFileSync(new URL('../src/ui/mapa/VelkaMapa.js', import.meta.url), 'utf8'); assert.doesNotMatch(src, /chest|treasure/i); assert.doesNotMatch(HUD, /mapy|owns\(/); });
test('Džafarove koreniny majú správne ceny a účinky a každý kus vydrží raz', () => {
  const S = life.traders.dzafar.spices; assert.deepEqual(S.map((s) => s.price), [16, 20, 25, 28]); assert.equal(S[1].time, 15); assert.ok(S[1].buff.invulnerable); assert.ok(S[2].buff.recharge > 1); assert.equal(S[3].time, 30); assert.ok(S[3].buff.damage > 1 && S[3].buff.speed > 1);
  const buffs = [], g = stub(100), V = { clone: () => V, setY: () => V, y: 0 }; g.hero = { active: true, pos: V, cooldowns: {}, addBuff: (...a) => buffs.push(a), hp: 1, maxHp: 9 }; g.party = [g.hero]; g.fx = { healing() {}, burst() {}, fire() {} }; g.hud = { toast() {} }; const T = new Traders(g);
  assert.ok(!T.useSpice('vanilka')); assert.ok(T.buySpice('vanilka') && T.buySpice('bobkovy')); assert.ok(T.useSpice('vanilka')); assert.equal(g.hero.hp, 9); assert.ok(!T.useSpice('vanilka')); assert.ok(T.useSpice('bobkovy')); assert.equal(buffs[0][2], 15); assert.ok(!T.useSpice('bobkovy'));
});
test('farma má prasa, dve kravy, štyri sliepky a kohúta a poľovník býva na opačnom okraji', () => {
  assert.equal(life.farma.kravy.length, 2); assert.ok(life.farma.prasa); assert.match(readFileSync(new URL('../src/quests/Farm.js', import.meta.url), 'utf8'), /i < 4; i\+\+\) add\(\{ make: \(\) => makeHen\(i\)/); const M = zones.mesto, h = (id) => M.homes.find((x) => x.id === id), H = M.npcs.find((n) => n.id === 'helena');
  assert.ok(h('d_helena').pos[0] < -45 && h('d_polovnik').pos[0] > 45); assert.equal(h('d_polovnik').kind, 'polovnik'); for (const p of [H.pos, ...H.path]) assert.ok(onFarm(p[0], p[1])); for (const [x0, z0, x1, z1] of [FARM.pasture, FARM.pen]) for (const [x, z] of H.path) assert.ok(x < x0 || x > x1 || z < z0 || z > z1);
  assert.ok(M.npcs.some((n) => n.id === 'dollores')); for (const id of ['kubko', 'katka']) assert.ok(M.npcs.find((n) => n.id === id).scale < 0.5); assert.ok(life.polovnik.mesto && life.polovnik.les);
});
test('divá zver má modely a pasie sa vo väčšom lese, mimo jazera', () => {
  assert.ok(new Set(life.zver.stada.map((s) => s.model)).size >= 5); for (const s of life.zver.stada) { assert.match(MODELS, new RegExp(`  ${s.model}: \\(\\) =>`)); const [x, z, r] = s.home; assert.ok(Math.hypot(x, z) < rimAt(x, z) - 4, s.model); assert.ok(Math.hypot(x - 52, z) > 24.6 + r, `${s.model} v jazere`); assert.ok(life.zver.vidim[s.model]); }
  assert.ok(rimAt(GLADES.mustang[0], GLADES.mustang[1]) > RIM + 30);
});
test('na mustangovi sa dá udržať, ak hráč vyvažuje, a bez pomoci spadne', () => {
  const H = life.mustang.hold; for (let seed = 0; seed < 6; seed += 0.5) { const go = (f) => { const s = { t: 0, b: 0, v: 0, seed }; let r = 0; for (let i = 0; i < 600 && !r; i++) r = balance(s, f(s), 1 / 60, H); return [r, s.t]; }; assert.equal(go(() => 0)[0], -1, `seed ${seed}`); assert.equal(go((s) => (Math.abs(s.b) > 0.22 ? -Math.sign(s.b) : 0))[0], 1, `seed ${seed}`); }
});
test('kôň sa dá privolať iba vonku', () => {
  const g = { zone: { id: 'mesto', def: {} }, homes: {}, thief: {}, hero: { pos: { x: 0, z: 0 } } }, h = { get outside() { return openAir(g); } }; assert.ok(h.outside); g.homes.now = {}; assert.ok(!h.outside); g.homes.now = null; g.thief.night = true; assert.ok(!h.outside); g.thief.night = false; g.zone = { id: 'podsvetie', def: {} }; assert.ok(!h.outside);
  g.zone = { id: 'hrad', def: zones.hrad }; const at = (id) => { const [a, b, c, d] = zones.hrad.rooms[id]; g.hero.pos = { x: (a + c) / 2, z: (b + d) / 2 }; return h.outside; }; assert.ok(at('dolne')); assert.ok(!at('siena'));
});
