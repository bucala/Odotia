import test from 'node:test';
import assert from 'node:assert/strict';
import { SVET, LM, doSveta, pootoc, prevod, priechodKraja, rotKraja, spoj, zaHranicou, zoSveta } from '../src/world/svet.js';
import { poistiLes, vyskaLesa, vyskaMrazu } from '../src/world/medzikraj.js';
import { CollisionMap } from '../src/world/CollisionMap.js';
import { naList, POLOHA } from '../src/ui/mapa/kralovstvo.js';
import { zones } from '../src/data/index.js';
import mapa from '../src/data/mapa/mapa.json' with { type: 'json' };
import { readFileSync } from 'node:fs';

const blizko = (a, b, e = 1e-6) => Math.abs(a - b) < e, src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('bod z kraja do sveta a späť je ten istý', () => {
  for (const id in SVET.kraje) for (const [x, z] of [[0, 0], [12.5, -40], [-81, 3], [7, 97]]) { const w = doSveta(id, x, z), b = zoSveta(id, w.x, w.z); assert.ok(blizko(b.x, x) && blizko(b.z, z), id); }
  const p = prevod('les', 'mraz', -116, -18), q = prevod('mraz', 'les', p.x, p.z); assert.ok(blizko(q.x, -116) && blizko(q.z, -18)); assert.ok(blizko(pootoc('les', 'mraz') + pootoc('mraz', 'les'), 0));
  // smer pohľadu sa otočí rovnako ako body
  const a = 0.7, o = prevod('les', 'mraz', 0, 0), d = prevod('les', 'mraz', Math.sin(a), Math.cos(a)), b = a + pootoc('les', 'mraz'); assert.ok(blizko(d.x - o.x, Math.sin(b)) && blizko(d.z - o.z, Math.cos(b)));
});
test('na hranici lesa a mrazu nie je schod', () => {
  poistiLes(); for (let Z = -230; Z <= 180; Z += 1.5) for (const X of [LM.hranica - 1, LM.hranica, LM.hranica + 1]) { const m = zoSveta('mraz', X, Z), r = Math.abs(vyskaLesa(X, Z) - vyskaMrazu(m.x, m.z)); assert.ok(r < 0.02, `${X.toFixed(1)}, ${Z}: ${r.toFixed(2)} m`); }
});
test('medzikraj sa dá prejsť oboma chodníkmi a nedá sa obísť', () => {
  const s = spoj('les', 'mraz'), M = {}; for (const id of ['les', 'mraz']) M[id] = new CollisionMap({ bounds: { r: zones[id].bounds.r, spoj: priechodKraja(id) } });
  const stoji = (id, X, Z) => { const p = zoSveta(id, X, Z), o = { x: p.x, z: p.z }; M[id].resolve(p, 0.5); return Math.hypot(p.x - o.x, p.z - o.z) < 0.01; };
  for (const c of s.chodniky.slice(0, 2)) for (let i = 1; i < c.length; i++) for (let t = 0; t <= 1; t += 0.1) { const X = c[i - 1][0] + (c[i][0] - c[i - 1][0]) * t, Z = c[i - 1][1] + (c[i][1] - c[i - 1][1]) * t; assert.ok(stoji(X > s.hranica ? 'les' : 'mraz', X, Z), `${X.toFixed(1)}, ${Z.toFixed(1)}`); }
  // okolo priechodov je na hranici všade kopec, cez ktorý sa neprejde
  let brana = 0; for (let Z = -200; Z <= 160; Z += 1) { const l = stoji('les', s.hranica, Z), m = stoji('mraz', s.hranica, Z); assert.equal(l, m, `hranica pri ${Z} platí iba z jednej strany`); if (l) brana++; } assert.ok(brana > 20 && brana < 70, `otvorených ${brana} m`);
  assert.ok(zaHranicou(s, 'les', s.hranica - 3) > 0 && zaHranicou(s, 'mraz', s.hranica + 3) > 0);
});
test('mapa kladie kraje tam, kde vo svete naozaj stoja', () => {
  for (const id in SVET.kraje) { assert.deepEqual(mapa.kraje[id].pos, SVET.kraje[id].pos, id); const w = doSveta(id, 20, -30), m = naList(id, 20, -30); assert.ok(blizko(w.x, m[0]) && blizko(w.z, m[1]), id); } assert.ok(POLOHA.mraz && rotKraja('mraz'));
});
test('kraj zostane po upratovaní taký, aký bol postavený', () => {
  const m = new CollisionMap({ bounds: { r: 50 } }), strom = m.add({ x: 1, z: 1, r: 0.4, h: 6 }), kamen = m.add({ x: 9, z: 1, r: 1, h: 1 }); m.znacka(); m.add({ x: 4, z: 4, r: 1, h: 1 }); m.removeStatic(strom); m.vrat(); assert.deepEqual(m.statics, [kamen]);
});
test('súradnice v údajoch ostali a hra nerastie v Game.js', () => {
  assert.deepEqual(zones.les.portals.find((p) => p.to === 'mraz').pos, [-88, -2]); assert.ok(zones.mraz.portals.some((p) => p.to === 'les')); assert.ok(src('Game.js').split('\n').length <= 515);
  assert.match(src('world/Otvoreny.js'), /gfx\.detail > 0 && !g\.input\.touch/, 'telefón a nízka kvalita nechávajú prechod v hmle'); assert.ok(SVET.rozpocet.chvat < 50 && SVET.nacitaj < SVET.uvolni);
});
