import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';
import dama from '../src/data/dama.json' with { type: 'json' };
import dalej from '../src/data/dalej.json' with { type: 'json' };
import { VYHRA, poPribehu } from '../src/core/epilog.js';
import { transfer } from '../src/core/prenos.js';
import { GELERT, HRAC, REMIZA, novaPartia, platna, tahy } from '../src/quests/dama.js';
import { over, skonci, slovom, stavky, zacni } from '../src/quests/stavky.js';
import { LAVKA, lavka, naLavke } from '../src/world/lavka.js';

const main = data.quests.main, side = data.quests.side, stara = JSON.parse(readFileSync(new URL('./hra-5c68e54.json', import.meta.url))), kde = (id) => main.findIndex((q) => q.id === id);
const mesec = (o = {}) => ({ coins: 100, mat: { ruda: 4, byliny: 0 }, ...o });

test('uložená hra z 5c68e54 z každého kroku príbehu sa načíta bez straty a bez návratu', () => {
  for (const [i, [id, zone]] of stara.hlavne.entries()) for (const hero of data.PLAYABLE) {
    if (hero === 'mussuh' && ['s_ulicka', 's_slub'].includes(id)) continue;
    const S = { v: 4, hero, step: i, quest: id, zone, pos: [1, 2, 90], done: stara.hlavne.slice(0, i).map((q) => q[0]), side: { s_byliny: { state: 'done', n: 3 }, s_vlci: { state: 'active', n: 1 } }, prog: { level: 9, xp: 4, points: 2, up: {} }, bag: { coins: 77, picks: 1, items: [], mat: { ruda: 2, byliny: 5 } }, flags: { vargo_zije: true }, life: { arena: { rekord: i % 5 } }, level: 9 }, r = transfer(S, data);
    assert.equal(r.save.quest, id); assert.equal(r.save.step, kde(id)); assert.ok(r.save.step >= i, id); assert.equal(r.save.zone, zone); assert.deepEqual(r.save.pos, S.pos); assert.equal(r.note, null); const drak = r.save.step > kde('m19'); /* kto už Bistuska porazil, premenu na draka si nechá */ assert.deepEqual([r.save.bag, r.save.prog, r.save.flags, r.save.life, r.save.side], [drak && hero === 'mussuh' ? { ...S.bag, items: ['m_k_drak'] } : S.bag, S.prog, drak ? { ...S.flags, drak: true } : S.flags, S.life, S.side]);
    if (i > stara.hlavne.findIndex((q) => q[0] === 't_odveta')) assert.ok(r.save.step > kde('a_skuska'), 'kto je ďalej, má Skúšku piesku splnenú');
  }
});
test('hra po príbehu z 5c68e54 ostane v prístave a Oliverov sľub sa nepýta dvakrát', () => {
  const [id, zone] = stara.hlavne.find((q) => q[0] === 'f_tmar'), S = { v: 4, hero: 'gadin', step: 47, quest: id, zone, done: [], side: {}, prog: { points: 0, up: {} }, bag: mesec(), flags: {}, life: {}, level: 12 };
  for (const koniec of VYHRA) for (const hotovo of [false, true]) { const s = poPribehu(S, main, koniec, S); s.v = 4; s.step = stara.hlavne.length; if (hotovo) s.flags.oliver_hotovo = true; const r = transfer(s, data); assert.equal(r.save.zone, 'pristav'); assert.equal(r.save.step, hotovo ? main.length : kde('p_slub')); assert.equal(r.note, null); }
});
test('po etape 3 je 59 hlavných, 47 vedľajších pre všetkých a 8 osobných úloh, bažiny a mráz majú rovnako', () => {
  assert.equal(main.length, 59); assert.equal(side.filter((q) => !q.hero).length, 47); assert.equal(side.filter((q) => q.hero).length, 8); const n = (z) => [...main, ...side].filter((q) => q.zone === z).length; assert.equal(n('baziny'), 8); assert.equal(n('mraz'), 8);
  assert.equal(main.at(-1).id, 'p_slub'); assert.equal(main[kde('t_odveta') + 1].id, 'a_skuska'); assert.equal(dalej.arena.skuska.vlny.length, 3);
});

