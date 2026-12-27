import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CollisionMap } from '../src/world/CollisionMap.js';
import { DIM, Spiral } from '../src/world/veza.js';
import { pull, sway } from '../src/quests/Veza.js';
import { Bag } from '../src/quests/Bag.js';
const read = (n) => JSON.parse(fs.readFileSync(new URL(`../src/data/${n}.json`, import.meta.url)));
const zones = read('zones'), items = read('items'), life = read('life'), def = zones.mesto.veza;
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
