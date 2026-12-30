import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';
import pust from '../src/data/pust.json' with { type: 'json' };
import dalej from '../src/data/dalej.json' with { type: 'json' };
import { transfer } from '../src/core/prenos.js';
import { DLZKA, naTrase } from '../src/quests/trasa.js';
import { osvetlene } from '../src/quests/Zrkadla.js';
import { nasledok } from '../src/quests/Nasledky.js';

const main = data.quests.main, side = data.quests.side, kde = (id) => main.findIndex((q) => q.id === id), stara = JSON.parse(readFileSync(new URL('./hra-5c68e54.json', import.meta.url)));
const zdroj = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('púšť stojí medzi ozvenami a kráľom obrov a má tri hlavné a štyri vedľajšie úlohy', () => {
  assert.deepEqual(main.slice(kde('z_ozveny'), kde('m11') + 1).map((q) => q.id), ['z_ozveny', 'u_karavana', 'u_studna', 'u_lafta', 'c_brana', 'c_tong', 'm11']);
  assert.deepEqual(side.filter((q) => q.zone === 'pust').map((q) => q.id).sort(), ['u_dzin', 'u_hodiny', 'u_koberec', 'u_tava']); const p = data.zones.les.portals.find((x) => x.to === 'pust'); assert.equal(p.after, 'z_ozveny'); assert.ok(data.zones.pust.portals.some((x) => x.to === 'les'));
});
test('stará hra za púšťou má jej úlohy za sebou a kraj otvorený, pred ňou ide normálne', () => {
  for (const [i, [id, zone]] of stara.hlavne.entries()) {
    const S = { v: 4, hero: 'gadin', step: i, quest: id, zone, pos: [1, 2, 90], done: stara.hlavne.slice(0, i).map((q) => q[0]), side: {}, prog: { level: 9, xp: 4, points: 2, up: {} }, bag: { coins: 5 }, flags: {}, life: {} }, r = transfer(S, data);
    assert.equal(r.save.quest, id); assert.equal(r.save.zone, zone); assert.equal(r.save.step > kde('u_lafta'), i >= stara.hlavne.findIndex((q) => q[0] === 'm11'), id); assert.ok(!r.save.flags.lafta_poznany, 'kto Laftu nestretol, nemá ho medzi známymi');
  }
});
test('karavána ide po celej trase, dva razy ju prepadnú a nijaká jej postava sa nedá stratiť', () => {
  const K = pust.karavana, V = { x: 0, z: 0 }; naTrase(0, V); assert.deepEqual([V.x, V.z], K.cesta[0]); naTrase(DLZKA + 50, V); assert.ok(Math.hypot(V.x - K.cesta.at(-1)[0], V.z - K.cesta.at(-1)[1]) < 1e-6); let x = NaN, z = 0;
  for (let s = 0; s <= DLZKA; s += 0.5) { naTrase(s, V); if (s) assert.ok(Math.hypot(V.x - x, V.z - z) < 0.51, 'krok trasy bez skoku'); x = V.x; z = V.z; } assert.equal(K.prepady.length, 2); assert.equal(K.tlupy.length, 2); assert.ok(K.prepady[0] < K.prepady[1] && K.prepady[1] < 1); assert.ok(K.tlupy.flat().every((t) => data.enemies[t]));
});
test('zrkadlá na začiatku nesvietia, dajú sa vyriešiť a poradie otáčania nevadí', () => {
  const Z = pust.zrkadla; assert.equal(Z.zaciatok.length, 3); assert.ok(osvetlene(Z.zaciatok) < 3); let cesty = 0; for (let a = 0; a < Z.smerov; a++) for (let b = 0; b < Z.smerov; b++) for (let c = 0; c < Z.smerov; c++) if (osvetlene([a, b, c]) === 3) cesty++; assert.equal(cesty, 1);
  const H = pust.hodiny; assert.notDeepEqual(H.zaciatok, H.riesenie); assert.ok([...H.zaciatok, ...H.riesenie].every((i) => i >= 0 && i < H.znaky.length));
});
test('voľby u faraóna aj u džina sa vylučujú a každá má svoj následok', () => {
  const volby = Object.values(data.dialogues).flat().flatMap((l) => (l?.choices ? [l.choices] : [])), par = (a, b) => volby.filter((v) => { const s = JSON.stringify(v); return s.includes(`"${a}"`) && s.includes(`"${b}"`); });
  for (const [a, b] of [['lafta_straz', 'lafta_priatel'], ['dzin_volny', 'dzin_mince']]) { const v = par(a, b); assert.equal(v.length, 1, a); for (const c of v[0]) { const s = JSON.stringify(c); assert.ok(s.includes(`"${a}"`) !== s.includes(`"${b}"`), 'jedna odpoveď zdvihne iba jeden príznak'); } }
  const krok = kde('m13'), F = (f) => nasledok(dalej.nasledky, 'hrad', 'nadvorie', krok, { lafta_poznany: true, ...f }); assert.equal(F({ lafta_straz: true })?.id, 'lafta_straz'); assert.notEqual(F({ lafta_priatel: true })?.id, 'lafta_straz'); assert.notEqual(F({ lafta_straz: true, n_lafta_straz: true })?.id, 'lafta_straz', 'strážcovia prídu iba raz');
  assert.equal(dalej.tmar.priznak, 'lafta_priatel'); assert.ok(dalej.tmar.podiel < dalej.tmar.pod, 'zásah súboj neukončí');
});
test('Lafta príde na svadbu a jeho osud sa ukáže iba tomu, kto ho naozaj stretol', () => {
  assert.equal(data.zones.svadba.npcs.find((n) => n.id === 'lafta').when, 'lafta_poznany'); assert.match(JSON.stringify(data.endings), /lafta_poznany/);
});
test('ľudia zo Záharu nevyslovia Tmarovo meno', () => {
  const ludia = new Set(['zubaida', 'idris', 'lafta', 'nadir', 'sahira', 'dzin', 'zstraz']), vsetko = []; const chod = (o) => { if (!o || typeof o !== 'object') return; if (typeof o.who === 'string' && typeof o.text === 'string') vsetko.push(o); for (const v of Object.values(o)) chod(v); }; chod(data.dialogues); chod(data.life); chod(dalej);
  const ich = vsetko.filter((l) => ludia.has(l.who)); assert.ok(ich.length > 20); for (const l of ich) assert.doesNotMatch(l.text, /Tmar/, l.text);
});
test('riešenie hodín ani zrkadiel nie je v README', () => {
  const r = zdroj('README.md'); for (const m of r.matchAll(/kohút[^.\n]{0,40}slnko[^.\n]{0,40}loď/gi)) assert.fail(m[0]);
});
