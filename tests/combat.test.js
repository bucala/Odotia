import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import ITEMS from '../src/data/items.json' with { type: 'json' };
import { PLAYABLE, SLOTS, characters, enemies } from '../src/data/index.js';
import { EventBus } from '../src/core/EventBus.js';
import { Combat } from '../src/combat/Combat.js';
import { Character } from '../src/combat/Character.js';
import { CollisionMap } from '../src/world/CollisionMap.js';

// Boj beží bez grafiky: efekty nahradí objekt, ktorý zvládne každé volanie.
const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : noop), apply: () => noop, set: () => true });
const arena = (id) => {
  const bus = new EventBus(), w = new Combat({ bus, fx: noop, map: new CollisionMap({ bounds: { r: 60 } }) });
  const hero = new Character(id, characters[id], { team: 'hero', control: 'player' }); w.chars.push(hero); w.hero = hero;
  const foe = (type, z, x = 0) => { const e = new Character(type, enemies[type], { team: 'enemy' }); e.pos.set(x, 0, z); return w.add(e); };
  const run = (s) => { for (let i = 0; i < s * 60; i++) w.tick(1 / 60); };
  return { bus, w, hero, foe, run };
};

for (const id of PLAYABLE) test(`${id}: všetkých 6 schopností sa dá použiť a útoky zraňujú`, () => {
  for (const slot of SLOTS) {
    const { w, hero, foe, run } = arena(id), e = foe('straz', id === 'gadin' || slot === 'a3' && id === 'mussuh' ? 2 : 4), hp = e.hp; hero.mana = hero.maxMana;
    assert.ok(hero.canUse(slot), slot); assert.ok(hero.use(slot, { yaw: 0, target: e }, w), slot); assert.ok(!hero.canUse(slot), `${slot} má cooldown`);
    const def = hero.def.abilities[slot]; run(slot === 'super' ? 1 : 2.6);
    if (slot[0] === 'a') assert.ok(e.hp < hp, `${def.id} nezranil`);
  }
});

test('super Mussuha: najprv Hnev lesa, naučená premena na draka je dočasná', () => {
  const les = arena('mussuh'), e = les.foe('straz', 5), hp = e.hp; les.hero.use('super', { yaw: 0 }, les.w); les.run(3); assert.equal(les.hero.form, null); assert.ok(e.hp < hp, 'kvety zasiahli');
  const { w, hero, run } = arena('mussuh'); hero.abilities = { ...hero.def.abilities, ...ITEMS.list.m_k_drak.abilities }; hero.use('super', { yaw: 0 }, w); run(1.5); assert.equal(hero.form?.model, 'dragon'); run(hero.abilities.super.duration + 1); assert.equal(hero.form, null);
});

test('Gadinov štít tlmí zásahy a Bellina korunka ich ruší', () => {
  const hit = (id, slot) => { const { w, hero, foe, run } = arena(id), e = foe('straz', 3); if (slot) { hero.use(slot, { yaw: 0 }, w); run(0.3); } const hp = hero.hp; hero.takeDamage(30, { source: e, from: e.pos }, w); return hp - hero.hp; };
  assert.ok(hit('gadin', 'defense') < hit('gadin') * 0.5); assert.equal(hit('belle', 'bonus'), 0);
});

test('neviditeľný Mussuh stratí pozornosť nepriateľov', () => {
  const { w, hero, foe, run } = arena('mussuh'), e = foe('vojak', 8); run(0.8); hero.use('bonus', { yaw: 0 }, w); run(1.6); assert.ok(hero.invisible); assert.notEqual(e.ai.target, hero);
});

test('Pirri nemôže zomrieť', () => { const p = new Character('pirri', characters.pirri, { team: 'hero' }); p.takeDamage(1e6, {}, arena('gadin').w); assert.ok(p.active); });

test('nepriateľ po smrti vyšle udalosť pre úlohy', () => {
  const { bus, w, foe } = arena('gadin'), e = foe('vojak', 2); e.group = 'x'; let g; bus.on('enemy:killed', ({ char }) => { g = char.group; }); e.takeDamage(1e6, {}, w); assert.equal(g, 'x');
});

test('Bellina korunka štít nielen zapne, ale Belle aj vylieči', () => {
  const { w, hero, run } = arena('belle'); hero.hp = hero.maxHp * 0.4; const hp = hero.hp; hero.use('defense', { yaw: 0 }, w); run(0.6); assert.ok(hero.shield > 0); assert.ok(hero.hp >= hp + hero.maxHp * hero.def.abilities.defense.heal * 0.95);
});

const cast = (type, slot, dist) => { const a = arena('gadin'), e = a.foe(type, dist); a.hero.maxHp = a.hero.hp = 1e5; e.cooldowns = {}; e.ai.wait = 1e9; e.yaw = Math.PI; assert.ok(e.use(slot, { yaw: Math.PI, target: a.hero }, a.w)); return { ...a, e }; };

test('Vespera sa na čas premení na temného vlka a ten hryzie', () => {
  const { e, hero, run } = cast('vespera', 'super', 3); run(1.2); assert.equal(e.form?.model, 'temny_vlk'); assert.equal(e.hover, 0); const hp = hero.hp; e.ai.wait = 0; run(5); assert.ok(hero.hp < hp); run(8); assert.equal(e.form, null);
});

test('temné ruky a portály Bistuska zraňujú, uhnúť sa im dá', () => {
  for (const slot of ['super', 'bonus']) { const { hero, run } = cast('bistusk', slot, 8), hp = hero.hp; run(5); assert.ok(hero.hp < hp, slot); }
  const { hero, run } = cast('bistusk', 'super', 8), hp = hero.hp; run(0.8); hero.pos.set(-30, 0, -30); run(3); assert.equal(hero.hp, hp);
});

test('zemetrasenie zasiahne raz za vlnu a úskok ho prekoná', () => {
  const a = cast('smilenus1', 'bonus', 6), hp = a.hero.hp; a.run(3); assert.ok(a.hero.hp < hp);
  const b = cast('smilenus1', 'bonus', 6), h2 = b.hero.hp; for (let i = 0; i < 180; i++) { b.hero.dodgeT = 0.4; b.w.tick(1 / 60); } assert.equal(b.hero.hp, h2);
});

test('padlí vojaci majú strop a s kráľom sa rozpadnú', () => {
  const a = arena('gadin'); a.bus.on('enemy:summon', (ev) => { ev.char = a.foe(ev.type, ev.pos.z, ev.pos.x); }); const e = a.foe('smilenus2', 9), max = e.def.abilities.super.max; a.hero.maxHp = a.hero.hp = 1e6;
  for (let i = 0; i < 4; i++) { e.cooldowns = {}; e.lockT = 0; e.stunT = 0; e.anim = null; e.queue = []; e.use('super', { yaw: 0, target: a.hero }, a.w); a.run(2.2); e.ai.wait = 0.5; } assert.ok(a.w.risen(e) > 0 && a.w.risen(e) <= max); e.takeDamage(1e9, {}, a.w); a.run(0.5); assert.equal(a.w.risen(e), 0);
});
