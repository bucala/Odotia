import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { allLines } from '../src/data/lines.js';
import { SAMPLES, SFX } from '../src/core/sounds.js';
import { DialogueSystem } from '../src/quests/Dialogue.js';
import { EventBus } from '../src/core/EventBus.js';

const root = new URL('../src/', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
const lines = allLines(), index = JSON.parse(read('assets/voice/hlasy.json'));

test('každá replika má slovenskú nahrávku a v balíku nie je nič navyše', () => {
  const dir = new URL('assets/voice/hlasy/', root), size = readdirSync(dir).sort().map((f) => statSync(new URL(f, dir)).size);
  assert.ok(size.length > 40 && Math.max(...size) <= 260_000);
  assert.deepEqual([...lines].filter(([k]) => !index[k]).map(([, l]) => `${l.who}: ${l.text}`), []);
  assert.deepEqual(Object.keys(index).filter((k) => !lines.has(k)), []);
  for (const [k, [f, at, len, ms]] of Object.entries(index)) { // ozvena na konci nahrávky trvá 0,45 s a do reči sa nepočíta
    assert.ok(at + len <= size[f], k); const n = lines.get(k).text.length, cps = n / (ms / 1000); assert.ok(n / (ms / 1000 - 0.45) > 4 && cps < 26, `${lines.get(k).text}: ${cps.toFixed(1)} znakov za sekundu`); }
});

test('repliky neradia klávesy, hra beží aj na dotyk', () => {
  for (const { text } of lines.values()) assert.doesNotMatch(text, /WASD|[Kk]láves|tlačidl|[Ss]tlač |\bna [A-Z]\b/, text);
});

test('každý zvuk, ktorý hra volá, existuje', () => {
  const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js')), used = new Set();
  for (const f of files) for (const m of read(f).matchAll(/(?:sound|audio\.play|\ba\.play)\(([^;]*?)\)/g)) for (const q of m[1].matchAll(/'([a-z_]+)'/g)) used.add(q[1]);
  for (const m of read('Game.js').match(/const CAST = \{([^}]+)\}/)[1].matchAll(/: '(\w+)'/g)) used.add(m[1]);
  const known = new Set([...Object.keys(SFX), ...Object.keys(SAMPLES)]), other = new Set(['arrow', 'bolt', 'bomb', 'vespera', 'hrungar', 'gate', 'super']);
  assert.ok(used.size > 40); assert.deepEqual([...used].filter((n) => !known.has(n) && !other.has(n)), []);
});

test('balík zvukov: každá nahrávka leží v súbore a krátke zvuky majú viac obmien', () => {
  const size = statSync(new URL('assets/zvuk/zvuky.bin', root)).size, { zvuky, slucky } = JSON.parse(read('assets/zvuk/zvuky.json'));
  for (const [at, len, ms] of [...Object.values(zvuky).flat(), ...Object.values(slucky)]) assert.ok(at % 3 === 0 && len % 3 === 0 && at + len <= size && ms > 100);
  for (const [n, l] of Object.entries(zvuky)) if (n.startsWith('step_') || n === 'kopyto') assert.ok(l.length >= 5, n); assert.deepEqual(Object.keys(zvuky).filter((n) => SFX[n]), []);
  const used = [...read('Game.js').match(/const mix = \{[^]*?\n/)[0].matchAll(/(\w+): [^{]/g)].map((m) => m[1]).filter((k) => !['mesto', 'les', 'hrad'].includes(k)); for (const k of used) assert.ok(slucky[k], k);
});

test('krátka replika mešťana je skutočný rozhovor, ktorý sa dá zavrieť', () => {
  const bus = new EventBus(), d = new DialogueSystem({ data: {}, bus }), seen = []; let end = 0; bus.on('dialogue:line', (l) => seen.push(l.text));
  d.play('idle_x', () => { end++; }, [{ who: 'mestan1', text: 'Vitaj.' }]); assert.ok(d.active); d.advance(); assert.ok(!d.active); assert.deepEqual([seen, end], [['Vitaj.'], 1]);
});
