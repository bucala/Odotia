import { test } from 'node:test';
import assert from 'node:assert/strict';
import config from '../vite.config.js';
import { grab } from '../src/core/net.js';
import { opona } from '../src/core/opona.js';
import { pricina } from '../src/ui/porucha.js';

test('presmerovanie na docs/ zmizne zo stránky pri LF aj CRLF', () => {
  const { handler } = config.plugins.find((p) => p.name === 'odotia-presmerovanie').transformIndexHtml;
  for (const nl of ['\n', '\r\n']) assert.equal(handler(['<title>Odotia</title>', '<!--pages: x-->', '<script>location.replace(1);</script>', '<!--/pages-->', '<body>'].join(nl)), ['<title>Odotia</title>', '<body>'].join(nl));
});

const prvok = () => ({ trieda: new Set(), classList: { add(c) { this.t.add(c); }, remove(c) { this.t.delete(c); } }, attr: {}, setAttribute(k, v) { this.attr[k] = v; }, deti: [], replaceChildren(...d) { this.deti = d; }, focus() {}, textContent: '' });
const priprav = (t) => {
  const P = { fade: prvok(), load: prvok() }; for (const p of Object.values(P)) p.classList.t = p.trieda; P.fade.trieda.add('off'); globalThis.document = { getElementById: (id) => P[id], createElement: () => { const p = prvok(); p.classList.t = p.trieda; return p; } }; globalThis.requestAnimationFrame = (f) => setTimeout(f, 0); t.after(() => { delete globalThis.document; delete globalThis.requestAnimationFrame; });
  const g = { fast: true, state: 'play', input: { on: true, setEnabled(v) { this.on = v; } }, settled: async () => {}, warm() {}, chyby: [], errors: { add: (e) => g.chyby.push(e.message) }, renderer: { ciel: 'iny', setRenderTarget(x) { this.ciel = x; } } }; return { P, g };
};

test('prechod bez chyby oponu zdvihne', async (t) => {
  const { P, g } = priprav(t); let n = 0; await opona(g, () => { n++; assert.ok(!P.fade.trieda.has('off'), 'oblasť sa mení pod oponou'); }, 'Les'); assert.equal(n, 1); assert.equal(P.load.textContent, 'Les'); assert.ok(P.fade.trieda.has('off')); assert.equal(g.state, 'play');
});

test('chyba pri výmene oblasti nechá hráčovi cestu von a nedovolí uložiť polovičný stav', async (t) => {
  const { P, g } = priprav(t); await assert.rejects(opona(g, () => { throw new Error('mapa'); }, 'Les'), /mapa/);
  assert.equal(g.state, 'load'); assert.equal(g.input.on, false); assert.ok(!P.fade.trieda.has('off')); const [text, tlacidlo] = P.load.deti; assert.match(text.textContent, /posledného uloženia/); assert.equal(text.attr.role, 'alert'); assert.equal(typeof tlacidlo.onclick, 'function');
});

test('chyba povrchov alebo shaderov hru nezastaví, iba sa zapíše', async (t) => {
  t.mock.method(console, 'error', () => {}); for (const zle of [{ settled: async () => { throw new Error('povrch'); } }, { warm() { throw new Error('povrch'); } }]) { const { P, g } = priprav(t); Object.assign(g, zle); await opona(g, () => {}); assert.ok(P.fade.trieda.has('off')); assert.equal(g.state, 'play'); assert.deepEqual(g.chyby, ['povrch']); assert.equal(g.renderer.ciel, null); }
});

test('výpadok siete pri štarte sa nevydáva za chýbajúci WebGL', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Failed to fetch'); }); const e = await grab('/humans.bin', 1).catch((x) => x);
  assert.equal(pricina(e, true), 'siet'); assert.equal(pricina(e, false), 'siet'); assert.equal(pricina(new Error('Error creating WebGL context.'), true), 'webgl'); assert.equal(pricina(new Error('x'), false), 'webgl'); assert.equal(pricina(new ReferenceError('DecompressionStream is not defined'), true), 'ina'); assert.equal(pricina(undefined, true), 'ina');
});
