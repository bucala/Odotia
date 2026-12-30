import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';
import { ZBRANI } from '../src/world/gladiotske.js';
import { spravne, Gladiotia } from '../src/quests/Gladiotia.js';
import { Chodba } from '../src/quests/Chodba.js';

const J = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url))), G = J('gladiotia'), Q = data.quests, Z = data.zones, ticho = new Proxy(() => {}, { get: () => ticho, apply: () => {} });

test('Gladiotia: dve hlavné a štyri vedľajšie úlohy rôznych typov, chodba z hradu aj z pevnosti', () => {
  assert.deepEqual(Q.main.filter((q) => q.zone === 'gladiotia').map((q) => q.id), ['g_brana', 'g_kral']); const S = Q.side.filter((q) => q.zone === 'gladiotia'); assert.equal(S.length, 4); assert.equal(new Set(S.map((q) => q.objective.type)).size, 4);
  const K = Z.chodba.portals.map((p) => p.to).sort(); assert.deepEqual(K, ['gladiotia', 'hrad']); assert.equal(Z.hrad.portals.find((p) => p.to === 'chodba').flag, 'taj_chodba'); assert.equal(Z.gladiotia.portals.find((p) => p.to === 'chodba').flag, 'chodba_otvorena');
});
test('Dvor kráľov má práve jedno riešenie a hra ho nikde nevypisuje', () => {
  let n = 0; for (let i = 0; i < ZBRANI ** 4; i++) if (spravne([i % 6, Math.floor(i / 6) % 6, Math.floor(i / 36) % 6, Math.floor(i / 216)])) n++; assert.equal(n, 1); assert.ok(!spravne(G.sochy.zaciatok)); assert.equal(new Set(G.sochy.riesenie).size, 4);
  const T = [G.sochy.napis.map((l) => l.text).join(' '), JSON.stringify(J('dennik')), readFileSync(new URL('../README.md', import.meta.url), 'utf8')].join(' '); assert.doesNotMatch(T, /(Alrik|Borin|Kunhut|Torvald)[^.]*(kladiv|halapart|seker|šabl)/i);
  for (const item of Object.values(G.sochy.dar)) assert.ok(J('items').items?.[item] ?? JSON.stringify(J('items')).includes(`"${item}"`), item);
});
test('signálne ohne sa dajú obehnúť a po uplynutí času zhasnú', () => {
  const M = G.ohne.miesta; let najmenej = 1e9; const chod = (p, zv, d) => { if (!zv.length) { najmenej = Math.min(najmenej, d); return; } for (const m of zv) chod(m, zv.filter((x) => x !== m), d + Math.hypot(m[0] - p[0], m[1] - p[1])); }; for (const m of M) chod(m, M.filter((x) => x !== m), 0); assert.ok(najmenej * 1.25 / 5.2 < G.ohne.cas * 0.75, `obeh ${najmenej.toFixed(0)} m`);
  const g = { flags: {}, zone: { lights: [] }, audio: ticho, fx: ticho, hud: ticho, bus: ticho, raise: (f) => { g.flags[f] = true; }, save() {} }, D = new Gladiotia(g), o = () => ({ hori: false, plamen: { visible: false }, svetlo: { pos: { clone: () => ({}) } } }); D.ohne = [o(), o(), o(), o()]; D.zapal(D.ohne[0]); assert.equal(D.cas, G.ohne.cas); D.zapal(D.ohne[1]); D.zhasni(); assert.ok(D.ohne.every((f) => !f.hori) && !g.zone.lights.length && !g.flags.ohne_gladiotie); for (const f of D.ohne) D.zapal(f); assert.ok(g.flags.ohne_gladiotie); assert.equal(D.cas, 0);
});
test('dvere v chodbe pustia iba dve dlane naraz', () => {
  const g = { flags: {}, zoneMap: { removeStatic() {} }, audio: ticho, fx: ticho, hud: ticho, raise: (f) => { g.flags[f] = true; }, gainXp() {}, save() {} }, C = new Chodba(g); C.tu = true; C.d = { position: { x: 0, z: 0 } }; C.dlan(0); for (let i = 0; i < 300; i++) C.tick(1 / 60); C.dlan(1); assert.ok(!g.flags.chodba_otvorena); C.dlan(0); assert.ok(g.flags.chodba_otvorena);
});
test('kráľ má zbraň na každú tretinu súboja', () => { const v = data.enemies.valgard, src = readFileSync(new URL('../src/render/gladioti.js', import.meta.url), 'utf8'); assert.equal(v.zbrane.length, 3); for (const m of v.zbrane) assert.match(src, new RegExp(`${m}:`)); });
