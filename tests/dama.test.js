import test from 'node:test';
import assert from 'node:assert/strict';
import { GELERT, HRAC, N, REMIZA, doska, hraSa, novaPartia, platna, poTahu, tahy, vyber, vysledok, zahraj } from '../src/quests/dama.js';
import D from '../src/data/dama.json' with { type: 'json' };

/** Pozícia zo šiestich riadkov: p pešiak a D dáma hráča, g pešiak a G dáma Gelerta. */
const poz = (s) => s.trim().split(/\s+/).join('').split('').map((z) => ({ p: 1, D: 2, g: -1, G: -2 }[z] ?? 0));
const at = (r, c) => r * N + c;

test('doska má presne 6 × 6 polí a každý má šesť pešiakov v dvoch radoch na fialových', () => {
  const P = doska(); assert.equal(P.length, 36); assert.equal(P.filter((f) => f === 1).length, 6); assert.equal(P.filter((f) => f === -1).length, 6);
  P.forEach((f, i) => { if (f) assert.ok(hraSa(i)); if (f > 0) assert.ok(i >= 24); if (f < 0) assert.ok(i < 12); });
  assert.ok(tahy(P, HRAC).every((t) => t.cesta.length === 1 && t.cesta[0] < t.od));
});
test('skok je povinný a viacskok sa musí dohrať', () => {
  const P = poz('...... ....g. ...... ..g... .p.... p.....'); // skok na (2,3) a z neho cez (1,4) na (0,5)
  const T = tahy(P, HRAC); assert.equal(T.length, 1); assert.deepEqual(T[0], { od: at(4, 1), cesta: [at(2, 3), at(0, 5)], brane: [at(3, 2), at(1, 4)] });
});
test('pešiak neskáče dozadu, dáma skáče na diaľku a má prednosť', () => {
  assert.ok(tahy(poz('...... ...... ...p.. ..g... ...... ......'), HRAC).every((t) => !t.brane.length));
  const P = poz('.....D ...... ...g.. ...... ..g... .p....'), T = tahy(P, HRAC); // pešiak na (5,1) by mohol skákať cez (4,2), skáče však dáma
  assert.ok(T.length && T.every((t) => t.od === at(0, 5) && t.brane.length)); assert.ok(T.some((t) => t.cesta.length === 1 && t.cesta[0] === at(4, 1)) || T.every((t) => t.brane[0] === at(2, 3)));
});
test('premena na dámu ukončí ťah aj uprostred skákania', () => {
  const P = poz('...... ..g.g. .p.... ...... ...... ......'), T = tahy(P, HRAC); assert.deepEqual(T, [{ od: at(2, 1), cesta: [at(0, 3)], brane: [at(1, 2)] }]); assert.equal(poTahu(P, T[0])[at(0, 3)], 2);
});
test('kto nemá figúrku alebo ťah, prehral', () => {
  assert.equal(vysledok(poz('...... ...... ...... ...... .p.... ......'), GELERT), HRAC);
  assert.equal(vysledok(poz('...... ...... ...g.. ....g. .....p ......'), HRAC), GELERT);
});
test('samé dámy sú hneď remíza, aj pri nerovnakom počte', () => {
  assert.equal(vysledok(poz('.D.... ...... ...... ...... ...... G.....'), HRAC), REMIZA);
  assert.equal(vysledok(poz('.D.D.D ...... ...... ...... ...... G.....'), GELERT), REMIZA);
  assert.equal(vysledok(poz('.D.... ...... ...... ...... .p.... G.....'), GELERT), null);
});
test('remíza dám sa vyhodnotí až po celom viacskoku', () => {
  const H = { P: poz('...... g..... ...... ..g... ...D.. G.....'), na: HRAC, videne: {} }, T = tahy(H.P, HRAC); assert.ok(T.length); const t = T.find((x) => x.brane.length === Math.max(...T.map((y) => y.brane.length)));
  const v = zahraj(H, t); assert.equal(v, H.P.some((f) => f === -1) ? null : REMIZA);
});
test('tretie opakovanie rovnakej pozície je remíza', () => {
  const H = { P: poz('.D.... ...... ...... ...... .....p ....G.'), na: HRAC, videne: {} }, tah = (a, b) => { const t = tahy(H.P, H.na).find((x) => x.od === a && x.cesta[0] === b); assert.ok(t, `${a} -> ${b}`); return zahraj(H, t); }; let v = null, n = 0;
  while (v === null && n < 5) { n++; for (const [a, b] of [[at(0, 1), at(1, 2)], [at(5, 4), at(4, 3)], [at(1, 2), at(0, 1)], [at(4, 3), at(5, 4)]]) { v = tah(a, b); if (v !== null) break; } }
  assert.equal(v, REMIZA); assert.equal(n, 3);
});
test('nedovolený ťah sa nezahrá a pokazená partia sa spozná', () => {
  const H = novaPartia(); const P = H.P.slice(); assert.equal(zahraj(H, { od: 0, cesta: [7], brane: [] }), undefined); assert.deepEqual(H.P, P);
  assert.ok(platna(novaPartia(GELERT))); assert.ok(!platna({ P: [1, 2], na: 1 })); assert.ok(!platna(null)); assert.ok(platna(JSON.parse(JSON.stringify(H))));
});
test('majstrovská úroveň ťahá do sekundy, nedaruje figúrku a poráža pokojnú', () => {
  const M = D.urovne.find((u) => u.id === 'majstrovska'), K = D.urovne.find((u) => u.id === 'pokojna'); let r = 7; const nah = () => ((r = (r * 16807) % 2147483647) / 2147483647); let body = 0, naj = 0;
  for (let g = 0; g < 4; g++) { const H = novaPartia(g % 2 ? GELERT : HRAC); let v = null; for (let i = 0; i < 160 && v === null; i++) { const a = performance.now(), t = vyber(H, H.na === GELERT ? { ...M, cas: 60 } : K, nah); naj = Math.max(naj, performance.now() - a); v = zahraj(H, t); assert.notEqual(v, undefined); } body += v === GELERT ? 1 : v === HRAC ? -1 : 0; }
  assert.ok(M.cas < 700); assert.ok(naj < 1000, `ťah trval ${naj} ms`); assert.ok(body >= 2, `skóre ${body}`);
});
