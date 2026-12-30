import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';
import { Bezmena, piesen } from '../src/quests/Bezmena.js';
import { Tunel, smer } from '../src/quests/Tunel.js';
import { RADY } from '../src/world/tunel.js';
import { angDiff } from '../src/core/math.js';

const T = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), B = JSON.parse(T('../src/data/bezmena.json')), Q = data.quests, Z = data.zones, ticho = new Proxy(() => {}, { get: () => ticho, apply: () => {} });
const hra = () => { const g = { flags: {}, life: {}, quests: { side: {}, data: Q, step: 0 }, audio: ticho, fx: ticho, hud: ticho, raise: (f) => { g.flags[f] = true; }, tell() {}, save() {}, gainXp() {}, zoneMap: { removeStatic() {} }, hero: { pos: { x: 43, z: 29 } } }; return g; };

test('Mesto za púšťou: dve hlavné a štyri vedľajšie úlohy rôznych druhov, tunel z pyramídy aj z mesta', () => {
  assert.deepEqual(Q.main.filter((q) => q.zone === 'bezmena').map((q) => q.id), ['c_brana', 'c_tong']); const S = Q.side.filter((q) => q.zone === 'bezmena'); assert.equal(S.length, 4); assert.equal(new Set(S.map((q) => q.objective.flag ?? q.objective.type)).size, 4);
  assert.deepEqual(Z.tunel.portals.map((p) => p.to).sort(), ['bezmena', 'pyramida']); for (const z of ['bezmena', 'pyramida']) assert.equal(Z[z].portals.find((p) => p.to === 'tunel').flag, 'taj_tunel');
});
test('mesto nemá meno a Tmara v ňom menujú iba hrdinovia', () => {
  const D = data.dialogues; for (const [k, L] of Object.entries(D)) if (k.startsWith('c_')) for (const l of L) if (/Tmar/.test(l.text)) assert.ok(['belle', 'gadin', 'mussuh', 'pirri'].includes(l.who), `${k}: ${l.who}`); assert.doesNotMatch(JSON.stringify(B), /Tmar/); assert.match(Z.bezmena.name, /za púšťou|bez mena/i);
});
test('pieseň z ohňa: poradie sa neopakuje za sebou a tri kolá úlohu dokončia', () => {
  for (let i = 0; i < 50; i++) { const p = piesen(5); assert.equal(p.length, 5); assert.ok(p.every((x, k) => x >= 0 && x < 5 && x !== p[k - 1])); }
  const g = hra(), M = new Bezmena(g); M.rakety = B.rakety.miesta.map(([x, z], i) => ({ x, z, i })); M.zacni(); for (let k = 0; k < 3; k++) { for (let i = 0; i < 300 && !(M.pis && M.ukaz < 0); i++) M.ohne(0.05); assert.equal(M.pis.length, B.rakety.kola[k]); for (const i of [...M.pis]) M.zvol(i); } assert.ok(g.flags.ohnostroj_hotovy);
  const h = hra(), N = new Bezmena(h); N.rakety = M.rakety; N.zacni(); for (let i = 0; i < 300 && N.ukaz >= 0; i++) N.ohne(0.05); N.zvol((N.pis[0] + 1) % 5); assert.equal(N.pis, null); assert.ok(!h.flags.ohnostroj_hotovy);
});
test('železný vôl: rozvážne prikladanie ho rozbehne, zúrivé nie', () => {
  const skus = (f) => { const g = hra(), M = new Bezmena(g); M.uhlie(); for (let t = 0; t < 90 && !g.flags.vol_hotovy; t += 0.05) { f(M); M.kotol(0.05); } return !!g.flags.vol_hotovy; }; assert.ok(skus((M) => { if (M.tlak + M.pridaj < 50) M.uhlie(); if (M.tlak > 68) M.para(); })); assert.ok(!skus((M) => M.uhlie())); assert.ok(!skus(() => {}));
});
test('záhrada má práve jedno poradie a hra ho nikde nevypisuje', () => {
  const P = (L) => L.length < 2 ? [L] : L.flatMap((x) => P(L.filter((y) => y !== x)).map((r) => [x, ...r])); let n = 0; for (const p of P([0, 1, 2, 3])) { const g = hra(), M = new Bezmena(g); M.misky = p.map(() => ({ x: 0, z: 0, caj: {}, g: { position: { y: 0 } } })); M.kvet = { position: { x: 0, y: 0, z: 0, clone: () => ({}) }, visible: false }; for (const i of p) M.nalej(i); if (g.flags.obdobia_hotovo) n++; else assert.equal(M.nalate.length, 0); } assert.equal(n, 1);
  assert.doesNotMatch(B.obdobia.napis.map((l) => l.text).join(' ') + T('../src/data/dennik.json').match(/"id": "obdobia".*/)[0] + T('../README.md'), /zim[aeuy]\b.*jese[nň].*let[oae]\b/i); for (const [h, id] of Object.entries(B.obdobia.dar)) { const i = data.items.list[id]; assert.equal(i.hero, h); assert.equal(i.tier, 4); }
});
test('v tuneli sa odvracajú práve traja vojaci a po ich otočení sa brána otvorí', () => {
  const g = hra(), M = new Tunel(g); g.life.tunel = []; M.d = { position: { x: 0, y: 0, z: 0 } }; const bokom = RADY.map((_, i) => Math.abs(angDiff(M.uhol(i), smer(i))) > 0.8 ? i : -1).filter((i) => i >= 0); assert.deepEqual(bokom, B.tunel.falosni); let ninja = 0; g.spawnEnemy = () => { ninja++; return { ai: {} }; }; M.otoc(0); assert.equal(ninja, 1); for (const i of bokom) { assert.ok(!g.flags.tunel_otvoreny); M.otoc(i); } assert.ok(g.flags.tunel_otvoreny); assert.ok(!new RegExp(`${B.tunel.falosni.join('.*')}`).test(B.tunel.text.map((l) => l.text).join(' ')));
});
