import test from 'node:test';
import assert from 'node:assert/strict';
import dalej from '../src/data/dalej.json' with { type: 'json' };
import zones from '../src/data/zones.json' with { type: 'json' };
import { Nasledky } from '../src/quests/Nasledky.js';
import { DVERE, TRUHLA, chodba } from '../src/world/chodba.js';
import { jaskyna } from '../src/world/ostrov.js';
import { tunel } from '../src/world/tunel.js';

/** Kam sa dá zo začiatku dôjsť krokmi po pol metra. */
function dostupne(map, [sx, sz]) {
  const K = (x, z) => `${Math.round(x * 2)},${Math.round(z * 2)}`, S = new Set([K(sx, sz)]), Q = [[sx, sz]]; while (Q.length) { const [x, z] = Q.pop(); for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const X = x + a, Y = z + b, k = K(X, Y); if (S.has(k)) continue; const p = { x: X, y: 0, z: Y }; map.resolve(p, 0.4); if (Math.hypot(p.x - X, p.z - Y) > 0.12) continue; S.add(k); Q.push([X, Y]); } }
  return (x, z, r = 0) => { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (Math.hypot(i, j) / 2 <= r && S.has(K(x + i / 2, z + j / 2))) return true; return false; };
}

test('jaskyne: cez skalné steny sa neprejde a východy ostanú dostupné', () => {
  for (const [id, stavba, von, dnu] of [['chodba', chodba, [[5, 20], [-5, 20], [5, -20], [-6, -14]], [TRUHLA, [0, 0]]], ['tunel', tunel, [[6, 20], [-6, 20], [7, -22]], [[0, 0], [0, -25]]], ['jaskyna', jaskyna, [[7, 18], [-7, 18]], [[0, 6]]]]) {
    const def = zones[id], tu = dostupne(stavba(def).map, def.spawn); for (const p of von) assert.ok(!tu(...p), `${id}: dá sa vojsť do steny ${p}`); for (const p of [...dnu, ...def.portals.map((q) => q.pos)]) assert.ok(tu(p[0], p[1], 2), `${id}: nedostupné ${p}`);
  }
});

test('tajná chodba: zatvorené dvere sa nedajú obísť', () => {
  const def = zones.chodba, map = chodba(def).map; map.add({ x: 0, z: DVERE, hx: 2, hz: 0.4, rot: 0, h: 3.5 }); const tu = dostupne(map, def.spawn); assert.ok(tu(0, 0)); assert.ok(!tu(...TRUHLA, 1.5));
});

test('následky: spojenci sľúbení do bitky prídu aj počas boja s bossom, ostatné voľby počkajú', () => {
  const skus = (id) => { const N = new Nasledky({ fighting: true, boss: {}, dialogue: {}, quests: {}, life: {} }); let kto = null; N.cas = N.pozdrav = () => {}; N.spusti = (n) => { kto = n.id; }; N.caka = dalej.nasledky.find((n) => n.id === id); N.tick(0.1); return kto; };
  for (const n of dalej.nasledky) assert.equal(skus(n.id), n.spojenci ? n.id : null, n.id);
});
