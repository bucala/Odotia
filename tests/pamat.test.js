import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { zhusti } from '../src/render/husto.js';
import { RigBuilder, Rig, RIGS, box } from '../src/render/rig.js';

const stavba = () => { const b = new RigBuilder([['root', null, 0, 0, 0], ['hips', 'root', 0, 1, 0]]); b.add(box(1, 2, 0.5), 'hips', '#c04020', { metal: 1, rough: 0.3 }); b.add(box(0.4, 0.4, 0.4), (x, y) => ['root', 'hips', y > 0 ? 0.75 : 0.25], '#ffffff', { glow: 2 }); return b; };
test('úsporný zápis tvaru postavy nezmení farbu, povrch, normály ani váhy kostí', () => {
  const a = stavba().build(), b = stavba().build(); b.geometry = a.geometry.clone(); b.extra = []; zhusti(b);
  for (const [k, e] of [['position', 0], ['normal', 1e-4], ['color', 2e-3], ['aMR', 2e-3], ['skinIndex', 0], ['skinWeight', 1e-4]]) {
    const x = a.geometry.attributes[k], y = b.geometry.attributes[k]; assert.equal(x.count, y.count, k); assert.equal(x.itemSize, y.itemSize, k);
    for (let i = 0; i < x.count; i++) for (let j = 0; j < x.itemSize; j++) assert.ok(Math.abs(x.getComponent(i, j) - y.getComponent(i, j)) <= e, `${k} ${i}`);
  }
  assert.ok(b.mb > 0);
});
test('po zložení postavy neostanú diely v pamäti a zrušená postava zmizne zo zoznamu', () => {
  const s = stavba(), p = s.build(); assert.equal(s.parts.length, 0);
  const r = Object.assign(Object.create(Rig.prototype), { proto: p, materials: [], group: new THREE.Group(), mesh: { skeleton: { dispose() {} } } }); RIGS.add(r); p.zive = 1; let von = 0; p.von = () => von++;
  r.dispose(); assert.ok(!RIGS.has(r)); assert.equal(p.zive, 0); assert.equal(von, 1); r.dispose(); assert.equal(von, 1);
});
