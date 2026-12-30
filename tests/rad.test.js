import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE, dialogues, endings, quests, rad, zones } from '../src/data/index.js';
import { Box3 } from 'three';
import { MIESTA } from '../src/world/rad.js';
import { BEZ_PALICE, MIESTO, S_PALICOU, palica } from '../src/world/palice.js';
import { zasadne } from '../src/quests/Rad.js';
import { DialogueSystem } from '../src/quests/Dialogue.js';
import { EventBus } from '../src/core/EventBus.js';
import { resolveEnding } from '../src/quests/Quests.js';
import { allLines } from '../src/data/lines.js';
import { mozeDalej, poPribehu } from '../src/core/epilog.js';

/** Repliky, ktoré pri daných príznakoch naozaj zaznejú. */
const zaznie = (F) => { const bus = new EventBus(), L = []; bus.on('dialogue:line', (l) => L.push(l)); const d = new DialogueSystem({ data: dialogues, bus, flag: (f) => (f[0] === '!' ? !F[f.slice(1)] : !!F[f]) }); d.play('rad_uvod'); while (d.active) d.advance(); return L; };

test('Rád zasadne iba kvôli Mussuhovi a iba po dobrom a otvorenom konci', () => {
  for (const kto of PLAYABLE) for (const path of [undefined, 'spolu', 'domov', 'svadba', 'straz', 'hlas']) for (const won of [true, false]) for (const knelt of [true, false]) {
    const id = resolveEnding({ won, knelt, path }, endings).id; assert.equal(zasadne({ won, knelt, path }, kto), kto === 'mussuh' && ['GOOD_ENDING', 'SHADOW_ENDING'].includes(id), `${kto} ${path} ${won} ${knelt}`);
  }
  assert.equal(quests.main.length, 55); assert.ok(!quests.main.some((q) => q.zone === 'rad')); assert.deepEqual(Object.values(zones).flatMap((z) => z.portals).filter((p) => p.to === 'rad'), []);
});

test('Rád: pri každej kombinácii príznakov ostane z dvojíc a trojíc práve jedna replika', () => {
  const V = ['povod_hotovo', 'ubrantal_volny', 'klony_porazene', 'domov', 'majster_odpustene', 'majster_neodpustene'], skupiny = [/^Mussuh z .*Meškáte/, /V tom záveji|To som ja, Ubrantal/, /Hlasujem za/, /^Prvý raz po rokoch/, /^(Odpustil som ti|Ešte ti neviem|Kedysi si bol)/, /^Jednohlasne/, /Pamätá si ho moja sestra|voda si vraj/];
  for (let m = 0; m < 2 ** V.length; m++) { const F = Object.fromEntries(V.map((f, i) => [f, !!(m >> i & 1)])), L = zaznie(F); for (const r of skupiny) assert.equal(L.filter((l) => r.test(l.text)).length, 1, `${r} ${JSON.stringify(F)}`); assert.equal(L.length, F.domov ? 24 : 25); assert.equal(L.some((l) => /^Štyristo/.test(l.text)), !F.domov); }
  assert.match(zaznie({ majster_neodpustene: true }).map((l) => l.text).join(), /Ešte ti neviem odpustiť/);
});

test('Rád: v kruhu je deväť miest, každý má svoje a hovorí iba ten, kto tam je', () => {
  assert.equal(MIESTA.length, 9); assert.equal(new Set(MIESTA).size, 9); const sedia = rad.clenovia.map((c) => c.id).filter((id) => id !== 'bistusk_duch'); assert.deepEqual([...sedia].sort(), MIESTA.filter((m) => m !== 'mach').sort());
  const tu = new Set([...rad.clenovia.map((c) => c.id), 'mussuh', 'pirri']); for (const l of dialogues.rad_uvod) assert.ok(tu.has(l.who), l.who); assert.equal(dialogues.rad_uvod.length, 33);
});

test('Rád: Majster To nikdy nestojí a palicu má iba ten, kto ju má mať', () => {
  const kto = Object.fromEntries(rad.clenovia.map((c) => [c.id, c])); assert.equal(kto.majster_to.pose, 'turecky'); assert.ok(!kto.majster_to.path); assert.deepEqual([...S_PALICOU].sort(), ['bistusk_duch', 'caltik', 'damagnusa', 'epolea', 'jagan', 'ubrantal']); assert.deepEqual(Object.keys(MIESTO).sort(), [...S_PALICOU].sort());
  for (const id of ['folokto', 'fatamorgana', 'majster_to']) assert.ok(BEZ_PALICE[id] && !S_PALICOU.includes(id)); const tvar = S_PALICOU.map((id) => { const g = palica(id), v = new Box3().setFromObject(g); assert.ok(g.userData.svieti.length, id); assert.ok(v.max.y > 1.6, id); if (id === 'ubrantal') assert.ok(Math.abs(v.max.y / (1.8 * kto.ubrantal.scale) - 2) < 0.15, `${v.max.y}`); let n = 0; g.traverse((o) => { n += o.geometry?.attributes.position.count ?? 0; }); return n; }); assert.equal(new Set(tvar).size, tvar.length);
});

test('po Ráde: osud v závere iba s príznakom, nenahovára sa a dá sa hrať ďalej po príbehu', () => {
  for (const path of ['spolu', 'domov']) { const T = (flags) => resolveEnding({ won: true, path, hero: 'Mussuh', flags }, endings).text.join(' '); assert.match(T({ rad_vstup: true }), /Mussuh zasadol v Najvyššom ráde.*Pre istotu\./); assert.doesNotMatch(T({}), /Najvyššom ráde/); }
  assert.ok(![...allLines().values()].some((l) => /Na každé zasadnutie nosí/.test(l.text)));
  const pred = { hero: 'mussuh', zone: 'ticho', step: quests.main.findIndex((q) => q.id === 'f_tmar'), flags: { domov: true }, life: {}, side: {} }; for (const id of ['GOOD_ENDING', 'SHADOW_ENDING']) { assert.ok(mozeDalej(pred, { [id]: 1 }, quests.main)); const s = poPribehu(pred, quests.main, id, pred); assert.equal(s.zone, 'pristav'); assert.equal(s.life.epilog, id); assert.ok(!s.flags.domov); }
});
