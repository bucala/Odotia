import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE, SLOTS, characters, enemies, zones, quests, dialogues, triggers } from '../src/data/index.js';
import { ABILITY_TYPES } from '../src/combat/abilities.js';
import { ICONS } from '../src/ui/icons.js';

const ACTIONS = new Set(['bark', 'dialogue', 'spawn', 'hope', 'xp', 'flag', 'perk', 'heal', 'ending']);
const near = (a, b) => Math.abs(a - b) < 1e-6;

test('hrateľné postavy majú 3 útoky, bonus, obranu a super podľa špecifikácie', () => {
  const spec = {
    gadin: ['bodnutie', 'drvivy_sek', 'hodenie_meca', 'superrychlost', 'stit', 'rozziarenie_meca_a_stitu'],
    mussuh: ['ohniva_gula', 'tornado', 'bleskove_paste', 'neviditelnost', 'carovne_steny', 'premena_na_draka'],
    belle: ['strela', 'dashkick', 'vybusna_strela', 'neznicitelna_korunka', 'korunka', 'dazd_sipov'],
  };
  for (const id of PLAYABLE) assert.deepEqual(SLOTS.map((s) => characters[id].abilities[s].id), spec[id]);
  assert.equal(characters.pirri.immortal, true);
});

test('každá schopnosť má známy typ a ikonu', () => {
  for (const [id, c] of [...Object.entries(characters), ...Object.entries(enemies)]) for (const [slot, a] of Object.entries(c.abilities)) {
    assert.ok(ABILITY_TYPES[a.type], `${id}.${slot}: typ ${a.type}`);
    if (PLAYABLE.includes(id)) assert.ok(ICONS[a.icon], `${id}.${slot}: ikona ${a.icon}`);
  }
});

test('rozdelenie sveta 70 / 20 / 10 a členenie lesa 43 / 33 / 24', () => {
  const sum = (g) => Object.values(zones).filter((z) => z.group === g).reduce((n, z) => n + z.share, 0);
  assert.ok(near(sum('kralovstvo'), 0.7) && near(sum('les'), 0.2) && near(sum('podsvetie'), 0.1));
  assert.equal(zones.mesto.share, zones.hrad.share);
  for (const s of zones.les.sectors) assert.ok(near((s.to - s.from) / 360, s.share), s.id);
  for (const [id, z] of Object.entries(zones)) assert.ok(near(quests.main.filter((q) => q.zone === id).length / quests.main.length, z.share), `úlohy v zóne ${id}`);
});

test('úlohy, dialógy a spúšťače odkazujú na existujúce veci', () => {
  const run = (list, zone, where) => { for (const a of list ?? []) { assert.ok(ACTIONS.has(a.do), `${where}: ${a.do}`); if (a.do === 'dialogue') assert.ok(dialogues[a.id], `${where}: dialóg ${a.id}`); if (a.do === 'spawn') assert.ok((zone ? [zones[zone]] : Object.values(zones)).some((z) => z.groups[a.group]), `${where}: skupina ${a.group}`); } };
  for (const q of [...quests.main, ...quests.side]) {
    const z = zones[q.zone], o = q.objective; run(q.onStart, q.zone, q.id); run(q.onComplete, null, q.id);
    if (o.type === 'reach') assert.ok(z.areas[o.area] || z.sectors?.some((s) => s.id === o.area), q.id);
    if (o.type === 'kill') for (const g of o.groups) assert.ok(z.groups[g]?.length, `${q.id}: ${g}`);
    if (o.type === 'talk') assert.ok(z.npcs.some((n) => n.id === o.npc) && dialogues[o.dialogue], q.id);
    if (o.tag) assert.ok(z.props.filter((p) => p.tag === o.tag).length >= (o.count ?? 1), `${q.id}: ${o.tag}`);
    if (q.giver) assert.ok(z.npcs.some((n) => n.id === q.giver) && dialogues[q.dialogue] && dialogues[q.doneDialogue], q.id);
  }
  for (const t of triggers) run(t.do, null, t.id);
  for (const z of Object.values(zones)) for (const g of [...Object.values(z.groups), z.ambient]) for (const [type] of g) assert.ok(enemies[type], type);
});
