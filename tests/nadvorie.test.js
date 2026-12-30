import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CollisionMap } from '../src/world/CollisionMap.js';
import { nadvorie } from '../src/world/nadvorie.js';
const read = (n) => JSON.parse(fs.readFileSync(new URL(`../src/data/${n}.json`, import.meta.url))), def = read('zones').hrad, life = read('life');
/** Stavebnica bez grafiky: zapisuje iba prekážky. */
function kit(map) {
  const st = [[0, 0, 0]], w = (x, z) => { const [a, b, r] = st.at(-1), s = Math.sin(r), c = Math.cos(r); return [a + x * c + z * s, b - x * s + z * c]; };
  const k = { r: () => 0.5, at(x, y, z, yaw, f) { st.push([...w(x, z), st.at(-1)[2] + yaw]); f(); st.pop(); }, solid(x, z, r, h) { const [a, b] = w(x, z); map.add({ x: a, z: b, r, h }); }, solidBox(x, z, hx, hz, h, rot = 0) { const [a, b] = w(x, z); map.add({ x: a, z: b, hx, hz, rot: st.at(-1)[2] + rot, h }); },
    house(a, b) { k.solidBox(0, 0, a / 2 + 0.15, b / 2 + 0.15, 7); }, tower(x, z, r, h) { k.solid(x, z, r * 1.12, h); }, stall(x, z, yaw) { k.at(x, 0, z, yaw, () => k.solidBox(0, 0.3, 1.55, 0.7, 1.1)); } };
  return new Proxy(k, { get: (o, n) => o[n] ?? (() => null), set: (o, n, v) => { o[n] = v; return true; } });
}
const map = new CollisionMap({ bounds: { x: 86.6, z: 82.5 } }), k = kit(map), r0 = k.r; for (const _ of nadvorie(k, '#fff', {}));
const yard = ([x, z]) => Math.abs(x) < 44 && z > -32 && z < 84, voľné = (name, [x, z], r) => { for (let i = 0; i < 13; i++) { const a = i * 0.524, d = i ? r : 0; assert.ok(!map.solidAt({ x: x + Math.sin(a) * d, y: 0.5, z: z + Math.cos(a) * d }), `${name} [${x}, ${z}] je zastavané`); } };

test('nádvorie: postavy, ohne, truhlice, dvere a stráže majú voľné miesto', () => {
  assert.equal(k.r, r0); let n = 0; const go = (name, p, r) => { if (p && yard(p)) { n++; voľné(name, p, r); } };
  for (const o of def.npcs) { go(o.id, o.pos, 0.8); for (const p of o.path ?? []) go(o.id, p, 0.6); } for (const o of def.props) go(o.tag, o.pos, 1.2); for (const o of def.chests) go('truhlica', o.pos ?? o, 1); for (const o of def.doors) go('dvere', o.pos, 2.4); for (const o of def.portals) go(o.id, o.pos, 2.4);
  for (const [g, l] of Object.entries(def.groups)) for (const [who, x, z] of l) go(`${g}/${who}`, [x, z], 0.7); for (const p of life.jester.spots) go('šašo', p, 0.8); go('začiatok', def.spawn, 2);
  for (const h of def.homes) if (yard(h.pos)) { const [x, z, a] = h.pos, q = a * Math.PI / 180, s = Math.sin(q), c = Math.cos(q), u = h.size[0] * 0.18, v = h.size[1] / 2 + 1.4; go(`dvere ${h.id}`, [x + u * c + v * s, z - u * s + v * c], 0.8); } assert.ok(n > 60);
});
test('nádvorie: hlavná cesta od brány po trónnu sieň je široká a okolo fontány sa prejde', () => {
  for (let z = 80; z > -32; z -= 0.5) { const f = Math.abs(z - 30) < 3.6; for (const x of f ? [-4.6, 4.6] : [-2, 0, 2]) assert.ok(!map.solidAt({ x, y: 0.5, z }), `${x} ${z}`); }
});
