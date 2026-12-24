import test from 'node:test';
import assert from 'node:assert/strict';
import { zones, quests, endings, dialogues } from '../src/data/index.js';
import { EventBus } from '../src/core/EventBus.js';
import { QuestSystem, resolveEnding } from '../src/quests/Quests.js';
import { DialogueSystem } from '../src/quests/Dialogue.js';

test('hlavná línia sa dá dohrať iba udalosťami zo sveta', () => {
  const bus = new EventBus(), q = new QuestSystem({ data: quests, zones, bus, run: (_, done) => done?.() }); let guard = 0;
  while (q.current && guard++ < 500) {
    const { zone, objective: o } = q.current; if (q.zone !== zone) q.enterZone(zone); const step = q.step;
    for (let i = 0; q.step === step && i < 40; i++) {
      if (o.type === 'kill') bus.emit('enemy:killed', { char: { group: o.groups[0] } });
      else if (o.type === 'reach') bus.emit('area:enter', { area: o.area });
      else if (o.type === 'talk') bus.emit('npc:talked', { npc: o.npc });
      else bus.emit('prop:used', { prop: { tag: o.tag } });
    }
    assert.ok(q.step > step, `úloha ${quests.main[step].id} sa zasekla`);
  }
  assert.equal(q.step, quests.main.length);
});

test('dva konce podľa rozhodnutia a výsledku súboja', () => {
  assert.equal(resolveEnding({ won: true }, endings).id, 'GOOD_ENDING');
  assert.equal(resolveEnding({ won: false }, endings).id, 'BAD_ENDING');
  assert.equal(resolveEnding({ won: true, knelt: true }, endings).id, 'BAD_ENDING');
});

test('každý dialóg sa dá prejsť do konca každou voľbou', () => {
  for (const id of Object.keys(dialogues).filter((k) => k !== 'idle')) for (const pick of [0, 1]) {
    const d = new DialogueSystem({ data: dialogues, bus: new EventBus(), format: (s) => s, run() {} }); let ended = false; d.play(id, () => { ended = true; });
    for (let i = 0; i < 60 && d.active; i++) { const n = d.current.choices?.length; if (n) d.choose(Math.min(pick, n - 1)); else d.advance(); }
    assert.ok(ended, id);
  }
});

test('podmienená replika zaznie iba s príznakom', () => {
  const lines = (f) => { const d = new DialogueSystem({ data: dialogues, bus: new EventBus(), flag: (x) => x === f }); d.play('prisaha'); return d.lines.length; };
  assert.equal(lines('vargo_zije'), lines('nic') + 1);
});
