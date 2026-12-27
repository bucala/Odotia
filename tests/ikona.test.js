import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('každá ikona zo stránky existuje a má uvedenú veľkosť', () => {
  const L = [...readFileSync('index.html', 'utf8').matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="\/(ikona-(\d+)\.png)">/g)]; assert.equal(L.length, 4);
  for (const [, file, size] of L) { const b = readFileSync(`public/${file}`); assert.equal(b.readUInt32BE(16), +size); assert.equal(b.readUInt32BE(20), +size); }
});
