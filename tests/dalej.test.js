import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as data from '../src/data/index.js';
import { characters, enemies, quests, zones } from '../src/data/index.js';
import dalej from '../src/data/dalej.json' with { type: 'json' };
import { VYHRA, mozeDalej, novaPlus, poPribehu } from '../src/core/epilog.js';
import { transfer } from '../src/core/prenos.js';
import { odmena, vlna, zosilni } from '../src/combat/plus.js';
import { cestyPre, mam, nasob, preco, uprav, vratit } from '../src/combat/cesty.js';
import { PORADIE, ROZKAZY, dalsiRozkaz, vyber } from '../src/combat/rozkazy.js';
import { dvojica } from '../src/combat/spolu.js';
import { nasledok } from '../src/quests/Nasledky.js';
import { DIELNA, bonus, cena, korist, naPase, smie, uroven, uvar, vylepsi } from '../src/quests/Dielna.js';
import { DENNIK, indicie, plati } from '../src/quests/Dennik.js';
import { POCASIE, stav, tma } from '../src/world/cas.js';
import { hlasky } from '../src/render/mimika.js';

const main = quests.main, V = data.zmeny.verzia;
const hra = (x = {}) => ({ v: V, hero: 'belle', step: main.findIndex((q) => q.id === 'f_tmar'), quest: 'f_tmar', zone: 'ticho', level: 12, prog: { xp: 5, points: 3, up: {} }, bag: { coins: 500, picks: 2, items: [], on: {}, done: { a: 1 }, mat: { ruda: 3, byliny: 2 } }, flags: { vargo_zije: true, final: true, domov: true }, life: { love: 4, arena: { rekord: 6 }, rozkaz: 'bran' }, side: { sirota: { state: 'done', n: 1 } }, usedProps: { x: 1 }, perks: {}, triggers: {}, hope: 5, ...x });

test('po príbehu smie ísť iba ten, kto vyhral a stojí pri konci', () => {
  assert.ok(mozeDalej(hra(), { GOOD_ENDING: 1 }, main)); assert.ok(!mozeDalej(hra(), { BAD_ENDING: 1, DARK_ENDING: 1 }, main)); assert.ok(!mozeDalej(hra({ step: 3 }), { GOOD_ENDING: 1 }, main)); assert.ok(!mozeDalej(null, { GOOD_ENDING: 1 }, main)); assert.ok(!mozeDalej(hra({ life: { epilog: 'GOOD_ENDING' } }), { GOOD_ENDING: 1 }, main));
});

test('hra po príbehu nechá postup, výbavu aj cestu späť a prežije aktualizáciu', () => {
  for (const koniec of VYHRA) {
    const pred = hra(), kopia = structuredClone(pred), s = poPribehu(pred, main, koniec, pred); assert.deepEqual(pred, kopia, 'pôvodná hra sa nesmie zmeniť'); assert.equal(s.zone, 'pristav'); assert.equal(s.quest, undefined); assert.ok(s.flags.vargo_zije && !s.flags.final && !s.flags.domov); assert.equal(!!s.flags.koniec_tien, koniec === 'SHADOW_ENDING'); assert.equal(s.bag.coins, 500); assert.equal(s.back.quest, 'f_tmar'); assert.equal(s.back.back, undefined);
    const r = transfer(s, data); assert.equal(r.save.step, main.length); assert.equal(r.save.zone, 'pristav'); assert.equal(r.save.quest, undefined); assert.equal(r.save.life.epilog, koniec); assert.equal(r.note, null);
    const dlhsi = { ...data, zmeny: { ...data.zmeny, verzia: V + 1 }, quests: { ...quests, main: [...main, { ...main[0], id: 'nova_na_konci' }] } }; const q = transfer(s, dlhsi); assert.equal(q.save.step, main.length + 1, 'nová úloha nesmie hru po príbehu vrátiť do deja'); assert.equal(q.save.zone, 'pristav');
  }
});

test('Nová hra+ začne príbeh odznova a výbava ostane', () => {
  const s = novaPlus(hra()); assert.equal(s.step, 0); assert.equal(s.zone, 'mesto'); assert.deepEqual([s.flags, s.side, s.usedProps, s.done], [{}, {}, {}, []]); assert.equal(s.level, 12); assert.equal(s.bag.coins, 500); assert.deepEqual(s.bag.done, {}); assert.equal(s.life.plus, 1); assert.equal(s.life.arena.rekord, 6); assert.equal(s.life.love, undefined);
  let t = s; for (let i = 0; i < 20; i++) t = novaPlus(t); assert.equal(t.life.plus, 9); assert.equal(transfer(s, data).save.zone, 'mesto');
});

