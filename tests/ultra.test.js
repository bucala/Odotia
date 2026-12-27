import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ShaderChunk } from 'three';
import { GFX, SHADOW } from '../src/render/gfx.js';
import { SOFT } from '../src/render/tiene.js';

test('ultra má každý povrch aj model v 2048 bodoch', () => {
  const src = JSON.parse(readFileSync('tools/grafika/zdroje.json')); for (const n of Object.keys(src.povrchy)) for (const k of 'cnd') assert.ok(existsSync(`src/assets/povrch/${n}_${k}_2048.webp`), `${n}_${k}`);
  for (const f of readdirSync('src/assets/modely').filter((f) => f.endsWith('_c_1024.webp'))) assert.ok(existsSync(`src/assets/modely/${f.replace('1024', '2048')}`), f);
});

test('mäkké tiene patria iba ultra, ostatné úrovne počítajú po starom', () => {
  assert.ok(SHADOW[GFX.ultra.shadows] > SHADOW[GFX.high.shadows]); assert.ok(GFX.ultra.shadows > 3 && GFX.high.shadows <= 3); assert.ok(SOFT.on > 8 && SOFT.off < 8);
  const c = ShaderChunk.shadowmap_pars_fragment; assert.match(c, /if \( shadowRadius > 8\.0 \)/); assert.match(c, /\} else shadow = \(/); assert.match(c, /\) \* 0\.2;/);
});
