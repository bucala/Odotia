import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, SAMPLES, SFX, groupOf, levelsFrom } from '../src/core/sounds.js';
import { characters, items } from '../src/data/index.js';

test('zvuky: každý zvuk patrí do jednej z piatich skupín a žiadna nie je prázdna', () => {
  const n = Object.fromEntries(GROUPS.map((g) => [g, 0])); for (const k of Object.keys({ ...SFX, ...SAMPLES })) { assert.ok(groupOf(k) in n, k); n[groupOf(k)]++; }
  for (const [k, v] of Object.entries(n)) assert.ok(v > 0 || k === 'amb', k); assert.equal(groupOf('swing'), 'weapon'); assert.equal(groupOf('coin'), 'other');
});
test('zvuky: staré nastavenie jedného posúvača sa prenesie do všetkých piatich', () => {
  const l = levelsFrom({ sfx: 0.3, music: 0.5 }); for (const g of GROUPS) assert.equal(l[g], 0.3); assert.equal(l.music, 0.5); const d = levelsFrom(); for (const g of GROUPS) assert.ok(d[g] > 0); assert.equal(levelsFrom({ steps: 0, sfx: 0.3 }).steps, 0);
});
test('zvuky: predvolené hlasitosti a uložená voľba hráča', () => { assert.deepEqual(levelsFrom(), { all: 0.8, voice: 1, music: 1, steps: 0.25, amb: 0.1, animal: 0.95, weapon: 1, other: 0.9 }); assert.equal(levelsFrom({ steps: 0.6 }).steps, 0.6); });
test('výbava: žiadne dve tlačidlá hrdinu nemajú rovnakú ikonu', () => {
  for (const h of ['gadin', 'mussuh', 'belle']) for (const [id, i] of Object.entries(items.list)) { if (i.hero !== h || !i.abilities) continue; const l = Object.values({ ...characters[h].abilities, ...i.abilities }).map((a) => a.icon); assert.equal(new Set(l).size, l.length, `${id}: ${l}`); }
});
