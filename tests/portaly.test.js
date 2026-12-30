import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';

const P = JSON.parse(readFileSync(new URL('../src/data/portaly.json', import.meta.url))), prechody = Object.entries(data.zones).flatMap(([z, d]) => (d.portals ?? []).map((p) => ({ ...p, z })));
test('každý prechod má podobu podľa cieľa aj podľa miesta, odkiaľ vedie', () => {
  for (const p of prechody) for (const id of [p.to, p.z]) { const x = P.podoby[id]; assert.ok(x, `${p.id}: chýba podoba pre ${id}`); assert.ok(['hviezdy', 'slnko', 'hlbina', 'trhlina'].includes(x.tvar), id); assert.equal(x.farby.length, 4, id); for (const c of [...x.farby, x.kamen[1]]) assert.match(c, /^#[0-9a-f]{6}$/, id); }
  for (const id of Object.keys(P.obluk)) assert.ok(prechody.some((p) => p.id === id), id);
});
test('dva ciele nemajú rovnaké farby', () => { const f = Object.values(P.podoby).map((x) => x.farby.join()); assert.equal(new Set(f).size, f.length); });
test('otočenie prechodov je v stupňoch', () => { for (const p of prechody) if (!p.lod && !p.plain && [1.57, -1.57].includes(p.yaw)) assert.fail(p.id); });
