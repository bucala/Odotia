import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE, SLOTS, dialogues, items, quests, tajomstva as T, zones } from '../src/data/index.js';
import { dalsi, skupiny, smery } from '../src/quests/hadanky.js';
import { Bag } from '../src/quests/Bag.js';

const perm = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => perm([...l.slice(0, i), ...l.slice(i + 1)]).map((p) => [x, ...p])));
test('hviezdny kruh: indície z dvoch úloh dávajú jediné poradie a jedna sama nestačí', () => {
  const at = (o, k) => o.indexOf(k), prva = (o) => at(o, 'jelen') + 1 === at(o, 'vlk') && Math.abs(at(o, 'had') - at(o, 'cln')) > 1, druha = (o) => at(o, 'had') > at(o, 'vlk') && at(o, 'koruna') === 4, all = perm([...T.hviezdy.poradie]);
  assert.deepEqual(all.filter((o) => prva(o) && druha(o)), [T.hviezdy.poradie]); assert.ok(all.filter(prva).length > 5); assert.ok(all.filter(druha).length > 5);
  const text = (id) => dialogues[id].map((l) => l.text).join(' '); assert.match(text('n_hviezdar_done'), /Jeleň beží vždy tesne pred vlkom.*had sa nikdy nedotkne člna/); assert.match(text('n_dejiny_done'), /Had ide až za vlkom.*koruna vychádza posledná/);
  assert.equal(T.hviezdy.poradie.reduce((r, id) => dalsi(r, id, T.hviezdy.poradie), []).length, 5); assert.equal(dalsi([], 'koruna', T.hviezdy.poradie), null);
});
test('úlohy k hviezdnemu kruhu na seba nadväzujú a majú čo zbierať', () => {
  const S = (id) => quests.side.find((q) => q.id === id), a = S('n_hviezdar'), b = S('n_dejiny'); assert.equal(b.needs, a.id); assert.notEqual(a.zone, b.zone);
  for (const q of [a, b]) { assert.equal(zones[q.zone].props.filter((p) => p.tag === q.objective.tag).length, q.objective.count); assert.ok(zones[q.zone].npcs.some((n) => n.id === q.giver)); }
});
test('sochy: na začiatku nie je vyriešené a každá hľadí inam', () => {
  const W = T.kaplnka.smery; assert.deepEqual(Object.values(W).sort(), [0, 1, 2, 3]); assert.ok(!smery(Object.fromEntries(Object.keys(W).map((k) => [k, 2])), W)); assert.ok(smery({ ...W }, W)); for (const k of Object.keys(W)) assert.ok(zones.baziny.taj.some((d) => d.id === k));
});
test('nákova: rytmus sa počíta podľa prestávok a počty sú vytesané v meste', () => {
  const C = T.vyhna, casy = []; let t = 0; for (const n of C.udery) { for (let i = 0; i < n; i++) casy.push((t += 0.3)); t += 1.2; } assert.deepEqual(skupiny(casy, C.pauza), C.udery); assert.deepEqual(skupiny([], C.pauza), []); assert.ok(C.ticho > C.pauza);
  const Z = Object.fromEntries(zones.mesto.taj.filter((d) => d.kind === 'znacka').map((d) => [d.id, d])); assert.deepEqual(['rano', 'poludnie', 'vecer'].map((k) => Z[k].n), C.udery); assert.ok(Z.rano.pos[0] > 40 && Z.poludnie.pos[1] > 40 && Z.vecer.pos[0] < -40, 'značky stoja tam, kde slnko'); for (const n of C.udery) assert.ok(C.slova[n]);
});
test('tajné miesta: vchod sa otvorí až po vyriešení, vedie aj späť a každý hrdina dostane legendárny dar', () => {
  for (const [id, K] of Object.entries(T.komory)) {
    const vchod = zones[T[id].zone].portals.find((p) => p.to === id); assert.equal(vchod.flag, T[id].flag); assert.equal(zones[id].portals[0].to, T[id].zone); assert.ok(zones[id].groups[K.skupina].length >= 3);
    for (const h of PLAYABLE) { const it = items.list[K.odmena[h]]; assert.equal(it.hero, h); assert.equal(items.tiers[it.tier], 'Legendárna'); for (let seed = 1; seed < 40; seed++) assert.ok(!new Bag(items, zones, h, { seed }).chests.some((c) => c.item === K.odmena[h]), 'dar nesmie byť v truhlici'); }
  }
  assert.deepEqual(new Set(Object.values(T.komory).map((K) => items.list[K.odmena.belle].slot)), new Set(Object.keys(items.slots)));
});
test('naučené kúzlo nahradí super útok a nezhorí, stará uložená hra má pôvodné', () => {
  for (const h of PLAYABLE) {
    const old = new Bag(items, zones, h, { seed: 3, coins: 1, picks: 1, items: [], on: {}, done: {} }); assert.equal(old.get(old.on.spell).tier, 0); assert.ok(!old.abilities.super); const k = T.komory.vyhna.odmena[h]; old.add(k); old.add(T.komory.hviezdy.odmena[h]); assert.ok(old.equip(k)); assert.ok(old.equip(T.komory.hviezdy.odmena[h])); assert.equal(old.abilities.super.id, 'kladivo_krala'); assert.ok(Object.keys(old.abilities).every((s) => SLOTS.includes(s)));
    const lost = old.burn(); assert.equal(old.on.spell, k); assert.ok(old.items.includes(k)); assert.deepEqual(lost.items, [T.komory.hviezdy.odmena[h]]); assert.equal(old.get(old.on.weapon).tier, 0); assert.equal(new Bag(items, zones, h, old.save()).on.spell, k);
  }
});
