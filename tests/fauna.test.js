import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// obrázky a binárne súbory vie načítať iba zostavenie hry, tvary zvierat ich nepotrebujú
registerHooks({ load: (url, c, next) => (/\.(bin|webp|png|jpg|mp3|woff2)(\?|$)/.test(url) ? { format: 'module', source: 'export default ""', shortCircuit: true } : next(url, c)) });
const { FAUNA } = await import('../src/render/fauna.js');

const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'legFL', 'lowFL', 'legFR', 'lowFR', 'legBL', 'lowBL', 'legBR', 'lowBR', 'tail1', 'tail2', 'tail3'];
for (const [id, make] of Object.entries(FAUNA)) test(`zviera ${id} je celé, stojí na zemi a má kosti pre animáciu`, () => {
  const p = make(); assert.deepEqual(p.order, BONES);
  for (const g of [p.geometry, ...p.extra.map((e) => e.geometry)]) { for (const k of ['position', 'normal', 'color', 'skinWeight']) for (const v of g.attributes[k].array) if (!Number.isFinite(v)) assert.fail(`${k} má neplatné číslo`); for (const v of g.attributes.skinIndex.array) assert.ok(v < BONES.length); }
  p.geometry.computeBoundingBox(); const b = p.geometry.boundingBox, n = p.geometry.index.count / 3; assert.ok(b.min.y > -0.03 && b.min.y < 0.03, `spodok ${b.min.y}`); assert.ok(n < 90000, `${n} trojuholníkov`);
});
