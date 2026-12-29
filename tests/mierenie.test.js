import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { PLAYABLE, characters, enemies } from '../src/data/index.js';
import { EventBus } from '../src/core/EventBus.js';
import { Combat } from '../src/combat/Combat.js';
import { Character } from '../src/combat/Character.js';
import { CollisionMap } from '../src/world/CollisionMap.js';
import { UHOL, zameraj } from '../src/combat/mier.js';
import { VYSKA, skoc, stupaj } from '../src/combat/vyska.js';
import { ZONY, rana, vyskaZony, zona } from '../src/combat/zasah.js';
import { PLAN, kryt, naraz, rozdel } from '../src/combat/taktika.js';
import { KROKY, dopad, hlasitost } from '../src/core/kroky.js';
import { Jester } from '../src/quests/Jester.js';
import { PLAST, SRDCE, srdce } from '../src/world/veza.js';
const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : noop), apply: () => noop, set: () => true });
const arena = (id = 'gadin', b = {}) => {
  const w = new Combat({ bus: new EventBus(), fx: noop, map: new CollisionMap({ bounds: { r: 60 }, ...b }) }), hero = new Character(id, characters[id], { team: 'hero', control: 'player' }); w.chars.push(hero); w.hero = hero;
  const foe = (type, x, z) => { const e = new Character(type, enemies[type], { team: 'enemy' }); e.pos.set(x, 0, z); return w.add(e); }; return { w, hero, foe, run: (s) => { for (let i = 0; i < s * 60; i++) w.tick(1 / 60); } };
};

