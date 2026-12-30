import test from 'node:test';
import assert from 'node:assert/strict';
import { VODA as V, dychaj, let_, ponor } from '../src/combat/voda.js';
import { skoc, stupaj } from '../src/combat/vyska.js';
import { CollisionMap } from '../src/world/CollisionMap.js';
import { KU_MORU, doSveta, priechodKraja, zoSveta } from '../src/world/svet.js';
import { HLADINA, odMora, vyskaKraja, vyskaSveta } from '../src/world/krajina.js';
import { Voda } from '../src/quests/Voda.js';
import { Plavba } from '../src/quests/Plavba.js';
import { zones } from '../src/data/index.js';
import mapa from '../src/data/mapa/mapa.json' with { type: 'json' };

const ticho = new Proxy(() => {}, { get: () => ticho, apply: () => {} }), bod = (x, z, y = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; }, clone() { return bod(this.x, this.z, this.y); }, setY(v) { this.y = v; return this; } });
const jazero = () => { const m = new CollisionMap({ bounds: { r: 100 }, height: (x, z) => (Math.hypot(x, z) < 20 ? -4 : Math.hypot(x, z) < 24 ? -4 + (Math.hypot(x, z) - 20) : 0) }); m.add({ x: 0, z: 0, r: 24, h: 0.1, voda: true }); m.hladina = (x, z) => (Math.hypot(x, z) < 26 ? -0.9 : -99); return m; };
const postava = (x, z) => ({ active: true, stunT: 0, ai: {}, radius: 0.4, team: 'hero', mana: 100, wings: true, air: false, fly: false, vup: 0, hp: 100, maxHp: 100, height: 1.75, pos: bod(x, z), move: bod(0, 0), stat: () => 0 });

