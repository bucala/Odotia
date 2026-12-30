import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { Blesk } from '../src/render/blesk.js';
import { compact, cullRigs, thin } from '../src/render/lod.js';
import { CAS, poCastiach } from '../src/render/kusy.js';
import { RigBuilder, T, loft, tube } from '../src/render/rig.js';

test('blesk aj s vetvami je jeden diel s platnými bodmi, aj keď udrie kolmo', () => {
  const g = new Blesk().bolt(new Vector3(0, 8, 0), new Vector3(0, 0, 0), 0.05, 0.45, 2).bolt(new Vector3(), new Vector3(3, 1, 2), 0.02, 1, 0, 1).geometry(), p = g.attributes.position;
  assert.ok(p.array.every(Number.isFinite) && g.attributes.normal.array.every(Number.isFinite)); assert.ok(Math.max(...g.index.array) < p.count); assert.equal(p.count, (5 + 1) * 2 * 15 * 5);
});

test('redšia rastlina má menej trojuholníkov a listy nespája', () => {
  const pos = [], ix = []; for (const z of [0, 0.01]) { const b = pos.length / 3; for (let i = 0; i <= 20; i++) pos.push(i * 0.05, 0, z, i * 0.05, 0.3, z); for (let i = 0; i < 20; i++) { const k = b + i * 2; ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); const q = thin(g, 0.2), out = [...q.index.array];
  assert.ok(out.length > 0 && out.length < ix.length / 2); for (let i = 0; i < out.length; i += 3) assert.equal(new Set(out.slice(i, i + 3).map((v) => (v < 42 ? 0 : 1))).size, 1);
});

test('vzdialené postavy a tie za kamerou sa vynechajú, boj si o svojich rozhoduje sám', () => {
  const rig = (x, z, own = false) => ({ own, big: 1, kind: 'x', off: null, lod: 0, hide(v) { this.off = v; }, group: { scale: { x: 1 }, children: [], matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1] } } }), [near, far, back, mine] = [rig(0, 5), rig(0, 90), rig(0, -20), rig(0, 90, true)];
  cullRigs([near, far, back, mine], { x: 0, z: 0 }, 0, 1, 500, 45, false); assert.deepEqual([near.off, far.off, back.off, mine.off], [false, true, true, null]);
});

test('kus modelu nesie iba svoje body a vyzerá rovnako', () => {
  const g = new BufferGeometry(), pos = Float32Array.from({ length: 300 }, (_, i) => i); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('color', new BufferAttribute(new Uint8Array(300).map((_, i) => i), 3, true)); g.morphAttributes.position = [new BufferAttribute(pos.map((v) => -v), 3)]; const ix = [90, 5, 70, 70, 5, 6], q = compact(g, ix), Q = q.attributes.position;
  assert.equal(Q.count, 4); assert.deepEqual([...q.index.array], [0, 1, 2, 2, 1, 3]); assert.ok(q.attributes.color.normalized); ix.forEach((v, k) => { const w = q.index.array[k]; assert.equal(Q.getY(w), g.attributes.position.getY(v)); assert.equal(q.attributes.color.array[w * 3], g.attributes.color.array[v * 3]); assert.equal(q.morphAttributes.position[0].getZ(w), -Q.getZ(w)); });
});

test('model vyrobený po kúskoch je rovnaký ako naraz, aj keď sa výroba preruší po každom kroku', () => {
  const stavaj = () => { const b = new RigBuilder([['a', null, 0, 0, 0]]), g = tube([[0, 0, 0], [0, 1, 0.2], [0, 2, 0]], 0.2), h = loft([[0, 0.2, 0.2], [1, 0.3, 0.2]]); b.add(T(g, 1), 'a', '#a05030').add(T(h, 0, 2), 'a', '#30a050'); return b.build().geometry; };
  const ms = CAS.ms; CAS.ms = -1; let kroky = 0, g; try { const G = poCastiach(stavaj); for (;;) { const k = G.next(); if (k.done) { g = k.value; break; } kroky++; } } finally { CAS.ms = ms; } const cele = stavaj(); assert.ok(kroky > 5);
  for (const k of ['position', 'normal', 'color', 'aMR', 'skinIndex']) assert.deepEqual([...g.attributes[k].array], [...cele.attributes[k].array], k); assert.deepEqual([...g.index.array], [...cele.index.array]);
});