test('mierenie: uhol hore a dole je spolu 165 stupňov', () => assert.ok(Math.abs(UHOL * 2 * 180 / Math.PI - 165) < 1e-9));
test('zásah: hlava bolí viac než telo a nohy menej', () => {
  const { hero, foe } = arena(), e = foe('vojak', 0, 5); for (const z of ['hlava', 'telo', 'nohy']) assert.equal(zona(e, vyskaZony(e, z)), z); assert.ok(ZONY.hlava.moje > ZONY.telo.moje && ZONY.telo.moje > ZONY.nohy.moje); const k = (z) => rana(hero, e, vyskaZony(e, z), hero.pos).k; assert.ok(k('hlava') > k('telo') && k('telo') > k('nohy'));
});
test('mierenie: lúč z kamery nájde postavu, na ktorú ukazuje, a prekážka ho zastaví', () => {
  const { w, hero, foe } = arena(), e = foe('vojak', 0, 12), o = new THREE.Vector3(0, 1.6, -4), y = vyskaZony(e, 'hlava'), d = new THREE.Vector3(0, y - 1.6, 16).normalize(), out = new THREE.Vector3();
  let m = zameraj(w, hero, o, d, { min: 4, pomoc: 0, out }); assert.equal(m, e); assert.equal(zona(e, out.y), 'hlava'); w.map.add({ x: 0, z: 6, hx: 3, hz: 0.5, rot: 0, h: 5 }); m = zameraj(w, hero, o, d, { min: 4, pomoc: 0, out }); assert.equal(m, null);
});
test('skok: vyskočí asi meter a dopadne tam, kde je zem', () => {
  const { w, hero, run } = arena(); assert.ok(skoc(hero, w)); let top = 0; for (let i = 0; i < 90; i++) { run(1 / 60); top = Math.max(top, hero.pos.y); } assert.ok(top > 0.8 && top < 1.5, top); assert.equal(hero.pos.y, 0); assert.ok(!hero.air);
});
test('let: letí sa, iba kým hráč drží tlačidlo, po pustení hrdina klesne až na zem', () => {
  const { w, hero, run } = arena(); hero.wings = true; skoc(hero, w); run(0.2); hero.hore = true; assert.ok(skoc(hero, w)); run(1.5); const y = hero.pos.y, m = hero.mana; assert.ok(y > 5, y); hero.hore = false; run(0.4); const a = hero.pos.y; run(0.4); assert.ok(hero.pos.y < a - 0.8, 'klesá'); assert.ok(hero.mana <= m); assert.ok(hero.mana > m - 1, 'klesanie nestojí silu'); hero.hore = true; const b = hero.pos.y; run(1); assert.ok(hero.pos.y > b + 2, 'opätovné podržanie zdvihne'); hero.hore = false; run(6); assert.equal(hero.pos.y, 0); assert.ok(!hero.air && !hero.fly);
});
test('let: aj drak klesne, keď hráč tlačidlo pustí, a zo zeme znova vzlietne', () => {
  const { w, hero, run } = arena('mussuh'); hero.form = { hover: 2, height: 2 }; hero.formT = 60; hero.formMax = 60; hero.air = hero.fly = true; hero.hore = true; run(1.5); assert.ok(hero.pos.y > 4, hero.pos.y); hero.hore = false; run(5); assert.equal(hero.pos.y, 0); assert.ok(!hero.fly); hero.hore = true; assert.ok(skoc(hero, w)); run(1); assert.ok(hero.pos.y > 2, hero.pos.y);
});
test('skok: hradbu nepreskočí', () => {
  const { w, hero, run } = arena(); w.map.add({ x: 0, z: 5, hx: 20, hz: 0.8, rot: 0, h: 9 }); for (let i = 0; i < 400; i++) { if (!hero.air) skoc(hero, w); hero.pos.z += 0.08; w.map.resolve(hero.pos, 0.45); run(1 / 60); } assert.ok(hero.pos.z < 4.2, hero.pos.z);
});
test('výdrž: každý útok niečo stojí a silnejší viac', () => { for (const id of PLAYABLE) { const c = characters[id], k = (s) => c.abilities[s].cost; assert.ok(k('a1') > 0, c.name); assert.ok(k('a1') <= k('a2') && k('a1') <= k('a3')); } });
test('taktika: naraz útočí iba časť nepriateľov a vlny sa striedajú', () => {
  const { w, hero, foe } = arena(), L = Array.from({ length: 8 }, (_, i) => foe('vojak', Math.sin(i) * 7, Math.cos(i) * 7)); for (const e of L) { e.ai.awake = true; e.ai.target = hero; } rozdel(w); const max = naraz(L[0].mods.skill), a = L.filter((e) => e.ai.utok); assert.equal(a.length, max); w.time += PLAN.vlna + 0.1; rozdel(w); const b = L.filter((e) => e.ai.utok); assert.equal(b.length, max); assert.ok(b.every((e) => !a.includes(e)));
});
test('taktika: kryt leží za prekážkou, mimo dohľadu hrdinu', () => {
  const { w, hero, foe } = arena(), e = foe('lukostrelec', 2, 10); w.map.add({ x: 0, z: 9, hx: 1.2, hz: 1.2, rot: 0, h: 3 }); const q = kryt(e, hero, w); assert.ok(q); assert.ok(w.map.rayBlocked({ x: q.x, y: 0, z: q.z }, hero.pos));
});
test('kroky: jeden krok je jeden dopad nohy a znejú ticho', () => {
  const c = {}; let n = 0; for (let i = 0; i < 600; i++) if (dopad(c, i / 100)) n++; assert.equal(n, 12); assert.ok(KROKY.moje < 0.5 && KROKY.ine < KROKY.moje); for (const v of [1.5, 4, 8]) assert.ok(hlasitost({ noha: 1, scale: 1, def: {} }, v, true, () => 0.5) < 0.5);
});
test('šašo: ani jednu hlášku nezopakuje, kým nepovie väčšinu ostatných', () => {
  const j = JSON.parse(fs.readFileSync(new URL('../src/data/life.json', import.meta.url))).jester; assert.ok(j.jokes.length >= 20 && j.hello.length >= 5 && j.bye.length >= 5);
  const J = new Jester({ life: {}, bus: new EventBus() }), s = []; for (let i = 0; i < 200; i++) s.push(j.jokes.indexOf(J.ina('vtipy', j.jokes))); for (let i = 15; i < 200; i++) assert.equal(new Set(s.slice(i - 15, i)).size, 15);
});
test('zvon: srdce ostáva v plášti a nepretŕča cezeň', () => { for (let a = -1.6; a <= 1.6; a += 0.1) { const u = srdce(a), y = -SRDCE.os - Math.cos(u) * SRDCE.dlzka, x = Math.abs(Math.sin(u)) * SRDCE.dlzka + SRDCE.gula, L = PLAST.dnu, i = L.findIndex((p) => p[1] > y), [b, c] = [L[i - 1], L[i]], r = b[0] + (c[0] - b[0]) * (y - b[1]) / (c[1] - b[1]); assert.ok(x < r, `${a}: ${x} ${r}`); } });
test('krajina: obrázok je v hre a nie je väčší než 700 kB', () => { const n = fs.statSync(new URL('../src/assets/krajina.jpg', import.meta.url)).size; assert.ok(n > 1e5 && n < 7e5); });
