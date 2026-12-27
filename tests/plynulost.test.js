import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fuse, castTogether } from '../src/render/tienpostav.js';
import { level, cullRigs } from '../src/render/lod.js';
import { RIGS } from '../src/render/rig.js';

const skin = (seg = 40) => { const g = new THREE.SphereGeometry(0.5, seg, seg), n = g.attributes.position.count, w = new Float32Array(n * 4); for (let i = 0; i < n; i++) w[i * 4] = 1; g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4).fill(3), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); return g; };
test('spojený tieň má všetky trojuholníky a kosti pôvodných dielov', () => {
  const a = skin(8), b = skin(6), q = fuse([a, b]), n = a.attributes.position.count; assert.equal(q.index.count, a.index.count + b.index.count); assert.equal(q.index.array[a.index.count], b.index.array[0] + n); assert.equal(q.attributes.position.getX(n + 5), b.attributes.position.getX(5)); assert.equal(q.attributes.skinIndex.getX(n), 3); assert.equal(q.attributes.skinWeight.getX(n), 1);
});
test('výmena tvaru platí iba počas kreslenia tieňa', () => {
  const mk = () => { const m = new THREE.SkinnedMesh(skin(8), new THREE.MeshStandardMaterial()); m.castShadow = true; return m; }, body = mk(), head = mk(), group = new THREE.Group(); group.add(body, head); const was = body.geometry, rig = { group, mesh: body }; RIGS.add(rig);
  const seen = [], map = { enabled: true, autoUpdate: true, render() { seen.push([body.geometry.index.count, head.castShadow]); if (seen.length === 2) throw new Error('chyba karty'); } }, light = [{ shadow: { mapSize: { x: 2048 } } }]; castTogether({ shadowMap: map });
  map.render(light); assert.deepEqual(seen[0], [was.index.count * 2, false]); assert.equal(body.geometry, was); assert.equal(head.castShadow, true); assert.throws(() => map.render(light)); assert.equal(body.geometry, was, 'aj po chybe sa všetko vráti'); assert.equal(head.castShadow, true);
  head.visible = false; map.render(light); assert.deepEqual(seen[2], [was.index.count, true], 'skrytý diel tieň nevrhá'); RIGS.delete(rig);
});
test('v jednej snímke sa zjednoduší najviac jeden model', () => {
  const next = () => cullRigs([], { x: 0, z: 0 }, 0, 1, 500, 80, false), a = skin(), b = skin(); next(); const q = level(a, 3); assert.ok(q.index.count < a.index.count); assert.equal(level(b, 3), null); assert.equal(level(a, 3), q, 'hotový je hneď'); next(); assert.ok(level(b, 3)); assert.ok(level(b, 4, true), 'pri načítaní sa pripraví všetko');
});
