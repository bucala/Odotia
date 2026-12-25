import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { allLines } from '../src/data/lines.js';
import { SFX } from '../src/core/sounds.js';
import { DialogueSystem } from '../src/quests/Dialogue.js';
import { EventBus } from '../src/core/EventBus.js';

const root = new URL('../src/', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
const lines = allLines(), index = JSON.parse(read('assets/voice/hlasy.json'));

test('každá replika má slovenskú nahrávku a v balíku nie je nič navyše', () => {
  const size = statSync(new URL('assets/voice/hlasy.bin', root)).size;
  assert.deepEqual([...lines].filter(([k]) => !index[k]).map(([, l]) => `${l.who}: ${l.text}`), []);
  assert.deepEqual(Object.keys(index).filter((k) => !lines.has(k)), []);
  for (const [k, [at, len, ms]] of Object.entries(index)) { assert.ok(at % 3 === 0 && len % 3 === 0 && at + len <= size, k); const cps = lines.get(k).text.length / (ms / 1000); assert.ok(cps > 4 && cps < 26, `${lines.get(k).text}: ${cps.toFixed(1)} znakov za sekundu`); }
});

test('repliky neradia klávesy, hra beží aj na dotyk', () => {
  for (const { text } of lines.values()) assert.doesNotMatch(text, /WASD|[Kk]láves|tlačidl|[Ss]tlač |\bna [A-Z]\b/, text);
});

test('každý zvuk, ktorý hra volá, existuje', () => {
  const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js')), used = new Set();
  for (const f of files) for (const m of read(f).matchAll(/(?:sound|audio\.play|\ba\.play)\(([^;]*?)\)/g)) for (const q of m[1].matchAll(/'([a-z_]+)'/g)) used.add(q[1]);
  for (const m of read('Game.js').match(/const CAST = \{([^}]+)\}/)[1].matchAll(/: '(\w+)'/g)) used.add(m[1]);
  const known = new Set(Object.keys(SFX)), other = new Set(['arrow', 'bolt', 'bomb', 'vespera', 'hrungar', 'gate', 'super']);
  assert.ok(used.size > 40); assert.deepEqual([...used].filter((n) => !known.has(n) && !other.has(n)), []);
});

test('krátka replika mešťana je skutočný rozhovor, ktorý sa dá zavrieť', () => {
  const bus = new EventBus(), d = new DialogueSystem({ data: {}, bus }), seen = []; let end = 0; bus.on('dialogue:line', (l) => seen.push(l.text));
  d.play('idle_x', () => { end++; }, [{ who: 'mestan1', text: 'Vitaj.' }]); assert.ok(d.active); d.advance(); assert.ok(!d.active); assert.deepEqual([seen, end], [['Vitaj.'], 1]);
});