test('nepriatelia v Novej hre+ a v aréne silnejú postupne', () => {
  const m = (...a) => zosilni({ hp: 1, damage: 1, cooldown: 1 }, ...a); assert.deepEqual(m(false), { hp: 1, damage: 1, cooldown: 1 }); for (const boss of [false, true]) for (let n = 1; n < 9; n++) { assert.ok(m(boss, n + 1).hp > m(boss, n).hp); assert.ok(m(boss, n).cooldown >= 0.7); assert.ok(m(boss, 0, n + 1).damage > m(boss, 0, n).damage); }
});

test('aréna volá iba súperov, ktorých hrdina už stretol', () => {
  for (const [t] of [...dalej.arena.druhy, ...dalej.arena.bossovia]) assert.ok(enemies[t], t); for (const [, od] of [...dalej.arena.druhy, ...dalej.arena.bossovia]) assert.ok(main.some((q) => q.id === od), od);
  const nic = vlna(5, () => false, () => 0.5); assert.equal(nic.boss, null); assert.ok(nic.ludia.length && nic.ludia.every((t) => t === 'vojak'));
  for (let n = 1; n <= 40; n++) for (const r of [0, 0.5, 0.999]) { const v = vlna(n, () => true, () => r); assert.ok(v.ludia.length >= 1 && v.ludia.length <= dalej.arena.najviac); assert.ok(v.ludia.every((t) => enemies[t])); assert.equal(!!v.boss, n % 5 === 0); assert.ok(odmena(n).mince > 0); }
});

test('následky volieb: každá voľba má jeden, spustí sa raz a až v pravý čas', () => {
  const L = dalej.nasledky, F = (id) => main.findIndex((q) => q.id === id) + 1; for (const n of L) {
    const f = Object.fromEntries(n.ked.map((k) => [k, true])); assert.ok(zones[n.kraj], n.kraj); assert.equal(nasledok(L, n.kraj, n.miesto, F(n.od), f)?.id, n.id); assert.equal(nasledok(L, n.kraj, n.miesto, 0, f), null); assert.equal(nasledok(L, n.kraj, n.miesto, F(n.od), {}), null); assert.equal(nasledok(L, n.kraj, n.miesto, F(n.od), { ...f, [`n_${n.id}`]: true }), null);
    for (const t of n.prepad ?? []) assert.ok(enemies[t], t); if (n.spojenec) assert.ok(dalej.spojenci[n.spojenec]);
  }
  for (const S of Object.values(dalej.spojenci)) { assert.ok(enemies[S.z]); assert.equal(S.posun.length, 2); }
});

test('kroky v prístave vedú k postavám, ktoré tam naozaj sú', () => { const N = new Set(zones.pristav.npcs.map((n) => n.id)); for (const k of dalej.epilog.kroky) { assert.ok(N.has(k.npc), k.npc); if (k.flag) assert.ok(quests.side.some((q) => q.id === k.flag), k.flag); } });

test('cesty hrdinov: poradie, jedno majstrovstvo a vrátené body', () => {
  for (const hero of Object.keys(characters)) {
    const C = cestyPre(hero); if (!C.length) continue; const [a, b] = C, ma = {}; assert.equal(preco(hero, ma, 99, a.uzly[1].id), 'poradie'); assert.equal(preco(hero, ma, 0, a.uzly[0].id), 'body');
    for (const u of a.uzly) { assert.equal(preco(hero, ma, 99, u.id), null); ma[u.id] = 1; assert.equal(preco(hero, ma, 99, u.id), 'mam'); } for (const u of b.uzly.slice(0, -1)) ma[u.id] = 1; assert.equal(preco(hero, ma, 99, b.uzly.at(-1).id), 'jedno');
    assert.equal(vratit(hero, ma), mam(hero, ma).reduce((n, u) => n + u.cena, 0)); const pred = structuredClone(characters[hero].abilities), po = uprav(hero, ma, characters[hero].abilities); assert.deepEqual(characters[hero].abilities, pred); assert.deepEqual(Object.keys(po), Object.keys(pred)); assert.notDeepEqual(po, pred); assert.ok(nasob(hero, ma, 'hp') >= 1); assert.equal(nasob(hero, {}, 'hp'), 1);
  }
});

