import test from 'node:test';
import assert from 'node:assert/strict';
import { characters, difficulty, enemies } from '../src/data/index.js';
import nast from '../src/data/obtiaznost.json' with { type: 'json' };
import { EventBus } from '../src/core/EventBus.js';
import { novaPlus, poPribehu } from '../src/core/epilog.js';
import { Combat } from '../src/combat/Combat.js';
import { Character } from '../src/combat/Character.js';
import { scaling } from '../src/combat/difficulty.js';
import { UROVNE, prepni, uroven, zmierni } from '../src/combat/obtiaznost.js';
import { CollisionMap } from '../src/world/CollisionMap.js';

const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : noop), apply: () => noop, set: () => true });
const arena = (id) => {
  const bus = new EventBus(), w = new Combat({ bus, fx: noop, map: new CollisionMap({ bounds: { r: 60 } }), random: () => 0.5 }), hero = new Character(id, characters[id], { team: 'hero', control: 'player' }); w.chars.push(hero); w.hero = hero;
  const foe = (type, z) => { const e = new Character(type, enemies[type], { team: 'enemy' }); e.pos.set(0, 0, z); e.control = 'nikto'; return w.add(e); }, run = (s) => { for (let i = 0; i < s * 60; i++) w.tick(1 / 60); };
  return { bus, w, hero, foe, run };
};
const OKNO = UROVNE.hrdina.okno;

for (const id of ['gadin', 'mussuh', 'belle']) test(`${id}: obrana v pravej chvíli zastaví ranu, omráči súpera a otvorí protiútok`, () => {
  const { bus, w, hero, foe, run } = arena(id), e = foe('straz', 2); let n = 0; bus.on('odraz', () => n++); hero.use('defense', { yaw: 0 }, w); run(OKNO / 2);
  assert.equal(w.hit(e, hero, 30), 0); assert.equal(hero.hp, hero.maxHp); assert.ok(e.stunT > 1); assert.equal(e.stat('krehky'), nast.odraz.otvoreny.krehky); assert.equal(w.hit(e, hero, 30), 0, 'druhá rana v tom istom okne'); assert.equal(n, 1, 'odplata je iba raz');
  assert.ok(id === 'belle' ? e.hp === e.maxHp : e.hp < e.maxHp, 'Gadin a Mussuh ranu vrátia'); assert.ok(hero.cooldownOf('defense') < hero.abilities.defense.cooldown / 2);
});

test('neskorá obrana ani obrana bez súpera nič neodrazí', () => {
  const { w, hero, foe, run } = arena('gadin'), e = foe('straz', 2); hero.use('defense', { yaw: 0 }, w); run(OKNO + 0.1); assert.ok(w.hit(e, hero, 60) > 0); assert.equal(e.stunT, 0); assert.equal(w.odraz.caka(hero), false);
});

test('bossa obrana iba na chvíľu zastaví a neporaziteľného neporazí', () => {
  const { w, hero, foe, run } = arena('gadin'), b = foe('ballrok', 3); hero.use('defense', { yaw: 0 }, w); run(0.05); w.hit(b, hero, 40); assert.ok(b.stunT > 0 && b.stunT <= nast.odraz.boss); b.hp = 5; hero.odrazene = false; hero.odrazT = w.time + 1; w.hit(b, hero, 500); assert.ok(b.active && b.hp >= 1);
});

test('Mussuh pošle strelu späť na toho, kto ju vystrelil', () => {
  const { w, hero, foe, run } = arena('mussuh'), e = foe('lukostrelec', 12); e.yaw = Math.PI; hero.use('defense', { yaw: 0 }, w); const p = e.pos.clone(); p.set(0, 1.2, 4.2); w.addProjectile(e, { look: 'arrow', damage: 20, range: 30, speed: 22, color: '#fff' }, p, p.clone().set(0, 0, -1)); run(2);
  assert.equal(hero.hp, hero.maxHp); assert.ok(e.hp < e.maxHp, 'strela sa vrátila');
});

test('Belle má po odraze jeden istý kritický zásah', () => {
  const { w, hero, foe } = arena('belle'), e = foe('kolos' in enemies ? 'kolos' : 'straz', 2); const a = w.hit(hero, e, 20); hero.use('defense', { yaw: 0 }, w); w.hit(e, hero, 10); e.buffs = []; const b = w.hit(hero, e, 20), c = w.hit(hero, e, 20); assert.ok(b > a * 1.5, `${a} → ${b}`); assert.ok(Math.abs(c - a) < 0.5, `iba raz: ${a}, ${b}, ${c}`);
});

test('obtiažnosť Hrdina je presne doterajšia hra a stará uložená hra v nej pokračuje', () => {
  for (const life of [undefined, {}, { obtiaznost: 'xyz' }, { obtiaznost: 'toString' }]) assert.equal(uroven(life), 'hrdina');
  for (const boss of [true, false]) for (const s of [0, 20, 40]) { const m = scaling(difficulty, s, 50, boss); assert.deepEqual(zmierni({ ...m }, 'hrdina'), m); const l = zmierni({ ...m }, 'pribeh'), t = zmierni({ ...m }, 'legenda'); assert.ok(l.hp < m.hp && l.damage < m.damage && l.cooldown > m.cooldown); assert.ok(t.hp > m.hp && t.damage > m.damage && t.cooldown < m.cooldown && t.skill <= 1); }
});

test('zmena obtiažnosti uprostred boja nechá súperom podiel zdravia a dá sa vrátiť', () => {
  const { w, foe } = arena('gadin'), e = foe('straz', 5), g = { life: {}, combat: w }; e.hp = e.maxHp / 2; const [H, D] = [e.maxHp, e.mods.damage]; prepni(g, 'legenda'); assert.ok(Math.abs(e.hp / e.maxHp - 0.5) < 1e-9 && e.maxHp > H && e.mods.damage > D); assert.equal(w.odraz.okno, UROVNE.legenda.okno); prepni(g, 'hrdina'); assert.ok(Math.abs(e.maxHp - H) < 1e-6 && Math.abs(e.mods.damage - D) < 1e-9);
});

test('obtiažnosť prežije Novú hru+ aj hru po príbehu', () => {
  const s = { v: 6, hero: 'belle', step: 3, life: { obtiaznost: 'pribeh' }, flags: {}, prog: {}, bag: {} }; assert.equal(novaPlus(s).life.obtiaznost, 'pribeh'); assert.equal(poPribehu(s, [{ id: 'm1' }], 'GOOD_ENDING').life.obtiaznost, 'pribeh');
});
