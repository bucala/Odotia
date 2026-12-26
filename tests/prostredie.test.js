import test from 'node:test';
import assert from 'node:assert/strict';
import { Ambience } from '../src/core/ambience.js';
import { SAMPLES, SFX } from '../src/core/sounds.js';
import places from '../src/data/ambience.json' with { type: 'json' };
import { surfaceAt, waterNear } from '../src/world/surface.js';

const seeded = (s = 7) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** Odohrá `sec` sekúnd na jednom mieste a vráti [čas, zvuk]. */
const play = (id, sec, state = {}, seed) => { const a = new Ambience(seeded(seed)), out = []; a.zone(id); for (let t = 0; t < sec; t += 0.4) for (const e of a.tick(0.4, typeof state === 'function' ? state(t) : state)) out.push([t, e.n]); return out; };

test('prostredie: všetky zvuky miest existujú a v dátach sú rozumné intervaly', () => {
  for (const [id, p] of Object.entries(places)) { assert.ok(p.ticho[0] >= 5 && p.ticho[1] > p.ticho[0], id); for (const [n, e] of Object.entries(p.zdroje)) { assert.ok(SAMPLES[n] ?? SFX[n], n); assert.ok(e.rest[0] >= 10 && e.rest[1] > e.rest[0] && e.w > 0 && e.v <= 1, `${id}: ${n}`); } }
});
test('prostredie: medzi zvukmi je ticho a ten istý zvuk sa neozve hneď znova', () => {
  for (const id of Object.keys(places)) {
    const l = play(id, 1800, { water: 1 }); assert.ok(l.length > 15 && l.length < 260, `${id}: ${l.length} zvukov za pol hodiny`); const last = {};
    for (const [t, n] of l) { if (last[n] !== undefined) { const gap = t - last[n]; assert.ok(gap < 7 || gap >= places[id].zdroje[n].rest[0] - 0.5, `${id}: ${n} po ${gap} s`); } last[n] = t; }
  }
});
test('prostredie: v boji príroda stíchne a pri behu je zvukov menej', () => {
  assert.equal(play('les', 600, { fight: true }).length, 0); const calm = play('les', 3600).length, run = play('les', 3600, { speed: 7 }).length; assert.ok(run < calm * 0.75, `${run} / ${calm}`);
  const after = play('les', 600, (t) => ({ fight: t < 300 })); assert.ok(after.length && after.every(([t]) => t >= 300));
});
test('prostredie: žaby počuť v lese iba pri vode', () => { assert.ok(play('les', 3600).every(([, n]) => n !== 'kvak')); assert.ok(play('les', 3600, { water: 1 }).some(([, n]) => n === 'kvak')); });
test('povrchy: krok znie podľa toho, po čom sa ide', () => {
  const S = (z, x, y, o) => surfaceAt(z, x, y, o); assert.equal(S('mesto', 0, 20), 'kamen'); assert.equal(S('mesto', 40, -45), 'trava'); assert.equal(S('mesto', 0, 20, { home: {} }), 'drevo');
  assert.equal(S('les', -8, 80), 'hlina'); assert.equal(S('les', -50, 0), 'trava'); assert.equal(S('les', -46, -42, { height: 12 }), 'sneh'); assert.equal(S('les', 52, 0, { height: -3 }), 'voda');
  assert.equal(S('baziny', 0, 28), 'hlina'); assert.equal(S('baziny', -40, -60, { height: -0.2 }), 'blato'); assert.equal(S('mraz', 0, 0), 'sneh'); assert.equal(S('hrad', 0, 0), 'kamen'); assert.equal(S('hrad', -67, -25, { areas: new Set(['zahrady']) }), 'trava'); assert.equal(S('podsvetie', 0, 0), 'kamen');
  for (const z of ['kamen', 'trava', 'hlina', 'sneh', 'blato', 'voda', 'drevo']) assert.ok(SAMPLES[`step_${z}`]); assert.equal(waterNear('les', 0, -90), 0); assert.equal(waterNear('les', 52, 10), 1);
});
