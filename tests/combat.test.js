import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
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

test('super Mussuha je dočasná premena na draka', () => {
  const { w, hero, run } = arena('mussuh'); hero.use('super', { yaw: 0 }, w); run(1.5); assert.equal(hero.form?.model, 'dragon'); run(hero.def.abilities.super.duration + 1); assert.equal(hero.form, null);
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
