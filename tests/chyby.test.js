import test from 'node:test';
import assert from 'node:assert/strict';
import { Errors } from '../src/core/chyby.js';

test('chyby sa zachytia, opakované sa iba počítajú a zoznam nerastie', () => {
  const on = {}, E = new Errors({ addEventListener: (k, f) => { on[k] = f; } }), e = new Error('pokus'); for (let i = 0; i < 500; i++) on.error({ error: e }); on.unhandledrejection({ reason: 'sieť' }); assert.equal(E.list.length, 2); assert.equal(E.list[0].n, 500);
  assert.match(E.report({ oblast: 'les' }), /oblast: les[^]*500× Error: pokus[^]*sieť/); for (let i = 0; i < 90; i++) E.add(new Error(`x${i}`)); assert.equal(E.list.length, 20);
});
