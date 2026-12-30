// Živý svet: šepot, ohne, príhody na cestách, mesto, bossovia, sirény, pyramída, fotorežim a kniha činov.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enemies, quests, reached, stepOf, zones as zony } from '../src/data/index.js';
import { Z, vyber } from '../src/quests/pokoj.js';
import { Sepot } from '../src/quests/Sepot.js';
import { Ciny, farby } from '../src/quests/Ciny.js';

const { main, side } = quests, nic = () => {};
const vnutri = (zona, [x, z], kde) => { const B = zony[zona].bounds; assert.ok(B.r ? Math.hypot(x, z) < B.r : Math.abs(x) < (B.x ?? 1e3) && Math.abs(z) < (B.z ?? 1e3), `${kde}: ${x},${z} je mimo oblasti ${zona}`); };

test('živý svet sa odvoláva iba na existujúce úlohy, oblasti, postavy a miesta', () => {
  for (const s of [...Z.sepot.slova, ...Z.ohen.rozhovory, Z.udalosti, Z.mesto]) assert.ok(stepOf(s.od) >= 0, `úloha ${s.od}`);
  for (const id of Z.mesto.nie) assert.ok(main.some((q) => q.id === id), id);
  for (const [k, m] of Object.entries(Z.ohen.miesta)) vnutri(k, m, 'ohnisko');
  for (const [k, L] of Object.entries(Z.udalosti.kraje)) { assert.ok(zony[k]); for (const id of L) assert.ok(Z.udalosti[id], id); if (L.includes('voz')) for (const e of Z.udalosti.voz.prepad[k]) assert.ok(enemies[e], e); }
  for (const m of Z.udalosti.preteky.trat) vnutri('les', m, 'zástavka');
  for (const m of [...Z.mesto.zastavy, ...Z.mesto.brany, ...Z.mesto.stanky]) vnutri('mesto', m, 'mesto');
  for (const m of [...Z.bossovia.lustre.miesta]) vnutri('hrad', m, 'luster'); vnutri('podsvetie', Z.bossovia.peklo.stred, 'kruh');
  assert.ok(Z.bossovia.peklo.od - 2 * Z.bossovia.peklo.krok > 9, 'v ohnivom kruhu ostane dosť miesta na úskok');
});
test('šepot ponúka iba to, čo hráč už prežil, a nič neopakuje', () => {
  const S = Z.sepot.slova; assert.deepEqual(vyber(S, 0, {}, []), []); const koniec = stepOf('f_tmar');
  assert.ok(!vyber(S, koniec, {}, []).some((s) => s.ked)); assert.ok(vyber(S, koniec, { vargo_zije: true }, []).some((s) => s.id === 'vargo_zije')); assert.ok(!vyber(S, koniec, {}, ['ticho']).some((s) => s.id === 'ticho'));
});
test('kto šepotu odpovedal, má silnejšieho Tmara, a iba raz', () => {
  const povie = [], g = { life: { sepot: { ano: 9, nie: 0, bolo: [] } }, tell: (_, l) => povie.push(l.text) }, c = { maxHp: 1000, hp: 1000, buffs: [], addBuff(id, m) { this.buffs.push([id, m]); } }, S = new Sepot(g);
  S.finale(c); S.finale(c); const k = 1 + Z.sepot.sila.hp * Z.sepot.najviac; assert.ok(k <= 1.35, 'finále ostane zvládnuteľné'); assert.ok(Math.abs(c.maxHp - 1000 * k) < 1e-6 && c.buffs.length === 1); assert.deepEqual(povie, [Z.sepot.tmar.poznam.text]);
  const d = { maxHp: 1000, hp: 1000, addBuff: () => assert.fail('bez odpovede sa nemení nič') }; g.life.sepot = { ano: 0, nie: 2, bolo: [] }; S.finale(d); assert.equal(d.maxHp, 1000);
});
test('kniha činov má jedinečné činy, každý sa dá splniť a farby pribúdajú', () => {
  const L = Z.ciny.zoznam; assert.equal(new Set(L.map((c) => c.id)).size, L.length); for (const c of L) { assert.ok(c.step ? stepOf(c.step) >= 0 : c.flag || (c.pocet && c.n > 0), c.id); if (c.step) assert.ok(reached(stepOf(c.step) + 1, c.step), c.id); }
  const zdroje = ['src/quests/Ciny.js', 'src/quests/Bossovia.js', 'src/quests/Pyramida.js', 'src/quests/Sireny.js', 'src/ui/Foto.js', 'src/quests/Zvony.js', 'src/quests/Veza.js', 'src/data/dialogues.json', 'src/data/zivot.json', 'src/data/quests.json'].map((f) => { try { return readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); } catch { return ''; } }).join('\n');
  for (const c of L.filter((x) => x.flag)) assert.ok(zdroje.includes(c.flag), `príznak ${c.flag} nikto nenastaví`);
  const css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8'); let pred = -1; for (const [f, , od] of Z.ciny.farby) { assert.ok(od > pred && od <= L.length); pred = od; if (f) assert.ok(css.includes(`.f-${f.replace('.', '')} `), `farba ${f} nemá vzorku`); } assert.equal(farby(0).length, 1); assert.equal(farby(99).length, Z.ciny.farby.length);
});
test('farba odevu sa dá zmeniť iba na odomknutú a stará hra ju nemá', () => {
  const g = { life: {}, redress: nic, save: nic, audio: { play: nic } }, C = new Ciny(g), v = { key: 'x' }; assert.equal(C.vzhlad(v), v); C.prefarbi('0.97'); assert.equal(g.life.farba, undefined);
  g.life.ciny = { mesto: 1, obri: 1, tron: 1 }; C.prefarbi('0.97'); assert.equal(g.life.farba, '0.97'); assert.equal(C.vzhlad(v).farba, 0.97); assert.notEqual(C.vzhlad(v).key, 'x'); C.prefarbi(''); assert.ok(!('farba' in g.life));
});
test('sirény sa dajú vyriešiť mierom aj bojom a pyramída čaká na Laftu', () => {
  const q = side.find((s) => s.id === Z.sireny.uloha); assert.ok(q); assert.equal(q.zone, 'pristav'); assert.equal(q.objective.id ?? q.objective.flag, 'sireny_hotovo'); assert.ok(zony.pristav.groups.sireny.length >= 3);
  const volby = Z.sireny.rozhovor.flatMap((l) => l.choices ?? []).map((c) => c.set.flag); assert.deepEqual(volby, ['sireny_mier', 'sireny_boj']); assert.equal(Z.sireny.rybari.length, Z.sireny.zobudeni.length); assert.equal(Z.sireny.kroky.length, 4);
  const p = zony.pust.portals.find((o) => o.to === 'pyramida'); assert.equal(p.after, 'u_lafta'); assert.ok(zony.pyramida.portals.some((o) => o.to === 'pust')); for (const n of Z.pyramida.napisy) vnutri('pyramida', n.pos, 'nápis');
  const texty = JSON.stringify([Z.pyramida.napisy, Z.pyramida.zaver, Z.pyramida.odkaz]); assert.ok(!/Tmar/.test(texty), 'v púšti jeho meno nestojí');
});
