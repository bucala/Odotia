import test from 'node:test';
import assert from 'node:assert/strict';
import { Tempo } from '../src/core/tempo.js';
const on = (hz, want) => { const t = new Tempo(want); t.probed(Array(10).fill(1000 / hz)); return t; };
const run = (t, ms, s) => { let r = 0; for (let k = 0; k < s * 1000 && !r; k += ms) r = t.judge(ms); return r; };

test('displej 60, 90 a 120 Hz sa spozná aj pri nepresných časoch', () => {
  for (const hz of [60, 90, 120, 144]) { const t = new Tempo(); t.probed([40, 30, 25, ...[-0.4, 0.3, 0, 0.5, -0.2, 0.1, 0].map((e) => 1000 / hz + e)]); assert.equal(t.hz, hz); }
});
test('automaticky ide na frekvenciu displeja, najviac 120', () => { for (const hz of [60, 90, 120]) assert.equal(on(hz, 'auto').real, hz); assert.equal(on(240, 'auto').real, 120); });
test('zvolené tempo má rovnako dlhé snímky a nikdy nie je pod voľbou, ak ju displej zvládne', () => {
  for (const hz of [60, 90, 120, 144]) for (const w of [60, 90, 120]) { const t = on(hz, w); assert.equal(hz % t.real, 0); assert.ok(t.real >= Math.min(hz, w), `${hz}/${w}: ${t.real}`); }
  assert.equal(on(120, 60).real, 60);
});
test('na 120 Hz displeji s cieľom 60 sa kreslí každý druhý obraz', () => { const t = on(120, 60); let last = 0, n = 0; for (let i = 1; i <= 120; i++) { const now = i * 1000 / 120; if (t.due(now - last)) { n++; last = now; } } assert.equal(n, 60); });
test('keď systém spomalí displej, hra nespadne na polovicu', () => assert.ok(on(120, 60).due(1000 / 60)));
test('rýchlejší displej sa zachytí počas hry', () => { const t = on(60, 'auto'); for (let i = 0; i < 24; i++) t.raw(8.33); assert.equal(t.real, 120); });
test('plynulá hra ani jedno zaseknutie nespustí ubratie grafiky', () => { const t = on(120, 'auto'); assert.equal(run(t, 8.4, 20), 0); t.judge(180); assert.equal(run(t, 8.4, 20), 0); });
test('trvalo pomalá hra ho spustí a cieľ rozhoduje, čo je pomaly', () => { assert.ok(run(on(120, 'auto'), 14, 12) > 0); assert.equal(run(on(120, 60), 16.7, 12), 0); assert.ok(run(on(60, 60), 24, 12) > 0); });
