import test from 'node:test';
import assert from 'node:assert/strict';
import { characters, enemies } from '../src/data/index.js';
import { EventBus } from '../src/core/EventBus.js';
import { Combat } from '../src/combat/Combat.js';
import { Character } from '../src/combat/Character.js';
import { CollisionMap } from '../src/world/CollisionMap.js';

const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : noop), apply: () => noop, set: () => true });
// opakovateľná náhoda: súboj dopadne pri každom spustení rovnako, SEMENO=číslo skúsi iný priebeh
let semeno = +(process.env.SEMENO ?? 1);
const nahoda = () => { let a = semeno++ * 7919; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const boj = (kto = 'gadin', def = enemies.bistusk) => {
  const bus = new EventBus(), w = new Combat({ bus, fx: noop, map: new CollisionMap({ bounds: { r: 24 } }), random: nahoda() }), log = [], hero = new Character(kto, characters[kto], { team: 'hero', control: 'player' }); w.chars.push(hero); w.hero = hero; hero.takeDamage = () => {};
  const b = new Character('bistusk', def, { team: 'enemy' }); b.pos.set(0, 0, 9); w.add(b); for (const n of ['form:start', 'form:end', 'enemy:killed']) bus.on(n, ({ char }) => { if (char === b) log.push(n); }); bus.on('bark', (l) => log.push(l.text));
  return { w, b, hero, log, run: (s, f) => { for (let i = 0; i < s * 60; i++) { f?.(); w.tick(1 / 60); } } };
};
const P = enemies.bistusk.premena, count = (log, x) => log.filter((l) => l === x).length;

test('Bistusk sa pri polovici zdravia raz premení na leva a pri pätine sa vráti', () => {
  const { b, log, run } = boj(); run(1); b.hp = b.maxHp * 0.51; run(0.5); assert.equal(b.form, null); b.hp = b.maxHp * 0.49; run(0.1); assert.equal(b.form?.model, 'cerveny_lev'); assert.ok(b.hp <= b.maxHp * 0.49, 'premena nelieči'); run(40); assert.ok(b.form, 'podoba nevyprší');
  b.hp = b.maxHp * 0.3; run(2.5); /* výkrik príde, až keď dokončí rozrobený útok */ assert.ok(b.form); assert.ok(log.includes(enemies.bistusk.phases[1].bark), 'fáza pri 33 % beží aj ako lev'); b.hp = b.maxHp * 0.19; run(0.1); assert.equal(b.form, null); run(20); assert.equal(count(log, 'form:start'), 1); assert.equal(b.radius, b.def.stats.radius);
  for (const l of [...P.repliky, ...P.spat]) assert.equal(count(log, l.text), 1, l.text);
});
test('smrteľný úder v podobe leva najprv vráti ľudskú postavu', () => {
  const { w, b, log, run } = boj(); run(1); b.hp = b.maxHp * 0.45; run(1); assert.ok(b.form); b.takeDamage(1e6, {}, w); assert.equal(b.form, null); assert.ok(b.dead); assert.ok(log.indexOf('form:end') < log.indexOf('enemy:killed')); assert.equal(count(log, P.spat[0].text), 0);
  const c = boj(); c.run(1); c.b.takeDamage(1e6, {}, c.w); assert.equal(count(c.log, 'form:start'), 0);
});
test('v Aréne pamäti sa premieňa rovnako, ale mlčky', () => {
  const { b, log, run } = boj(); b.group = 'arena'; run(1); b.hp = b.maxHp * 0.49; run(1); assert.ok(b.form); b.hp = b.maxHp * 0.1; run(1); assert.equal(b.form, null); for (const l of [...P.repliky, ...P.spat]) assert.equal(count(log, l.text), 0);
});
test('lev použije všetky štyri útoky a skok dopadne na označené miesto', () => {
  const { w, b, hero, run } = boj(), uz = new Set(), use = b.use.bind(b); b.use = (s, ...r) => { const ok = use(s, ...r); if (ok && b.form) uz.add(s); return ok; }; run(1); b.hp = b.maxHp * 0.49; for (const [z, s] of [[-12, 6], [0, 9], [14, 6], [0, 9], [-14, 6], [0, 9]]) { hero.pos.set(0, 0, z); run(s); } /* hrdina strieda útek na diaľku a boj zblízka */ assert.deepEqual([...uz].sort(), ['a1', 'a2', 'a3', 'bonus']);
  b.anim = null; b.lockT = b.stunT = 0; b.queue = []; b.dash = null; b.cooldowns = {}; b.pos.set(0, 0, -8); hero.pos.set(0, 0, 6); b.use('a2', { yaw: 0, target: hero }, w); assert.ok(b.skokNa.distanceTo(hero.pos) < 0.2);
});
test('premena predĺži súboj najviac o štvrtinu', () => {
  const cas = (def, kto) => { let sum = 0; for (let k = 0; k < 6; k++) { const { w, b, hero, run } = boj(kto, def); let t = 0; hero.pos.set(k * 0.7, 0, 0); while (!b.dead && t < 400) { run(1 / 60, () => { const dx = b.pos.x - hero.pos.x, dz = b.pos.z - hero.pos.z, d = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), dosah = kto === 'gadin' ? 2.2 : 11; if (!hero.busy) { const v = d > dosah + b.radius ? hero.def.stats.speed : 0; hero.move.set(Math.sin(yaw) * v, 0, Math.cos(yaw) * v); hero.yaw = yaw; for (const s of ['a2', 'a3', 'a1']) if ((!v || s === 'a3') && hero.canUse(s) && hero.use(s, { yaw, target: b }, w)) break; } }); t += 1 / 60; } assert.ok(b.dead, 'súboj sa dá dohrať'); sum += t; } return sum / 6; };
  const { premena, ...stary } = enemies.bistusk; for (const kto of ['gadin', 'belle']) { const a = cas(stary, kto), b = cas(enemies.bistusk, kto); if (process.env.CAS) console.log(kto, a.toFixed(1), b.toFixed(1)); assert.ok(b < a * 1.25, `${kto}: ${a.toFixed(1)} s → ${b.toFixed(1)} s`); }
});
