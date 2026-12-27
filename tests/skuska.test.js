import test from 'node:test';
import assert from 'node:assert/strict';
import { Bench, LEVELS, STAGES, fits, plan, report, shrink, target } from '../src/core/skuska.js';
import * as data from '../src/data/index.js';
const S = { ultra: 2, high: 2, medium: 0.85, low: 0.6 }, R = (zone, level, fps, o = {}) => ({ zone, level, scale: S[level], fps, p95: 1000 / fps, low: fps * 0.8, logic: 3, draw: 4, gpu: null, held: 0, jam: 0, why: fps >= 56 ? 'ok' : 'gpu', calls: 300, tris: 9e5, foes: 24, ...o });
const all = (f) => ['mesto', 'les'].flatMap((z) => LEVELS.map((l) => R(z, l, f[l] - (z === 'les' ? 1 : 0))));

test('silná karta dostane najvyššiu grafiku, slabá najnižšiu', () => {
  assert.deepEqual(plan(all({ ultra: 61, high: 61, medium: 61, low: 61 }), 60, 2).map((c) => [c.level, c.sure]), [['ultra', true]]);
  const w = plan(all({ ultra: 9, high: 10, medium: 15, low: 22 }), 60, 2); assert.equal(w.at(-1).level, 'low'); assert.ok(w.at(-1).last); assert.equal(w.length, 1);
});
test('skoro plynulá úroveň sa najprv skúsi s nižším rozlíšením, potom overená nižšia', () => {
  const p = plan(all({ ultra: 20, high: 50, medium: 61, low: 61 }), 60, 2); assert.deepEqual(p.map((c) => [c.level, !!c.sure]), [['high', false], ['medium', true]]); assert.ok(p[0].scale < 2 && p[0].scale >= 1.2); assert.equal(p[0].zone, 'les');
});
test('rozlíšenie nepomôže, keď brzdí procesor', () => { assert.equal(shrink('high', R('les', 'high', 45, { logic: 14, draw: 8 }), 60, 2), 0); assert.ok(shrink('high', R('les', 'high', 45, { gpu: 19 }), 60, 2)); });
test('úroveň vynechaná v niektorej oblasti sa nevyberie', () => { const rows = all({ ultra: 61, high: 61, medium: 61, low: 61 }).filter((r) => !(r.zone === 'les' && r.level === 'ultra')); assert.equal(plan(rows, 60, 2)[0].level, 'high'); });
test('cieľ rešpektuje voľbu hráča aj displej a sekanie sa neskryje za priemer', () => { assert.equal(target('auto', 120), 60); assert.equal(target(120, 144), 120); assert.equal(target(120, 60), 60); assert.ok(!fits(R('les', 'low', 59, { p95: 34 }), 60)); });
test('odhad, ktorý sa naživo nepotvrdí, prepustí miesto nižšej úrovni', async () => {
  const b = new Bench({ tempo: { hz: 60 } }), seen = []; b.stages = STAGES.filter((s) => ['mesto', 'les'].includes(s[0])); b.rows = all({ ultra: 20, high: 50, medium: 61, low: 61 }); b.measure = async (st, level, scale) => { seen.push([st[0], level, scale]); return { ...R(st[0], level, 40), scale }; };
  const p = await b.pick(60); assert.equal(p.level, 'medium'); assert.ok(seen.length >= 1 && seen.every((x) => x[0] === 'les' && x[1] === 'high')); b.measure = async (st, level, scale) => ({ ...R(st[0], level, 60), scale }); assert.equal((await b.pick(60)).level, 'high');
});
test('výstup obsahuje každé meranie a miesta testu v hre existujú', () => {
  const rows = all({ ultra: 20, high: 50, medium: 61, low: 61 }), t = report({ goal: 60, sec: 90, rows, checks: [], skipped: ['les ultra'], pick: { level: 'medium', scale: 0.85, cap: 60 } }, { karta: 'X' }); assert.equal(t.split('\n').filter((l) => /^(mesto|les) \|/.test(l)).length, 8); assert.match(t, /karta: X[^]*výsledok: medium, rozlíšenie 85 %[^]*vynechané/);
  for (const [z, , kinds] of STAGES) { assert.ok(data.zones[z]); for (const k of kinds) assert.ok(data.enemies[k] && !data.enemies[k].boss, k); }
});