test('do hlbokej vody smie iba hrdina, družina, nepriatelia a kôň ostanú na brehu', () => {
  const m = jazero(), p = bod(5, 0); m.resolve(p, 0.4, 'hero'); assert.ok(Math.hypot(p.x, p.z) > 23.9); const h = bod(5, 0); m.resolve(h, 0.4, 'hero', -2); assert.equal(h.x, 5); m.suchy = true; m.resolve(h, 0.4, 'hero', -2); assert.ok(Math.hypot(h.x, h.z) > 23.9);
});
test('plytčina sa dá prebrodiť, v hĺbke nad ramená hrdina pláva a z vody nevyskočí ani nevzlietne', () => {
  const m = jazero(), w = { map: m, fx: ticho }, c = postava(23.6, 0); c.ponor = ponor(1.75, 1); c.pos.y = -0.4; stupaj(c, 0.016, w, -0.4); assert.ok(!c.vode); assert.ok(Math.abs(c.pos.y + 0.4) < 1e-9);
  c.pos.x = 10; c.pos.y = -0.9; for (let i = 0; i < 40; i++) stupaj(c, 0.016, w, c.pos.y); assert.ok(c.vode); assert.ok(Math.abs(c.pos.y - (-0.9 - c.ponor)) < 1e-6, 'hlava ostáva nad hladinou'); assert.equal(skoc(c, w), false);
  const t = postava(10, 0); t.ponor = 1.4; t.air = true; t.pos.y = 9; for (let i = 0; i < 200; i++) stupaj(t, 0.016, w, t.pos.y); assert.ok(!t.air && t.vode, 'pád končí vo vode, nie na dne');
});
test('dych: chvíľa na návrat, potom ubúda zdravie a na brehu sa dych vráti', () => {
  const s = { dych: 1, sila: 1 }; let t = 0, hp = 1; while (hp > V.minimum && t < 60) { hp -= dychaj(s, true, 0.05); t += 0.05; if (t < V.dych - 0.1) assert.equal(hp, 1); } assert.ok(t > V.dych + 5 && t < V.dych + 12, `${t}`); for (let i = 0; i < 100; i++) dychaj(s, false, 0.05); assert.equal(s.dych, 1);
});
test('koho voda premôže, toho vyplaví na posledné suché miesto; o nič nepríde', () => {
  const m = jazero(), h = postava(30, 0), g = { hero: h, party: [h], zoneMap: m, zone: { id: 'les' }, horse: {}, state: 'play', audio: ticho, fx: ticho, hud: ticho, input: ticho, combat: {}, bag: { coins: 7 }, fade: (f) => f() }, M = new Voda(g); M.tick(0.1); h.pos.set(8, -2, 0); h.vode = true; for (let i = 0; i < 300 && h.vode; i++) M.tick(0.1);
  assert.ok(!h.vode); assert.ok(Math.abs(h.pos.x - 30) < 0.01); assert.ok(h.hp >= 35 && h.active); assert.equal(g.bag.coins, 7); assert.equal(M.s.dych, 1); assert.ok(!g.moving);
});
test('let nad morom: v polovici cesty sily dôjdu, kto sa hneď vráti, doletí', () => {
  const L = V.let, let1 = (v, otoc) => { const s = { dych: 1, sila: 1 }; let d = 0, p = 0, smer = 1; for (let t = 0; t < 40; t += 0.05) { p = d; d += v * smer * 0.05; if (!let_(s, d, p, 0.05)) return d; if (d > otoc) smer = -1; if (smer < 0 && d < 0) return 0; } return d; };
  for (const v of [5, 8, 12, 20]) { const d = let1(v, 1e9); assert.ok(d > L.dosah && d < L.dosah + L.hranica + 2, `${v}: ${d}`); assert.equal(let1(v, L.dosah + Math.min(v, 12)), 0, `návrat ${v}`); }
  // zametanie sem a tam za polovicou nepomôže
  const s = { sila: 1 }; let d = L.dosah + 5, k = 0; for (; k < 400 && s.sila > 0; k++) { const p = d; d += k % 2 ? -0.02 : 0.5; let_(s, d, p, 0.05); } assert.ok(k < 200);
});
test('prieliv: ostrov leží ďalej, ako sa dá doletieť, a mapa sedí so svetom', () => {
  const M = KU_MORU[0], [bx, bz] = M.breh, [ox, oz] = M.ostrov, d = Math.hypot(ox - bx, oz - bz) - 46; assert.ok(Math.abs(d / 2 - V.let.dosah) < 2, `polovica je ${d / 2}`); assert.ok(d > V.let.dosah + V.let.hranica + 15); assert.deepEqual(mapa.kraje.ostrov.pos, M.ostrov); assert.ok(Math.abs(odMora(bx, bz)) < 6, 'breh je na brehu');
  for (let t = 14; t < 75; t += 3) assert.ok(vyskaSveta(bx + (ox - bx) / (d + 46) * t, bz + (oz - bz) / (d + 46) * t) < HLADINA - 2.4, `hlboko ${t}`);
});
test('k moru sa dá z bažín dôjsť s družinou, nad vodu smie iba hrdina a na druhý breh nikto', () => {
  const M = KU_MORU[0], m = new CollisionMap({ bounds: { r: 82, spoj: priechodKraja('baziny') } }), A = {}, pust = (X, Z, y) => { zoSveta('baziny', X, Z, A); const p = { x: A.x, z: A.z }; m.resolve(p, 0.4, 'hero', y); return Math.hypot(p.x - A.x, p.z - A.z) < 1e-6; };
  for (const [x, z] of M.chodniky[0]) { assert.ok(pust(x, z), `${x}`); assert.ok(vyskaSveta(x, z) > HLADINA - 0.3); } assert.ok(!pust(310, 216)); assert.ok(pust(310, 216, 5)); for (const y of [-2, 5, 14]) assert.ok(!pust(...M.ostrov, y));
  const O = zones.ostrov.bounds, o = new CollisionMap({ bounds: O }), h = { x: 0, z: 100 }; o.resolve(h, 0.4, 'hero', 6); assert.equal(h.z, 100); o.resolve(h, 0.4, 'hero'); assert.ok(h.z < 54);
});
test('hlboké je jazero aj more v zátoke, bažinové kaluže a oáza sa nemenia', () => {
  const les = vyskaKraja('les'), za = vyskaKraja('pristav'); for (const [x, z] of [[52, 0], [66, 6], [40, -9]]) assert.ok(-0.95 - les(x, z) > 2.2); for (const [x, z] of [[-40, -20], [0, -30], [20, -40]]) assert.ok(HLADINA - za(x, z) > 3); void doSveta;
});
test('na ostrov vedie iba loďka: príchod po vode, hráč na chvíľu nevládne pohybom a potom stojí na pláži', async () => {
  const P = Object.entries(zones).flatMap(([z, d]) => (d.portals ?? []).filter((p) => (p.to === 'ostrov' && z !== 'jaskyna') || (z === 'ostrov' && p.to !== 'jaskyna'))); assert.equal(P.length, 2); assert.ok(P.every((p) => p.lod && /loďk/.test(p.label)));
  const h = postava(1, 45), log = [], lod = { g: { position: bod(0, 0), rotation: { set() {} } }, vesluj() {}, zrus() {} }, m = new CollisionMap({ bounds: zones.ostrov.bounds }); m.hladina = () => -0.6; const g = { hero: h, party: [h], zoneMap: m, zone: { id: 'ostrov', def: zones.ostrov }, portals: [], hud: ticho, audio: ticho, input: { setEnabled: (v) => log.push(v) }, time: 0 }, M = new Plavba(g, () => lod);
  M.bola = 'baziny'; for (const _ of M.po('ostrov')); assert.ok(M.pluje && g.preteky); M.tick(0.1); assert.ok(h.pos.z > 90); for (let i = 0; i < 100; i++) M.tick(0.1); assert.ok(!M.pluje && !g.preteky); assert.equal(log.at(-1), true); assert.deepEqual([h.pos.x, h.pos.z], zones.ostrov.spawn.slice(0, 2));
  M.bola = undefined; for (const _ of M.po('ostrov')); assert.ok(!M.pluje, 'po načítaní hry sa nepláva');
});
