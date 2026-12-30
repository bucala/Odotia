import test from 'node:test';
import assert from 'node:assert/strict';
import { KRAJE, SVET, chodnikLM, chodnikSveta, doSveta, jeZatvoreny, komuPatri, nastavBrany, odKraja, pootoc, prevod, priechodKraja, rotKraja, spoj, vyskaKde, zaHranicou, zaKrajom, zoSveta } from '../src/world/svet.js';
import { odMora, vyskaKraja, vyskaSveta } from '../src/world/krajina.js';
import { odVenca } from '../src/world/veniec.js';
import { CollisionMap } from '../src/world/CollisionMap.js';
import { naList, POLOHA } from '../src/ui/mapa/kralovstvo.js';
import { rimAt } from '../src/world/forest.js';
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
/** Hranice kraja tak, ako ich stráži hra: `v` je výška letu. */
const mapy = () => Object.fromEntries(KRAJE.map((id) => { const B = zones[id].bounds; return [id, new CollisionMap({ bounds: { ...(B.r ? { r: B.r, rim: id === 'les' ? rimAt : undefined } : { x: B.x, z: B.z }), spoj: priechodKraja(id) } })]; })), pusti = (M, id, X, Z, v) => { const p = zoSveta(id, X, Z), o = { x: p.x, z: p.z }; M[id].resolve(p, 0.5, 'hero', v); return Math.hypot(p.x - o.x, p.z - o.z) < 0.01; }, vsetky = () => nastavBrany(() => true);
test('na hraniciach krajov nie je schod ani škára', () => {
  const H = Object.fromEntries(KRAJE.map((id) => [id, vyskaKraja(id)])); let n = 0; for (let X = -320; X <= 420; X += 4) for (let Z = -300; Z <= 380; Z += 4) { const a = komuPatri(X, Z), h = vyskaSveta(X, Z); assert.ok(Number.isFinite(h), `${X}, ${Z}`); if (Math.abs(zaKrajom(a, X, Z)) > 3) continue; for (const b of KRAJE) { if (b === a || Math.abs(zaKrajom(b, X, Z)) > 3) continue; const p = zoSveta(a, X, Z), q = zoSveta(b, X, Z); assert.ok(Math.abs(H[a](p.x, p.z) + vyskaKde(a) - H[b](q.x, q.z) - vyskaKde(b)) < 0.02, `${a} a ${b} pri ${X}, ${Z}`); n++; } } assert.ok(n > 100);
});
test('každý priechod sa dá prejsť po chodníku z kraja do kraja', () => {
  vsetky(); const M = mapy(); for (const s of SVET.spoje) for (const c of s.chodniky.slice(0, s.id === 'les_mraz' ? 2 : 1)) { const videne = new Set(); for (let i = 1; i < c.length; i++) for (let t = 0; t <= 1; t += 0.05) { const X = c[i - 1][0] + (c[i][0] - c[i - 1][0]) * t, Z = c[i - 1][1] + (c[i][1] - c[i - 1][1]) * t, id = zaHranicou(s, s.a, X, Z) > 0 ? s.b : s.a; videne.add(id); assert.ok(pusti(M, id, X, Z), `${s.id} pri ${X.toFixed(0)}, ${Z.toFixed(0)}`); } assert.equal(videne.size, 2, s.id); }
});
test('zatvorená brána sa nedá obísť po zemi ani vzduchom', () => {
  // v tej chvíli príbehu, keď je zatvorené všetko, sa do vedľajšieho kraja dostane hrdina iba voľnými spojmi
  nastavBrany(() => false); for (const s of SVET.spoje) assert.ok(jeZatvoreny(s)); const M = mapy(); for (const s of SVET.spoje) for (const id of [s.a, s.b]) for (const v of [undefined, 40]) { const c = s.chodniky[0]; for (const [x, z] of c) for (let dx = -40; dx <= 40; dx += 4) for (let dz = -40; dz <= 40; dz += 4) { const X = x + dx, Z = z + dz; if (komuPatri(X, Z) === id && zaKrajom(id, X, Z) < -0.6) continue; if (zaHranicou(s, id, X, Z) > 2) assert.ok(!pusti(M, id, X, Z, v), `${s.id} z ${id} pri ${X}, ${Z}`); } }
  vsetky(); const po = (id) => SVET.spoje.find((s) => s.id === id); assert.equal(po('les_mesto').after, 'a_skuska'); assert.equal(po('les_hrad').after, 'l_cesta'); assert.equal(po('les_pust').after, 'z_ozveny'); assert.equal(po('baziny_pust').after, 'z_ozveny'); assert.equal(po('mesto_pristav').flag, 'po_pribehu');
});
test('Skalný veniec uzatvára západ a sever bez medzery', () => {
  vsetky(); const M = mapy(); // z nijakého kraja sa nedá dôjsť, doskočiť ani doletieť za pätu hôr
  for (const id of KRAJE) for (const v of [undefined, 6, 60]) for (let X = -420; X <= 460; X += 5) for (let Z = -340; Z <= 230; Z += 5) if (odKraja(id, X, Z) > 5 && Math.min(chodnikSveta(X, Z), chodnikLM(X, Z)) > 12 && odVenca(X, Z) < 60) assert.ok(!pusti(M, id, X, Z, v), `${id} pri ${X}, ${Z}`);
  // z každého kraja na západ alebo na sever narazí lúč na skaly skôr ako na more
  for (let X = -300; X <= 420; X += 6) { let z = 0; while (z > -400 && odVenca(X, z) > 7) z -= 3; assert.ok(z > -400, `sever pri ${X}`); } for (let Z = -160; Z <= 180; Z += 6) { let x = -100; while (x > -460 && odVenca(x, Z) > 7) x -= 3; assert.ok(x > -460, `západ pri ${Z}`); } assert.ok(odMora(-4, 400) < 0 && odMora(470, 0) < 0, 'juh a východ uzatvára more');
});
test('rázcestník má každý kraj a stojí na voľnom mieste', () => {
  assert.deepEqual(Object.keys(SVET.razcestniky).sort(), [...KRAJE].sort()); for (const [id, [x, z]] of Object.entries(SVET.razcestniky)) { const w = doSveta(id, x, z), B = zones[id].bounds; assert.ok(odKraja(id, w.x, w.z) < -2 || (B.x && Math.abs(x) < B.x && Math.abs(z) < B.z), id); for (const n of [...zones[id].npcs, ...zones[id].props]) assert.ok(Math.hypot(n.pos[0] - x, n.pos[1] - z) > 2.2, `${id}: ${n.id ?? n.tag}`); }
});
test('medzikraj sa dá prejsť oboma chodníkmi a nedá sa obísť', () => {
  vsetky();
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
