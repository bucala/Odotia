import test from 'node:test';
import assert from 'node:assert/strict';
import { Mimika, tone } from '../src/render/mimika.js';

test('výraz tváre sedí so zmyslom vety', () => {
  assert.ok(tone('Ďakujem ti, priateľ môj!').smile > 0.4); assert.ok(tone('Zradca! Zabijem ťa!').angry > 0.5); assert.ok(tone('Bojím sa o teba.').brow > 0.6);
  assert.ok(tone('Nepriatelia sú za bránou.').smile < 0.2, 'nepriateľ nie je dôvod na úsmev'); assert.ok(tone('Kam ideš?').brow > tone('Idem domov.').brow); assert.equal(tone().angry, 0);
});

test('ústa idú podľa hlasitosti nahrávky a v tichu sa zavrú', () => {
  let loud = 0; const ear = { getByteTimeDomainData(b) { for (let i = 0; i < b.length; i++) b[i] = 128 + Math.round(Math.sin(i * 0.2) * loud); } };
  const a = { talk: {}, voice: { connect() {} }, ctx: { state: 'running', createAnalyser: () => ear } }, m = new Mimika(a); m.line('Ahoj.'); let t = 0; const run = (n) => { let o; for (let i = 0; i < n; i++) { t += 1 / 60; o = { talk: true }; m.dress(o, t); } return o; };
  loud = 60; assert.ok(run(20).open > 0.4); loud = 0; assert.ok(run(30).open < 0.05);
  a.talk = null; assert.equal(run(1).open, undefined, 'bez nahrávky ostane pokojný výpočet'); const l = {}; m.dress(l, t, 2); assert.equal(l.part, 0.5); assert.ok(Number.isFinite(l.lookP));
});
