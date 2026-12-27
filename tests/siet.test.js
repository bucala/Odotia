import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grab } from '../src/core/net.js';
import { Score } from '../src/core/Score.js';

const tick = () => new Promise((r) => setTimeout(r, 5));
test('súbor s odtlačkom v názve sa berie z pamäte prehliadača, ostatné sa overia', async (t) => {
  const seen = []; let bad = 1; t.mock.method(globalThis, 'fetch', async (u, o) => { seen.push(o?.cache); if (bad-- > 0) throw new Error('výpadok'); return { ok: true, arrayBuffer: async () => new ArrayBuffer(4) }; });
  await grab('/docs/assets/les1-BN3ZkFJn.mp3'); assert.deepEqual(seen, ['force-cache', 'reload'], 'opakovaný pokus obíde uloženú kópiu'); await grab('/src/assets/les1.mp3'); assert.equal(seen[2], undefined);
});

test('hudba stiahne každú skladbu raz, rýchlu zmenu miesta zvládne a pamäť uvoľní', async (t) => {
  const got = []; t.mock.method(globalThis, 'fetch', async (u) => { got.push(u); return { ok: true, arrayBuffer: async () => new ArrayBuffer(4) }; });
  globalThis.document = { createElement: () => ({ src: '', currentTime: 0, duration: 100, plays: 0, play() { this.plays++; return Promise.resolve(); }, pause() {} }) }; t.after(() => { delete globalThis.document; });
  const gain = () => ({ gain: { value: 0, setTargetAtTime() {}, cancelScheduledValues() {} }, connect: (x) => x }), files = Object.fromEntries('abcdef'.split('').map((k) => [k, `/assets/${k}-12345678.mp3`]));
  const s = new Score({ currentTime: 0, createGain: gain, createMediaElementSource: () => ({ connect: (x) => x }) }, {}, files), gone = []; t.mock.method(URL, 'revokeObjectURL', (u) => gone.push(u));
  s.play('a', 0.01); s.play('b', 0.01); await tick(); assert.equal(s.now.track, 'b'); assert.ok(s.now.ready && s.now.el.src.startsWith('blob:')); assert.equal(s.decks.filter((d) => d.el.plays).length, 1, 'prerušená skladba sa nespustí');
  s.play('a', 0.01); await tick(); assert.equal(got.length, 2, 'druhý raz už bez siete'); for (const k of 'cdef') { s.play(k, 0.01); await tick(); } assert.ok(s.tapes.size <= 4); assert.ok(gone.length >= 2);
  s.hold(true); const n = s.decks.reduce((q, d) => q + d.el.plays, 0); s.play('a', 0.01); await tick(); assert.equal(s.decks.reduce((q, d) => q + d.el.plays, 0), n, 'skrytá stránka mlčí');
});
