import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';
import { Ostrov, korist, poradie, slovo, spravne } from '../src/quests/Ostrov.js';

const T = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), O = JSON.parse(T('../src/data/ostrov.json')), Q = data.quests, Z = data.zones, ticho = new Proxy(() => {}, { get: () => ticho, apply: () => {} });
const hra = () => { const g = { flags: {}, life: {}, quests: { side: {} }, audio: ticho, fx: ticho, hud: ticho, bag: { coins: 100 }, raise: (f) => { g.flags[f] = true; }, tell() {}, save() {}, gainXp() {}, zoneMap: { removeStatic() {} }, hero: { pos: { x: 0, z: 0 } } }; return g; };

test('Opičí ostrov: tri vedľajšie úlohy rôznych druhov, žiadna hlavná, a jaskyňa zamknutá za hádankou', () => {
  const S = Q.side.filter((q) => q.zone === 'ostrov'); assert.deepEqual(S.map((q) => q.id), ['ov_lod', 'ov_kraby', 'ov_preteky']); assert.ok(!Q.main.some((q) => ['ostrov', 'jaskyna'].includes(q.zone)));
  assert.equal(Z.ostrov.portals.find((p) => p.to === 'jaskyna').flag, 'opice_dvere'); assert.equal(Z.baziny.portals.find((p) => p.to === 'ostrov').after, 'b_krystaly'); assert.ok(Z.ostrov.portals.some((p) => p.to === 'baziny')); assert.ok(Z.jaskyna.portals.some((p) => p.to === 'ostrov'));
});
test('kruh štyroch ciest: každý postoj príde raz, štyri správne kroky otvoria závoj a chyba začne odznova', () => {
  for (let i = 0; i < 40; i++) assert.deepEqual([...poradie()].sort(), [0, 1, 2, 3]);
  const g = hra(), M = new Ostrov(g); M.nove(); for (let k = 0; k < 4; k++) { assert.ok(!g.flags.opice_kruh); assert.equal(M.vykroc((spravne(M.rad[M.kolo], M.znaky) + 360) % 360), true); } assert.ok(g.flags.opice_kruh);
  const h = hra(), N = new Ostrov(h); N.nove(); N.vykroc((spravne(N.rad[0], N.znaky) + 360) % 360); assert.equal(N.kolo, 1); const ma = spravne(N.rad[1], N.znaky), ina = O.kruh.cesty.find((c) => c !== ma); assert.equal(N.vykroc((ina + 360) % 360), true); assert.equal(N.kolo, 0);
  N.rad = [0, 1, 2, 3]; assert.equal(N.vykroc(180), false, 'vchodom sa dá z kruhu vždy odísť');
});
test('obrázkové dvere majú jediné riešenie, na začiatku nie sú otvorené a hra slovo nikde nevypisuje', () => {
  const R = O.rebus, ma = R.slovo.map((s, i) => R.kamene[i].indexOf(s)); assert.ok(ma.every((i) => i >= 0)); const W = slovo(ma); assert.equal(W.length, 6); assert.notDeepEqual(ma, R.zaciatok); for (const k of R.kamene) assert.equal(new Set(k.map((s) => s[0])).size, 4, 'písmená kameňa sa neopakujú');
  const g = hra(), M = new Ostrov(g); for (let i = 0; i < 6; i++) while (M.s.kamene[i] !== ma[i]) { assert.ok(!g.flags.opice_dvere); M.otoc(i); } assert.ok(g.flags.opice_dvere); const zle = new RegExp(W, 'i'); for (const t of [R.napis, O.vzorNapis, O.piesen].map((x) => JSON.stringify(x))) assert.doesNotMatch(t, zle);
});
test('zlodejka berie málo, chudobného nechá a má strop', () => {
  for (let i = 0; i < 50; i++) { const n = korist(100, 0); assert.ok(n >= O.zlodej.min && n <= O.zlodej.max); } assert.equal(korist(O.zlodej.nechaj - 1, 0), 0); assert.equal(korist(500, O.zlodej.strop), 0); assert.ok(korist(500, O.zlodej.strop - 1) <= 1);
});
test('výmena: tri banány za tri veci a bez banána nič', () => {
  const g = hra(), M = new Ostrov(g); M.vymen(0); assert.equal(M.s.dal.length, 0); for (let i = 0; i < 3; i++) { M.odtrhni(i); M.vymen(i); } assert.ok(g.flags.veci_perly); assert.equal(M.s.banany, 0); assert.ok(O.veci.banany.length > O.veci.opice.length);
});
test('preteky: kto beží šprintom, vyhrá, kto ide krokom, prehrá', () => {
  const X = O.preteky, bez = (v) => { const g = hra(), M = new Ostrov(g), h = { x: X.start[0], z: X.start[1] }, p = { x: h.x + 1, z: h.z }; M.start(); for (let t = 0; t < 120; t += 0.05) { const r = M.bezi(0.05, h, p); if (r) return r; if (M.beh.k < 0) continue; const [x, z] = X.kruhy[M.beh.ja], d = Math.hypot(x - h.x, z - h.z); h.x += (x - h.x) / d * v * 0.05; h.z += (z - h.z) / d * v * 0.05; } return null; }; assert.equal(bez(7.6), 'vyhra'); assert.notEqual(bez(5.4), 'vyhra');
});
test('Tmar na ostrove nemá meno, poklad dá každému hrdinovi jeho legendárny odev', () => {
  assert.doesNotMatch(JSON.stringify(O), /Tmar/); for (const [k, L] of Object.entries(data.dialogues)) if (k.startsWith('ov_')) assert.doesNotMatch(JSON.stringify(L), /Tmar/); for (const [h, id] of Object.entries(O.dar)) { const i = data.items.list[id]; assert.equal(i.hero, h); assert.equal(i.tier, 4); assert.equal(i.slot, 'outfit'); }
});
