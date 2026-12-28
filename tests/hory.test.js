import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mountains } from '../src/world/kit.js';

test('pohorie obopína celú oblasť bez dier', () => {
  const m = mountains({ seed: 8, r0: 205, height: 230, snow: 0.36, y: 6 }); assert.equal(m.children.length, 8); let tri = 0;
  m.children.forEach((c, k) => { const g = c.geometry, p = g.attributes.position; g.computeBoundingSphere(); assert.ok(Number.isFinite(g.boundingSphere.radius)); assert.equal(g.index.count, 240 / 8 * 30 * 6); tri += g.index.count / 3;
    for (let i = 0; i < p.count; i++) { const a = ((Math.atan2(p.getZ(i), p.getX(i)) / Math.PI) * 180 + 360) % 360, lo = k * 45, d = Math.min(Math.abs(a - lo - 22.5), 360 - Math.abs(a - lo - 22.5)); assert.ok(d < 22.6, `${k} ${a}`); } });
  assert.equal(tri, 240 * 30 * 2);
});