test('stávka sa odloží hneď, výhra ju zdvojí, remíza vráti a prehra prepadne', () => {
  for (const [kto, mince] of [[HRAC, 150], [REMIZA, 100], [GELERT, 50]]) { const b = mesec(), D = {}; assert.ok(zacni(b, D, { druh: 'mince', n: 50 }, 'pokojna')); assert.equal(b.coins, 50); assert.ok(platna(D.hra)); skonci(b, D, kto); assert.equal(b.coins, mince); assert.equal(D.hra, undefined); assert.equal(D.stavka, undefined); assert.equal(D.zacina, GELERT); assert.equal(D.vyhry ?? 0, kto === HRAC ? 1 : 0); }
  const b = mesec(), D = {}; assert.ok(zacni(b, D, { druh: 'ruda', n: 3 }, 'majstrovska')); assert.equal(b.mat.ruda, 1); skonci(b, D, HRAC); assert.equal(b.mat.ruda, 7);
});
test('pád hry ani poškodená partia stávku nezoberú', () => {
  const b = mesec(), D = {}; zacni(b, D, { druh: 'mince', n: 25 }, 'pozorna'); const ulozene = JSON.parse(JSON.stringify({ b, D })); assert.ok(over(ulozene.b, ulozene.D)); assert.equal(ulozene.b.coins, 75); assert.ok(tahy(ulozene.D.hra.P, ulozene.D.hra.na).length, 'partia sa dá dohrať');
  ulozene.D.hra.P = [1, 2]; assert.ok(!over(ulozene.b, ulozene.D)); assert.equal(ulozene.b.coins, 100); assert.equal(ulozene.D.hra, undefined); assert.ok(over(ulozene.b, ulozene.D)); assert.equal(ulozene.b.coins, 100, 'vráti sa iba raz');
});
test('stávkovať sa dá iba to, čo hráč má, a na dlh nikdy', () => {
  const D = {}, L = stavky(mesec(), D); assert.deepEqual(L.filter((s) => s.druh === 'mince').map((s) => s.n), dama.stavky.mince); assert.ok(L.some((s) => s.druh === 'ruda') && !L.some((s) => s.druh === 'byliny')); assert.ok(L.every((s) => ['mince', 'ruda', 'byliny'].includes(s.druh)));
  assert.ok(stavky(mesec(), { partie: 1 }, { ...dama.stavky, surovinyIbaPrva: true }).every((s) => s.druh === 'mince'), 'v údajoch sa dá prepnúť na suroviny iba prvý raz'); assert.deepEqual(stavky({ coins: 3, mat: {} }, D), [null]); assert.deepEqual(stavky({ coins: 3, mat: {} }, { partie: 4 }), [null]);
  for (const s of [{ druh: 'mince', n: 500 }, { druh: 'mince', n: -5 }, { druh: 'items', n: 1 }]) { const b = mesec(); assert.ok(!zacni(b, {}, s, 'pokojna')); assert.equal(b.coins, 100); }
  const b = mesec(), H = { hra: novaPartia(HRAC), stavka: null }; assert.ok(!zacni(b, H, { druh: 'mince', n: 10 }, 'pokojna'), 'rozohraná partia sa neprepíše'); assert.equal(b.coins, 100);
  assert.equal(slovom(null), 'čaj'); assert.equal(slovom({ druh: 'ruda', n: 2 }), '2 kilá rudy'); assert.equal(slovom({ druh: 'mince', n: 25 }), '25 mincí');
});

test('lávka púšťa cez vodu až po oprave', () => {
  const map = { statics: LAVKA.vody.map(([x, z]) => ({ x, z, r: 6 })), heightAt: () => -2 }, k = { at: () => {} }; lavka(map, k); const [x, z] = [(LAVKA.od[0] + LAVKA.do[0]) / 2, (LAVKA.od[1] + LAVKA.do[1]) / 2]; assert.ok(naLavke(x, z)); assert.ok(!naLavke(x + 4, z + 4)); assert.ok(map.statics.every((c) => !c.most({ x, z }))); assert.equal(map.heightAt(x, z), -2); map.oprava = true; assert.ok(map.statics.every((c) => c.most({ x, z }) && !c.most({ x: x + 4, z: z + 4 }))); assert.ok(map.heightAt(x, z) > 0);
});
test('uspávanka ani Hrungarov odkaz sa neblokujú v nijakom poradí', () => {
  const o = side.find((q) => q.id === 'o_hrungar'); assert.deepEqual([o.needs].flat().sort(), ['o_obri', 's_ladove']); for (const q of side) if ([q.needs].flat().includes('o_hrungar')) assert.fail(q.id);
  const src = readFileSync(new URL('../src/quests/Obri.js', import.meta.url), 'utf8'); assert.match(src, /g\.yeti\.angry/, 'pri nahnevanom Yetoslavovi roh iba počká');
});
