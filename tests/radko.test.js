import test from 'node:test';
import assert from 'node:assert/strict';
import { Nasledky } from '../src/quests/Nasledky.js';
import dalej from '../src/data/dalej.json' with { type: 'json' };
import spev from '../src/data/spev.json' with { type: 'json' };
import { spieva } from '../src/quests/Spev.js';
import { dialogues, enemies, life, quests } from '../src/data/index.js';
import { druhUlohy, osobna } from '../src/quests/Dennik.js';

const PIESNE = Object.keys(spev).filter((k) => k !== '_').map((id) => ({ id }));
const nic = () => {}, bod = (x = 0, z = 0) => ({ x, y: 0, z, clone() { return bod(this.x, this.z); }, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } });
/** Hra bez grafiky: iba to, čoho sa Radko dotkne. */
function hra(zivot = {}) {
  const g = { life: zivot, data: { enemies }, mods: () => ({ party: { hp: 1, damage: 1, speed: 1 } }), flags: { radko_pusteny: true, n_radko_pomoc: true }, fighting: false, boss: null, moving: false, quests: { busy: false, step: 30 }, dialogue: { active: false }, hero: { pos: bod(), yaw: 0, id: 'belle' }, party: null, povedal: [], ulozene: 0, odisiel: 0,
    combat: { chars: [] }, hud: { setParty(h, m) { g.riadky = m; }, toast: nic }, fx: { burst: nic, dust: nic, vanish: nic }, audio: { play: nic }, view: nic, dropView: nic, zoneMap: { resolve: nic, ground: nic, heightAt: () => 0 }, tell: (_, l) => g.povedal.push(l.text), save() { g.ulozene++; g.kopia = structuredClone(g.life); }, addNpc: (d, p) => ({ ...d, pos: p }), dropNpc: () => { g.odisiel++; }, zone: { id: 'hrad' }, cam: nic };
  g.party = [g.hero]; const N = new Nasledky(g); g.N = N; return g;
}
const je = (g) => g.N.druzi.some((c) => c.id === 'radko'), bez = (g, s, dt = 0.1) => { for (let i = 0; i < Math.round(s / dt); i++) g.N.cas(dt); };

test('Radko: odíde presne po piatich minútach hrania a do hradu sa už nevráti', () => {
  assert.equal(dalej.nasledky.find((n) => n.spojenec === 'radko').sekund, 300); const g = hra({ radko: { t: 300 } }); g.N.enter('hrad'); assert.ok(je(g)); assert.equal(g.riadky.at(-1).id, 'radko'); assert.equal(g.riadky.at(-1).cas, 300);
  bez(g, 299.5); assert.equal(g.povedal.length, 0); bez(g, 1); assert.deepEqual(g.povedal, [dalej.rozlucka.radko.text]); assert.ok(je(g), 'najprv dohovorí'); bez(g, 15); assert.ok(!je(g)); bez(g, 6); assert.equal(g.odisiel, 1); assert.ok(g.life.radko.prec); g.N.clear(); g.N.enter('hrad'); assert.ok(!je(g));
});
test('Radko: neodíde počas boja, počká na jeho koniec', () => {
  const g = hra({ radko: { t: 2 } }); g.N.enter('hrad'); g.fighting = true; bez(g, 40); assert.ok(je(g)); assert.equal(g.povedal.length, 0); assert.equal(g.life.radko.t, 0); g.fighting = false; bez(g, 1); assert.equal(g.povedal.length, 1); g.fighting = true; bez(g, 20); assert.ok(je(g), 'ani uprostred rozlúčky neodíde z boja'); g.fighting = false; bez(g, 15); assert.ok(!je(g));
});
test('Radko: ide aj do ďalšej oblasti a zvyšný čas prežije uloženie', () => {
  const g = hra({ radko: { t: 300 } }); g.N.enter('hrad'); bez(g, 100); g.N.clear(); assert.ok(!je(g)); g.N.enter('mesto'); assert.ok(je(g)); assert.ok(Math.abs(g.life.radko.t - 200) < 0.01); g.save(); const h = hra(JSON.parse(JSON.stringify(g.kopia))); h.N.enter('mesto'); assert.ok(je(h)); assert.equal(h.riadky.at(-1).cas, 200); bez(h, 201); assert.equal(h.povedal.length, 1);
  for (const kde of ['svadba', 'rad', 'pristav']) { h.N.clear(); const k = hra({ radko: { t: 50 } }); k.N.enter(kde); assert.ok(!je(k), kde); }
});

test('Ray spieva celý text všetkých troch skladieb a medzi veršami má ústa zatvorené', () => {
  assert.deepEqual(Object.keys(spev).filter((k) => k !== '_').sort(), PIESNE.map((s) => s.id).sort()); for (const s of PIESNE) { const L = spev[s.id]; assert.equal(L.length, 8); let kon = 0; for (const [od, po] of L) { assert.ok(od >= kon && po > od && po < 80, `${s.id} ${od}`); kon = po; const tvary = Array.from({ length: 40 }, (_, i) => spieva(s.id, od + (po - od) * i / 40)); assert.ok(tvary.every(Boolean)); assert.ok(new Set(tvary.map((t) => t[0].toFixed(2))).size > 2); } assert.equal(spieva(s.id, L[0][0] - 1), null); assert.equal(spieva(s.id, L[3][1] + 0.5), null); }
});

test('osobné úlohy sa počítajú zvlášť od vedľajších', () => {
  const O = quests.side.filter(osobna); assert.equal(O.length, 8); assert.deepEqual([...new Set(O.map((q) => q.hero))].sort(), ['belle', 'gadin', 'mussuh']); assert.equal(druhUlohy(O[0]), 'Osobná úloha'); assert.equal(druhUlohy(quests.side.find((q) => !q.hero)), 'Vedľajšia úloha');
});
test('pôvodné meno Mussuha nikde nezaznie', () => { const t = JSON.stringify(dialogues); assert.match(t, /Povedz mi ho potichu/); assert.match(t, /jediná kolónka, ktorú nechávam prázdnu/); });
test('každý súbor používa iba to, čo si z denníka naozaj doviezol', async () => {
  const { readFileSync } = await import('node:fs'); for (const s of ['ui/Dennik.js', 'ui/mapa/VelkaMapa.js', 'Game.js']) { const x = readFileSync(new URL(`../src/${s}`, import.meta.url), 'utf8'), d = [...x.matchAll(/import \{([^}]*)\} from '[^']*quests\/Dennik\.js'/g)].map((m) => m[1]).join(); for (const f of ['osobna', 'druhUlohy']) if (new RegExp(`\\b${f}\\b`).test(x.replace(/^import.*$/gm, ''))) assert.match(d, new RegExp(`\\b${f}\\b`), `${s}: ${f}`); }
});
