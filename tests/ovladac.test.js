import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, BUTTONS, PAD0, family, glyph, rebind, stick, tidy } from '../src/core/Pad.js';

test('každá akcia má iné predvolené tlačidlo ovládača', () => {
  const v = Object.values(PAD0.map); assert.equal(v.length, ACTIONS.length); assert.equal(new Set(v).size, v.length); assert.ok(v.every((b) => BUTTONS.includes(b)));
});
test('pri zmene tlačidla sa akcie vymenia a žiadna neostane bez tlačidla', () => {
  const m = rebind(PAD0.map, 'a1', 'A'); assert.equal(m.a1, 'A'); assert.equal(m.use, 'RT'); assert.equal(new Set(Object.values(m)).size, ACTIONS.length);
  const { jump, ...bez } = PAD0.map, free = rebind(bez, 'a1', jump); assert.equal(free.a1, jump); assert.ok(!Object.values(free).includes('RT')); assert.deepEqual(rebind(PAD0.map, 'a1', 'RT'), PAD0.map);
});
test('poškodené nastavenie ovládača sa vráti na predvolené', () => {
  for (const bad of [null, 5, 'x', { map: null }, { map: { a1: '<img>' } }, { map: { ...PAD0.map, a1: 'A' } }, { dead: 9, speed: 'x', buzz: NaN }]) assert.deepEqual(tidy(bad), { ...PAD0, map: PAD0.map });
  const ok = tidy({ map: rebind(PAD0.map, 'super', 'DOWN'), dead: 0.2, speed: 1.5, buzz: 0 }); assert.equal(ok.map.super, 'DOWN'); assert.equal(ok.dead, 0.2); assert.equal(ok.buzz, 0);
});
test('staršie nastavenie bez skoku ostane, skok dostane voľné tlačidlo', () => {
  const { jump, ...bez } = PAD0.map, stare = rebind(bez, 'a1', 'A'), t = tidy({ map: stare }).map; assert.equal(jump, 'DOWN'); assert.deepEqual(t, { ...stare, jump: 'DOWN' }); assert.equal(tidy({ map: rebind(bez, 'horse', 'DOWN') }).map.jump, 'LEFT');
});
test('mŕtva zóna páčky je kruhová a za ňou rastie plynule', () => {
  assert.deepEqual(stick(0.1, 0.1, 0.16), { x: 0, y: 0 }); assert.ok(stick(0.18, 0, 0.16).x < 0.05); const d = stick(1, 1, 0.16); assert.ok(Math.abs(Math.hypot(d.x, d.y) - 1) < 1e-9); assert.deepEqual(stick(NaN, 0, 0.16), { x: 0, y: 0 });
});
test('každé tlačidlo má obrázok s popisom pre čítačku', () => {
  for (const f of ['xbox', 'ps']) for (const b of [...BUTTONS, 'L', 'R', 'DPAD']) assert.match(glyph(b, f), /role="img" aria-label="[^"]+"/);
  assert.equal(family('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox'); assert.equal(family('DualSense Wireless Controller (Vendor: 054c)'), 'ps');
});
