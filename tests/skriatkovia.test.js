import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PLAYABLE, characters, dialogues, life, quests, upgrades, zmeny, zones } from '../src/data/index.js';
import { STEPS, transfer } from '../src/core/prenos.js';
import { EventBus } from '../src/core/EventBus.js';
import { QuestSystem } from '../src/quests/Quests.js';
import { Mraz } from '../src/quests/Mraz.js';

const RODINA = ['fusal', 'quv', 'nolkin', 'tukta', 'ho'];
/** Kto z rodiny v oblasti stojí: rovnaké pravidlá ako Game.addNpcs. */
const stoja = (z, side, flags) => zones[z].npcs.filter((n) => RODINA.includes(n.id) && !(n.out && !(side[n.out]?.state === 'done' || side[n.out]?.state === 'return' || side[n.out]?.out?.includes(n.id))) && !(n.gone && flags[n.gone]) && !(n.when && !flags[n.when])).map((n) => n.id);

test('rodina škriatkov nie je nikdy naraz na hrade aj v lese a roh kúpi na oboch miestach', () => {
  for (const state of [undefined, 'active', 'return', 'done']) for (const doma of [false, true]) { const side = state ? { s_fusal: { state, out: ['quv'] } } : {}, A = stoja('hrad', side, { fusal_doma: doma }), B = stoja('les', side, { fusal_doma: doma }); assert.deepEqual(A.filter((x) => B.includes(x)), []); assert.equal(B.length, doma ? 5 : 0); if (state === 'done') assert.equal(A.length + B.length, 5); }
  // predaj rohu nesmie závisieť od toho, kde rodina býva; naozaj predaný je v tests/prehliadac/rad.mjs
  for (const id of RODINA) assert.ok(life.jednorozec.kupa[id] && life.jednorozec.dakujem[id], id); const cond = readFileSync(new URL('../src/quests/Unicorn.js', import.meta.url), 'utf8').match(/offer\(n\) \{\s*(.*)return false/)[1]; assert.ok(!/hrad|'les'/.test(cond)); assert.match(cond, /this\.fusal !== 'done'/);
});

test('rozohraná hra so zachránenou rodinou ju po aktualizácii nájde doma', () => {
  const D = { characters, zones, quests, upgrades, zmeny }, i = quests.main.findIndex((q) => q.id === 'm16'), s = (state) => transfer({ v: 3, hero: 'belle', zone: 'hrad', quest: 'm16', step: i, side: { s_fusal: { state } }, flags: { vargo_zije: true }, prog: {} }, D).save; assert.deepEqual(s('done').flags, { vargo_zije: true, fusal_doma: true }); assert.ok(!s('active').flags.fusal_doma); const bez = { side: { s_fusal: { state: 'done' } } }; STEPS[4](bez, { quests }); assert.equal(bez.flags.fusal_doma, true);
});

/** Mrazivý kraj bez grafiky: skutočné úlohy, cencúle aj hnev Yetoslava. */
const kraj = (hero) => {
  const bus = new EventBus(), flags = {}, g = { hero: { id: hero, pos: { x: 0, y: 0, z: 0 } }, bus, flags, life: {}, usedProps: {}, zone: { id: 'mraz' }, fighting: false, data: { zones, life, quests }, npcs: [{ id: 'snezka' }, { id: 'ubrantal' }], props: [], scene: { add() {}, remove() {} }, zoneMap: { heightAt: () => 0 }, audio: { play() {} }, fx: { burst() {}, dust() {} }, hud: { quest() {}, toast() {} }, save() {}, yeti: { angry: false }, raise(f) { flags[f] = true; bus.emit('flag:set', { flag: f }); } };
  g.quests = new QuestSystem({ data: quests, zones, bus, run() {} }); g.quests.hero = hero; g.quests.zone = 'mraz'; g.quests.step = quests.main.findIndex((q) => q.id === 'm12'); g.quests.side.s_ladove = { state: 'done' }; const m = new Mraz(g); m.bind(bus); m.enter('mraz'); return { g, m, q: (id) => quests.side.find((x) => x.id === id), vezmi: (i) => { g.usedProps[`mraz:${i}`] = true; bus.emit('prop:used', { prop: { tag: 'cencule', x: 0, z: 0 } }); } };
};
test('obe úlohy v Mrazivom kraji dokončí každý hrdina a nahnevaný Yetoslav uspávanku nepokazí', () => {
  const C = zones.mraz.props.map((p, i) => (p.tag === 'cencule' ? i : -1)).filter((i) => i >= 0); assert.equal(C.length, 3);
  for (const hero of PLAYABLE) {
    const { g, m, q, vezmi } = kraj(hero), Q = g.quests, U = q('n_uspavanka'), P = q('n_palica'); assert.equal(Q.sideFor('snezka')?.id, U.id, hero); Q.startSide(U); vezmi(C[0]); vezmi(C[1]); assert.equal(Q.side[U.id].n, 2);
    g.yeti.angry = true; vezmi(C[2]); [g.hero.pos.x, g.hero.pos.z] = life.mraz.zaves; const ponuka = () => { let t = null; m.near((_, x) => { t = x; }); return t; }; assert.equal(ponuka(), null, 'nahnevanému sa nevešia'); assert.equal(Q.side[U.id].state, 'active'); assert.equal(Q.side[U.id].n, 3);
    g.yeti.angry = false; m.clear(); m.enter('mraz'); const t = ponuka(); assert.equal(t.label, 'Zavesiť cencúle'); t.go(); assert.equal(Q.side[U.id].state, 'return'); Q.finishSide(U); assert.ok(g.flags.cencule_visia); assert.equal(m.visia, true); assert.ok(dialogues[U.doneDialogue]);
    assert.equal(Q.sideFor('ubrantal')?.id, P.id); Q.startSide(P); for (let i = 0; i < 3; i++) Q.each('interact', (o) => o.tag === 'zavej'); assert.equal(Q.side[P.id].state, 'return'); Q.finishSide(P); assert.equal(P.reward.flag, 'ubrantal_volny');
  }
});
