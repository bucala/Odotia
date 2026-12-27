import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CollisionMap } from '../src/world/CollisionMap.js';
import { DIM, Spiral } from '../src/world/veza.js';
import { Veza, pull, sway } from '../src/quests/Veza.js';
import { QuestSystem, storyFlag } from '../src/quests/Quests.js';
import { EventBus } from '../src/core/EventBus.js';
import { Ambience } from '../src/core/ambience.js';
import { Bag } from '../src/quests/Bag.js';
const read = (n) => JSON.parse(fs.readFileSync(new URL(`../src/data/${n}.json`, import.meta.url)));
const quests = read('quests'), zones = read('zones'), items = read('items'), life = read('life'), def = zones.mesto.veza;
const setup = () => { const map = new CollisionMap({ bounds: { x: 60, z: 64 } }), sp = new Spiral(def); map.tower = sp; map.add({ x: sp.x, z: sp.z, r: DIM.RO, h: 20, veza: true }); return { map, sp, go: (p, x, z) => { p.x += x; p.z += z; map.resolve(p, 0.45); map.ground(p); } }; };
/** Kráča po schodoch `dir` smerom, kým nedosiahne `end`. Vráti najväčší skok vo výške. */
function walk({ sp, go }, p, dir, end) { let jump = 0; for (let i = 0; i < 1500 && !end(p); i++) { const [r, f] = sp.polar(p), a = f + sp.a0, k = (1.6 - r) * 0.1, y = p.y; go(p, Math.cos(a) * 0.12 * dir + Math.sin(a) * k, -Math.sin(a) * 0.12 * dir + Math.cos(a) * k); jump = Math.max(jump, Math.abs(p.y - y)); } return jump; }
const inside = (t) => { const p = { x: t.sp.x + 4.5, y: 0, z: t.sp.z }; for (let i = 0; i < 28; i++) t.go(p, -0.1, 0); return p; };

test('veža: dverami sa vojde, po točitých schodoch sa vyjde na zvonicu a zíde späť', () => {
  const t = setup(), p = inside(t); assert.ok(t.sp.has(p)); assert.equal(p.y, 0);
  assert.ok(walk(t, p, 1, (q) => q.y > def.top - 0.02) < 0.2); assert.ok(p.y > def.top - 0.05);
  for (let i = 0; i < 12; i++) walk(t, p, 1, () => i % 1); const q = t.sp.at(1.8, 2.4); for (let i = 0; i < 60; i++) t.go(p, (q.x - p.x) * 0.1, (q.z - p.z) * 0.1); assert.equal(p.y, def.top);
  assert.ok(walk(t, p, -1, (o) => o.y < 0.01) < 0.2); assert.ok(p.y < 0.01); for (let i = 0; i < 80; i++) { const o = t.sp.at(5, DIM.DOOR); const d = Math.hypot(o.x - p.x, o.z - p.z); if (d > 0.1) t.go(p, (o.x - p.x) / d * 0.1, (o.z - p.z) / d * 0.1); } assert.ok(!t.sp.has(p));
});
test('veža: cez múr, zábradlie ani otvor v podlahe sa neprejde', () => {
  const t = setup(), o = { x: t.sp.x - 6, y: 0, z: t.sp.z }; for (let i = 0; i < 200; i++) t.go(o, 0.1, 0.004); assert.ok(!t.sp.has(o));
  const p = inside(t); walk(t, p, 1, (q) => q.y > def.top - 0.02); const q = t.sp.at(1.9, 2.4); for (let i = 0; i < 80; i++) t.go(p, (q.x - p.x) * 0.1, (q.z - p.z) * 0.1);
  for (let k = 0; k < 40; k++) { const a = k * 0.7; for (let i = 0; i < 60; i++) { const y = p.y; t.go(p, Math.sin(a) * 0.15, Math.cos(a) * 0.15); assert.ok(Math.abs(p.y - y) < 0.76, `skok ${p.y - y}`); assert.ok(t.sp.has(p) && Math.hypot(p.x - t.sp.x, p.z - t.sp.z) < DIM.RB); } }
});
test('veža: spoločníci a nepriatelia ostanú vonku', () => { const t = setup(); t.sp.allow = () => false; const p = { x: t.sp.x + 4.5, y: 0, z: t.sp.z }; for (let i = 0; i < 60; i++) t.go(p, -0.1, 0); assert.ok(p.x > t.sp.x + DIM.RO); });
test('zvon: jedno potiahnutie nestačí, po rozkývaní odbije a časom sa zastaví', () => {
  const run = (s, sec) => { let n = 0; for (let i = 0; i < sec * 100; i++) if (sway(s, 0.01)) n++; return n; }, s = { a: 0, v: 0 }; pull(s); assert.equal(run(s, 1), 0); for (let i = 0; i < 4; i++) { pull(s); run(s, 0.6); } assert.ok(run(s, 4) > 0); for (let i = 0; i < 50; i++) pull(s); assert.ok(run(s, 60) > 3); assert.ok(Math.abs(s.a) < 0.02);
});
test('holubia zbroj: má ju každý hrdina, je vzácna a v truhliciach sa neobjaví', () => {
  for (const [hero, id] of Object.entries(life.veza.odmena)) { const it = items.list[id]; assert.equal(it.hero, hero); assert.equal(it.slot, 'outfit'); assert.equal(items.tiers[it.tier], 'Vzácna'); for (let seed = 1; seed < 60; seed++) assert.ok(!new Bag(items, zones, hero, { seed }).chests.some((c) => c.item === id)); }
});
test('oltár nesie presný latinský nápis', () => { assert.match(fs.readFileSync(new URL('../src/world/home.js', import.meta.url), 'utf8'), /OLTAR = 'tempore occultus revelabitur'/); assert.equal(read('dialogues').oltar_napis[0].text.toLowerCase(), 'tempore occultus revelabitur.'); });

