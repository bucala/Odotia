import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { wanted } from '../src/core/Score.js';
import { endings, zones } from '../src/data/index.js';
import music from '../src/data/music.json' with { type: 'json' };
import { GFX } from '../src/render/gfx.js';

const file = (n) => existsSync(new URL(`../src/assets/hudba/${n}.mp3`, import.meta.url));
test('hudba: každá oblasť, boj aj záver má vlastnú skladbu a tá existuje', () => {
  for (const z of ['menu', ...Object.keys(zones)]) { assert.ok(music.places[z], z); for (const st of [{}, { fight: true }, { boss: true }]) for (const n of wanted({ zone: z, ...st }).list) assert.ok(file(n), n); }
  for (const e of Object.keys(endings)) { assert.ok(music.endings[e], e); for (const n of wanted({ zone: 'hrad', end: e }).list) assert.ok(file(n), n); }
});
test('hudba: záver má prednosť pred bossom, boss pred bojom a boj pred miestom', () => {
  const s = { zone: 'mesto', home: 'krcma' }; assert.deepEqual(wanted(s).list, ['krcma']); assert.equal(wanted({ ...s, fight: true }).kind, 'fight'); assert.deepEqual(wanted({ ...s, fight: true, boss: true }).list, ['boss']); assert.equal(wanted({ ...s, boss: true, end: 'BAD_ENDING' }).kind, 'end'); assert.deepEqual(wanted({ zone: 'mesto', home: 'pekar' }).list, music.places.mesto);
});
test('grafika: každá vyššia úroveň má aspoň to, čo nižšia, a nízka nesťahuje podrobné modely', () => {
  const L = ['low', 'medium', 'high', 'ultra'].map((k) => GFX[k]); for (let i = 1; i < L.length; i++) for (const k of Object.keys(L[0])) assert.ok(L[i][k] >= L[i - 1][k], `${k} ${i}`); assert.equal(L[0].detail, 0); assert.equal(L[0].relief, 0);
});
