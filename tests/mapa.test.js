import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';
import MAPA from '../src/data/mapa/mapa.json' with { type: 'json' };
import snimky from '../src/data/mapa/snimky.json' with { type: 'json' };
import plany from '../src/data/mapa/plany.json' with { type: 'json' };
import { KRAJINA, LIST, POLOHA, hustota, naList, tajne, treba } from '../src/ui/mapa/kralovstvo.js';
import { vKraji } from '../src/ui/mapa/kraj.js';
import { Prieskum, odkry, rozbal, videl, zPribehu, zabal } from '../src/quests/Prieskum.js';
import { Ukazovatele, ZAHALENE, hlavne, miesta } from '../src/quests/Ukazovatele.js';
import { TVARY } from '../src/ui/Znaky.js';
import { novaPlus } from '../src/core/epilog.js';

const { zones, quests } = data, naListe = ([x, z]) => x > LIST[0] && x < LIST[0] + LIST[2] && z > LIST[1] && z < LIST[1] + LIST[3];

test('každá úloha má na mape svoje miesto a znak', () => {
  for (const q of [...quests.main, ...quests.side]) { const L = miesta(zones, q); assert.ok(L.length, `${q.id} nemá miesto`); for (const p of L) { assert.ok(p.every(Number.isFinite), q.id); assert.ok(naListe(naList(q.zone, ...p)), `${q.id} je mimo listu`); } assert.ok(TVARY[q.objective.type], q.objective.type); }
});
test('každá oblasť je na mape a kraje sa neprekrývajú', () => {
  for (const z in zones) { assert.ok(POLOHA[z], `${z} chýba`); assert.ok(z in plany, `${z} nemá pôdorys, spusti npm run mapa`); assert.ok(naListe(POLOHA[z]), z); }
  for (const a of KRAJINA) for (const b of KRAJINA) if (a < b) { let n = 0; for (let x = LIST[0]; x < LIST[0] + LIST[2]; x += 6) for (let z = LIST[1]; z < LIST[1] + LIST[3]; z += 6) if (vKraji(a, zones[a], x - POLOHA[a][0], z - POLOHA[a][1], -4) && vKraji(b, zones[b], x - POLOHA[b][0], z - POLOHA[b][1], -4)) n++; assert.equal(n, 0, `${a} a ${b}`); }
});
test('každá oblasť má záber z hry a mapa.json pozná iba skutočné oblasti', () => {
  for (const z of Object.keys(zones)) { const m = snimky[z]; assert.ok(m, `${z} nemá záber, spusti npm run mapa`); assert.ok(existsSync(new URL(`../src/assets/mapa/${z}.webp`, import.meta.url)), z); const B = zones[z].bounds; if (B.x) assert.ok(m[2] / 2 >= B.x && m[3] / 2 >= B.z, `${z}: záber je menší ako oblasť`); }
  assert.ok(existsSync(new URL('../src/assets/mapa/krajina.webp', import.meta.url))); for (const z of [...Object.keys(MAPA.kraje), ...MAPA.tajne, ...Object.keys(MAPA.medailony.ukaz)]) assert.ok(zones[z], z);
});
test('mapa nesťahuje zábery miest, ktoré hrdina nenavštívil', () => { const T = treba(() => false); for (const z of ['podsvetie', 'ticho', 'svadba', ...tajne]) assert.ok(!T.includes(z), z); assert.ok(treba((z) => z === 'arena').includes('arena')); });
test('prieskum odkrýva okolie, zapíše sa krátko a znesie poškodený záznam', () => {
  const b = rozbal(); assert.ok(odkry(b, 10, 10)); assert.ok(!odkry(b, 10, 10), 'druhýkrát nič nové'); assert.ok(videl(b, 12, 8)); assert.ok(!videl(b, 60, 10)); const t = zabal(b); assert.ok(t.length < 340); assert.deepEqual(rozbal(t), b);
  for (const zle of [null, 5, 'xx', '***', {}]) assert.ok(rozbal(zle).every((v) => v === 0)); assert.ok(!videl(b, 1e6, -1e6)); assert.doesNotThrow(() => odkry(b, 5000, 0));
});
test('rozohraná hra bez záznamu odkryje miesta splnených úloh, budúce nechá v opare', () => {
  const step = 12, M = zPribehu(data, step); for (const q of quests.main.slice(0, step)) for (const p of miesta(zones, q)) assert.ok(videl(rozbal(M[q.zone]), ...p), q.id); assert.ok(!M.hrad && !M.podsvetie); assert.deepEqual(zPribehu(data, 0), {});
  const { D, nx } = hustota(zones, M), v = (z, x, y) => { const [a, b] = naList(z, x, y); return D[Math.floor((b - LIST[1]) / 4) * nx + Math.floor((a - LIST[0]) / 4)]; }; assert.ok(v('mesto', 0, 4) < 0.1, 'námestie je jasné'); assert.ok(v('hrad', 0, -54) > 0.9, 'trónna sieň je v opare'); const { D: R } = hustota(zones, M, ['hrad']), [a, b] = naList('hrad', 0, -54); assert.ok(R[Math.floor((b - LIST[1]) / 4) * nx + Math.floor((a - LIST[0]) / 4)] < 0.6, 'kúpená mapa opar zriedi');
});
test('chôdza zapisuje prieskum do hry a nová hra+ si ho nechá', () => {
  const g = { data, life: {}, quests: { step: 0, side: {} }, hero: { pos: { x: 0, z: 54 } }, homes: { now: null } }, P = new Prieskum(g); P.enter('mesto'); assert.ok(P.pozna('mesto', 0, 54)); const t = g.life.mapa.mesto; P.tick(); assert.equal(g.life.mapa.mesto, t); g.hero.pos.z = 10; P.tick(); assert.notEqual(g.life.mapa.mesto, t); assert.ok(P.pozna('mesto', 0, 10)); assert.ok(!P.pozna('les', 0, 0));
  assert.deepEqual(novaPlus({ v: 1, hero: 'belle', life: { mapa: g.life.mapa }, bag: {} }).life.mapa, g.life.mapa);
});
test('mapa ukáže všetky hlavné úlohy, ale koniec príbehu neprezradí', () => {
  const L = hlavne({ data: quests, step: 7, current: quests.main[7] }); assert.equal(L.length, quests.main.length); assert.equal(L.filter((u) => u.stav === 'teraz').length, 1); for (const u of L) assert.equal(u.tajna, ZAHALENE.has(u.q.zone) || u.q.id === 'p_slub', u.q.id); assert.ok(!hlavne({ data: quests, step: 99 }).some((u) => u.tajna)); for (const z of ['hviezdy', 'kaplnka', 'vyhna']) assert.ok(tajne.has(z));
});
test('pripnutá vedľajšia úloha vedie ukazovateľ a po skončení sa odopne', () => {
  const q = quests.side.find((x) => x.zone === 'mesto' && x.objective.type === 'collect'), n = { target: () => null }, g = { data, life: { sleduj: q.id }, quests: { side: { [q.id]: { state: 'active' } }, current: quests.main[0] }, zone: { id: 'mesto' }, hero: { pos: { x: 0, z: 0 } }, props: [{ tag: q.objective.tag, x: 9, z: 9 }, { tag: q.objective.tag, x: 2, z: 2 }], npcs: [], combat: { chars: [] }, thief: n, witch: n, escort: n, isOpen: () => true, findTarget: () => ({ x: 50, z: 50 }) }, U = new Ukazovatele(g);
  assert.deepEqual([U.ciel().x, U.druh, U.znak], [2, 'vedlajsia', 'collect']); g.zone.id = 'les'; assert.equal(U.ciel().z, zones.les.portals.find((p) => p.to === 'mesto').pos[1]); g.quests.side[q.id].state = 'done'; g.zone.id = 'mesto'; assert.equal(U.ciel().x, 50); assert.equal(U.druh, 'hlavna'); assert.ok(!g.life.sleduj);
});
test('truhlice na kúpenej mape majú súradnice, ktoré mapa číta', async () => {
  const { Bag } = await import('../src/quests/Bag.js'), items = JSON.parse(readFileSync(new URL('../src/data/items.json', import.meta.url))); for (const c of new Bag(items, zones, 'gadin').chests) assert.ok(naListe([POLOHA[c.zone][0] + c.x, POLOHA[c.zone][1] + c.z]), c.id);
  assert.match(readFileSync(new URL('../src/ui/mapa/VelkaMapa.js', import.meta.url), 'utf8'), /naList\(z, q\.x, q\.z\)/);
});