const Z = quests.main.findIndex((q) => q.id === 't_zvony');
/** Veža s hrou v danom kroku príbehu; zapisuje zvuky, hlášky a efekty. */
const tower = (step, inn = true, far = 0) => { const log = { play: [], bark: [], ring: 0, free: 0 }, g = { hero: { pos: { x: far, y: inn ? 15 : 0, z: 0 } }, flags: {}, data: { life }, quests: { step, data: quests }, audio: { play: (n, p, v) => log.play.push([n, v]) }, fx: { ring: () => log.ring++, shake() {} }, bus: { emit: (e, l) => log.bark.push(l.text) }, birds: { release: () => log.free++ }, hud: { toast() {} }, save() {}, raise(f) { this.flags[f] = true; }, flag(f) { return f[0] === '!' ? !this.flag(f.slice(1)) : storyFlag(f, this.quests) ?? !!this.flags[f]; } }, v = new Veza(g); v.v = { bell: { x: 0, y: 17, z: 0, clone: () => ({}) }, sp: { has: () => inn } }; v.s = { a: 0, v: 0 }; return { v, g, log }; };
test('zvon pred úlohou Tri zvony iba zaduní, vyplaší holuby a do úlohy sa nepočíta', () => {
  for (const step of [0, Z]) { const { v, g, log } = tower(step), q = JSON.stringify(g.quests.step); v.ring(); v.toll(0.8); assert.deepEqual(log.play.map((p) => p[0]), ['creak', 'dunenie', 'flutter']); assert.equal(log.ring, 0); assert.equal(log.free, 1); assert.ok(g.flags.holuby_doma); assert.equal(log.bark.length, 2); assert.match(log.bark[0], /^Kráľ mu dal srdce/); assert.match(log.bark[1], /^Iba tupé bum/); assert.equal(JSON.stringify(g.quests.step), q); }
  const near = tower(0, false, 8), far = tower(0, false, 20); near.v.toll(0.8); far.v.toll(0.8); assert.ok(near.log.play.some((p) => p[0] === 'dunenie')); assert.ok(!far.log.play.some((p) => p[0] === 'dunenie'));
  const bus = new EventBus(), qs = new QuestSystem({ data: quests, zones, bus, run() {} }); qs.zone = 'mesto'; qs.step = Z; qs.begin?.(); const n = qs.n, { v, g } = tower(Z); g.bus = bus; v.ring(); v.toll(1); v.toll(1); v.toll(1); assert.equal(qs.step, Z); assert.equal(qs.n, n);
});
test('zvon po úlohe Tri zvony znie naplno a hrajú sa pôvodné repliky', () => {
  const { v, log } = tower(Z + 1); v.ring(); v.toll(0.8); assert.deepEqual(log.play.map((p) => p[0]), ['creak', 'bell', 'flutter']); assert.ok(log.play[1][1] > 1); assert.equal(log.ring, 1); assert.match(log.bark[0], /^Ešte raz! Je starý/); assert.match(log.bark[1], /^Moje uši!/); assert.equal(log.bark.length, 2);
});
test('vzdialené zvony sa medzi zvukmi mesta a hradu ozvú až po úlohe Tri zvony', () => {
  for (const id of ['mesto', 'hrad']) for (const zvony of [false, true]) { const a = new Ambience(); a.zone(id); let n = 0; for (let i = 0; i < 60000; i++) n += a.tick(0.5, { speed: 0, zvony }).filter((e) => e.n === 'bell').length; assert.equal(n > 0, zvony, id); }
});