test('rozkazy družine menia, na koho a ako ďaleko spoločník ide', () => {
  let r = 'volne'; for (let i = 0; i < PORADIE.length; i++) r = dalsiRozkaz(r); assert.equal(r, 'volne'); const P = (x) => ({ x, y: 0, z: 0 }), e = (x) => ({ pos: P(x), ai: { awake: true } }), blizko = e(4), dalej2 = e(14), h = { pos: P(0) }, c = { pos: P(1), def: { ai: { role: 'ranged', engageRange: 16 } } }, w = { foes: () => [blizko, dalej2], focus: dalej2 };
  assert.equal(vyber(c, h, w, ROZKAZY.volne), blizko); assert.equal(vyber(c, h, w, ROZKAZY.utoc), dalej2); assert.equal(vyber(c, h, { ...w, foes: () => [dalej2] }, ROZKAZY.pri), null);
});

test('spoločný útok má každá dvojica hrdinov bez ohľadu na poradie', () => { for (const [a, b] of [['belle', 'gadin'], ['gadin', 'mussuh'], ['mussuh', 'belle']]) { assert.ok(dvojica(a, b)); assert.equal(dvojica(a, b), dvojica(b, a)); } assert.equal(dvojica('gadin', 'pirri'), null); });

test('dielňa a elixíry: platí sa presne a nad najvyššiu úroveň sa nejde', () => {
  const slot = Object.keys(DIELNA.zlep)[0], bag = { items: ['x'], on: { [slot]: 'x' }, lvl: {}, coins: 9999, mat: { ruda: 99, byliny: 99 }, elix: {}, pas: null }; assert.ok(!vylepsi(bag, 'cudzie')); for (let i = 0; i < DIELNA.max; i++) { const c = cena(bag, 'x'), m = bag.coins, r = bag.mat.ruda; assert.ok(vylepsi(bag, 'x')); assert.equal(bag.coins, m - c.coins); assert.equal(bag.mat.ruda, r - c.ruda); } assert.equal(uroven(bag, 'x'), DIELNA.max); assert.equal(cena(bag, 'x'), null); assert.ok(!vylepsi(bag, 'x'));
  for (const st of Object.keys(DIELNA.zlep[slot])) assert.notEqual(bonus(bag, st), 1); const E = Object.keys(DIELNA.elixiry)[0]; assert.equal(naPase(bag), null); for (let i = 0; i < DIELNA.najviac; i++) assert.ok(uvar(bag, E)); assert.ok(!smie(bag, E)); assert.equal(naPase(bag), E); assert.ok(!uvar({ ...bag, coins: 0, elix: {} }, E));
  assert.ok(korist);
});

test('denník ukáže iba to, čo hrdina naozaj našiel', () => { assert.deepEqual(indicie({ flags: {}, side: {} }), []); const [prva] = DENNIK.indicie, flag = prva.zapisy.find((z) => z.ked.startsWith('flag:')).ked; assert.ok(plati(flag, { flags: { [flag.slice(5)]: true } })); const L = indicie({ flags: { [flag.slice(5)]: true }, side: {} }); assert.equal(L.length, 1); assert.equal(L[0].zapisy.length, 1); assert.ok(!L[0].hotova); });

test('deň sa plynulo strieda s nocou a počasie patrí ku kraju', () => {
  let min = 1, max = 0, p = tma(0); for (let t = 0; t <= POCASIE.den; t += 1) { const v = tma(t); min = Math.min(min, v); max = Math.max(max, v); assert.ok(Math.abs(v - p) < 0.1, `skok v čase ${t}`); p = v; } assert.equal(min, 0); assert.equal(max, 1); assert.ok(Math.abs(tma(5) - tma(5 + POCASIE.den)) < 1e-9);
  for (const kraj of Object.keys(POCASIE.kraje)) { assert.ok(zones[kraj], kraj); for (const r of [0, 0.3, 0.7, 0.999]) assert.equal(typeof stav(kraj, r), 'string'); } assert.equal(stav('podsvetie_ktore_niet', 0.5), 'jasno');
});

test('ústa sa pri m, b, p zavrú a pri á otvoria', () => { const [m, a] = hlasky('má'); assert.equal(m[0], 0); assert.equal(a[0], 1); assert.ok(hlasky('ú')[0][1] < 0); assert.deepEqual(hlasky(''), [[0.12, 0, false]]); });
test('stav družiny neprekáža ovládaniu: rozkaz je ikona vedľa denníka a v denníku nie je', () => {
  const src = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), html = src('index.html'), css = src('src/ui/style.css'), ikony = src('src/ui/icons.js');
  assert.match(html, /id="b-note"[^>]*><\/button><button id="b-druz">/); assert.match(css, /\.team \{[^}]*pointer-events: none/); assert.ok(!/id="team"[^>]*>.*<button/.test(html)); assert.ok(!/ROZKAZY|Rozkaz družine/.test(src('src/ui/Dennik.js'))); for (const r of PORADIE) assert.ok(ikony.includes(`${r}: p(`), r);
});
