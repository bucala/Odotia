import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';
import { karty, pocitadlo, rub, splnenych } from '../src/quests/Kronika.js';
import { indicie } from '../src/quests/Dennik.js';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), Q = (step, side = {}) => ({ data: data.quests, step, side, get current() { const q = data.quests.main[step]; return q?.needs && side[q.needs]?.state !== 'done' ? null : q; } });
const HRDINOVIA = ['gadin', 'belle', 'mussuh'], id = (x) => data.quests.main.findIndex((q) => q.id === x);

test('kronika má tri skupiny so správnym počtom kariet a počítadlom', () => {
  for (const hero of HRDINOVIA) { const K = karty(Q(12, { b_zbor: { state: 'done' }, p_dama: { state: 'active' } }), { hero }); assert.deepEqual([K.hlavne.length, K.vedlajsie.length, K.osobne.length], [55, 35, hero === 'mussuh' ? 4 : 2]); assert.equal(pocitadlo(K), 'Hlavné 12/55 · Vedľajšie 1/35'); assert.equal(K.hlavne[12].stav, 'teraz'); assert.equal(K.vedlajsie.find((k) => k.id === 'p_dama').stav, 'teraz'); }
});
test('neobjavená karta je rubom a názov budúcej úlohy sa nikde neukáže', () => {
  const K = karty(Q(3), { hero: 'belle', ponuky: new Set(['b_zbor']) }); assert.ok(K.hlavne.slice(4).every(rub)); assert.ok(!K.hlavne.slice(0, 4).some(rub)); assert.equal(K.vedlajsie.filter((k) => !rub(k)).length, 1); assert.equal(K.hlavne.at(-1).stav, 'zamknuta');
  const x = src('ui/Kronika.js'), zadna = x.slice(x.indexOf('if (zadna)'), x.indexOf('return `<button class="${cls}" data-u')); assert.doesNotMatch(zadna, /nazov/); assert.match(src('ui/mapa/VelkaMapa.js'), /stav === 'buduca' \? 'Neobjavená úloha'/);
});
test('po konci bez svadby sú jej dve miesta inou cestou, Mussuh má zasadnutie Rádu', () => {
  const S = (hero, koniec) => { const K = karty(Q(id('p_slub')), { hero, koniec }).hlavne; return [K[52].nazov, K[53].nazov, K[52].stav, K[53].stav, splnenych(K)]; };
  assert.deepEqual(S('belle', 'WEDDING_ENDING'), ['Deň, keď zvonili zvony', 'Áno', 'hotova', 'hotova', 54]); assert.deepEqual(S('gadin', 'GOOD_ENDING').slice(2), ['ina', 'ina', 52]);
  for (const k of ['GOOD_ENDING', 'SHADOW_ENDING']) assert.deepEqual(S('mussuh', k), ['Pozvánka Rádu', 'Deviata stolička', 'hotova', 'hotova', 54]);
  assert.ok(karty(Q(5), { hero: 'mussuh' }).hlavne.every((k) => k.zona !== 'svadba')); assert.equal(data.quests.main[52].id, 's_ulicka');
});
test('Sľub vody je zamknutý, kým ho zátoka neotvorí', () => { const i = id('p_slub'), s = (side) => karty(Q(i, side), { hero: 'gadin', koniec: 'WEDDING_ENDING' }).hlavne[i].stav; assert.equal(s({}), 'zamknuta'); assert.equal(s({ p_vrak: { state: 'done' } }), 'teraz'); });
test('indícia k hodinám pribudne s úlohou a riešenie nepovie', () => {
  const m = (side, flags = {}) => indicie({ side, flags }).find((c) => c.id === 'hodiny'); assert.equal(m({}), undefined); const c = m({ u_hodiny: { state: 'active' } }); assert.ok(c && !c.hotova); assert.ok(m({ u_hodiny: { state: 'done' } }, { hodiny_bezia: true }).hotova);
  for (const z of data.dialogues ? JSON.parse(src('data/pust.json')).hodiny.znaky : []) if (z !== 'loď') assert.ok(!c.zapisy[0].text.includes(z), z);
});
test('mapa aj denník otvárajú jednu obrazovku', () => { for (const f of ['Game.js', 'quests/Rozsirenia.js', 'ui/Chest.js']) assert.match(src(f), /kronikaScreen\(/, f); assert.doesNotMatch(src('ui/Dennik.js'), /dennikScreen/); });
