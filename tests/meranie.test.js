import test from 'node:test';
import assert from 'node:assert/strict';
import { GpuClock, Meter, verdict } from '../src/core/meranie.js';
import { Tempo } from '../src/core/tempo.js';
const T = (hz = 60) => { const t = new Tempo('auto'); t.probed(Array(10).fill(1000 / hz)); return t; };
const fill = (m, n, ms, a = 2, b = 3, held = false) => { for (let i = 0; i < n; i++) { if (held) m.blocked(); m.frame(ms, a, b, true); } };

test('plynulá hra má dobrý výsledok a málo meraní sa nevydáva za výsledok', () => {
  const m = new Meter(); m.clear(0); fill(m, 40, 16.7); assert.equal(m.sum(T()), null); fill(m, 300, 16.7); const s = m.sum(T()); assert.equal(s.why, 'ok'); assert.equal(Math.round(s.fps), 60); assert.equal(s.gpu, null); assert.equal(s.jam, 0);
});
test('rozozná procesor, grafickú kartu a iný dôvod', () => {
  const why = (...a) => { const m = new Meter(); m.clear(0); fill(m, 200, 33.3, ...a); return m.sum(T()).why; }; assert.equal(why(20, 10), 'cpu'); assert.equal(why(2, 3, true), 'gpu'); assert.equal(why(2, 3), 'ine');
  assert.equal(verdict({ fps: 30, goal: 60, logic: 2, draw: 14, gpu: 28, held: 0 }), 'gpu'); assert.equal(verdict({ fps: 30, goal: 60, logic: 20, draw: 10, gpu: 5, held: 0.5 }), 'cpu');
});
test('pauza, načítanie a staré snímky meranie neskreslia', () => {
  const m = new Meter(); m.clear(0); fill(m, 200, 16.7); m.frame(200, 0, 0, false); m.frame(200, 0, 0, true); assert.equal(m.sum(T()).jam, 0); m.clear(1000); fill(m, 30, 33); assert.equal(m.n, 0);
  m.clear(0); fill(m, 3000, 40); fill(m, 2400, 8.4); const s = m.sum(T(120)); assert.equal(s.jam, 0); assert.ok(s.sec <= 20.1); assert.equal(s.why, 'ok');
});
test('keď hra sama znížila tempo, porovnáva sa s pôvodným cieľom', () => { const t = T(), m = new Meter(); t.settle(33); assert.ok(t.hold); m.clear(0); fill(m, 200, 33.3, 2, 3, true); const s = m.sum(t); assert.equal(s.goal, 60); assert.equal(s.why, 'gpu'); });
test('hlásenie obsahuje každú navštívenú oblasť', () => { const m = new Meter(); for (const z of ['mesto', 'hrad']) { m.clear(0); fill(m, 200, 16.7); m.store(z, T(), 'low, 60 %'); } m.clear(0); m.store('les', T(), ''); const r = m.report({ karta: 'X' }); assert.match(r, /karta: X\nmesto \(low, 60 %\): 60\/60 fps[^]*\nhrad /); assert.doesNotMatch(r, /^les/m); });
test('čas grafickej karty: jedno meranie naraz, nespoľahlivé sa zahodí', () => {
  let ready = false, bad = false, live = 0; const gl = { getExtension: () => ({ TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 }), QUERY_RESULT_AVAILABLE: 3, QUERY_RESULT: 4, createQuery: () => (live++, {}), deleteQuery: () => live--, beginQuery() {}, endQuery() {}, getParameter: () => assert.fail('táto otázka by hru zdržala'), getQueryParameter: (q, k) => (k === 3 ? ready : bad ? 9e12 : 7e6) };
  const c = new GpuClock(gl), go = () => { for (let i = 0; i < 20; i++) { c.begin(); c.end(); } }; go(); assert.equal(live, 1); assert.equal(c.read(), -1); ready = true; assert.equal(c.read(), 7); assert.equal(live, 0); go(); bad = true; assert.equal(c.read(), -1); assert.equal(live, 0);
});
