import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as data from '../src/data/index.js';
import { transfer } from '../src/core/prenos.js';
import { Update, stamp } from '../src/core/update.js';
import { Saves } from '../src/core/saves.js';
import { Cloud } from '../src/core/cloud.js';

const main = data.quests.main, ids = main.map((q) => q.id), stav = JSON.parse(readFileSync(new URL('./stav.json', import.meta.url)));
const box = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const V = data.zmeny.verzia, at = (id, o = {}) => { const i = ids.indexOf(id); return { v: V, hero: 'belle', zone: main[i].zone, step: i, quest: id, done: ids.slice(0, i), side: {}, prog: { level: 5, xp: 1, need: 200, points: 0, up: {} }, flags: { vargo_zije: true }, bag: { seed: 5, coins: 40, picks: 2 }, life: { kon: 1 }, level: 5, ...o }; };
/** Tá istá hra po vymyslenej aktualizácii. */
const next = ({ drop = [], add, zmeny = {}, side, zones } = {}) => { const list = main.filter((q) => !drop.includes(q.id)); if (add) list.splice(add[0], 0, add[1]); return { characters: data.characters, upgrades: data.upgrades, zones: zones ?? data.zones, quests: { main: list, side: side ?? data.quests.side }, zmeny: { verzia: V, ulohy: {}, vedlajsie: {}, oblasti: {}, ...zmeny } }; };

test('zmena úloh alebo oblastí myslí na rozohrané hry', () => {
  const now = { ulohy: ids, vedlajsie: data.quests.side.map((q) => q.id), oblasti: Object.keys(data.zones) }, Z = data.zmeny;
  for (const k of Object.keys(now)) { for (const id of stav[k]) assert.ok(now[k].includes(id) || Object.hasOwn(Z[k], id), `${id} zmizlo: do zmeny.json napíš nové id alebo null`); for (const v of Object.values(Z[k])) assert.ok(v === null || now[k].includes(v) || Object.hasOwn(Z[k], v), `${v} neexistuje`); }
  const same = Object.keys(now).every((k) => JSON.stringify(stav[k]) === JSON.stringify(now[k])); assert.ok(same && stav.verzia === Z.verzia, 'Zoznam úloh alebo oblastí sa zmenil: v zmeny.json zvýš `verzia` a tie isté zoznamy a číslo zapíš do tests/stav.json');
});

test('bez zmeny príbehu sa hra otvorí presne tam, kde skončila', () => { for (const id of ids) { const r = transfer(at(id), data); assert.deepEqual(r.save, at(id)); assert.equal(r.note, null); } const old = at('m12'); delete old.v; delete old.done; assert.equal(transfer(old, data).save.quest, 'm12'); });

test('pridaná, premenovaná aj zrušená úloha zachová miesto v príbehu a všetok majetok', () => {
  const nova = { id: 'nova', zone: 'mesto', title: 'Nová', objective: { type: 'reach', area: 'namestie' } };
  for (const [i, id] of ids.entries()) {
    const S = at(id); let r = transfer(S, next({ add: [0, nova] })); assert.equal(r.save.quest, id); assert.equal(r.save.step, i + 1); assert.equal(r.note, null);
    r = transfer(S, next({ drop: [id], add: [i, { ...main[i], id: 'inak' }], zmeny: { ulohy: { [id]: 'medzi', medzi: 'inak' } } })); assert.equal(r.save.quest, 'inak'); assert.equal(r.note, null);
    if (i < ids.length - 1) for (const zmeny of [{}, { ulohy: { [id]: null } }]) { const D = next({ drop: [id], zmeny }); r = transfer(S, D); assert.equal(r.save.quest, i ? ids[i + 1] : D.quests.main[0].id); assert.equal(r.save.zone, D.quests.main[r.save.step].zone); assert.ok(r.note); assert.deepEqual([r.save.bag, r.save.prog, r.save.flags, r.save.life], [S.bag, S.prog, S.flags, S.life]); }
  }
  const bez = at('m12'); delete bez.done; assert.ok(transfer(bez, next({ drop: ['m12'] })).save, 'aj stará hra bez zoznamu splnených úloh sa otvorí');
});

test('zrušená oblasť, vedľajšia úloha a vylepšenie hru nezablokujú', () => {
  const zones = { ...data.zones }; delete zones.baziny; const D = next({ zones, side: data.quests.side.filter((q) => q.id !== 's_byliny').map((q) => (q.id === 's_vlci' ? { ...q, objective: { type: 'collect', tag: 'x', count: 2 } } : q)) });
  const r = transfer(at('m12', { zone: 'baziny', pos: [1, 2], side: { s_byliny: { state: 'active', n: 1 }, s_vlci: { state: 'active', n: 2 }, s_ruze: { state: 'done', n: 3 } }, prog: { level: 5, points: 1, up: { zrusene: 2 } } }), D);
  assert.equal(r.save.zone, main[ids.indexOf('m12')].zone); assert.equal(r.save.pos, undefined); assert.ok(r.note); assert.deepEqual(r.save.side, { s_vlci: { state: 'return', n: 2 }, s_ruze: { state: 'done', n: 3 } }); assert.deepEqual(r.save.prog, { level: 5, points: 3, up: {} });
});

test('po dohranom príbehu sa pokračuje stavom pred finále alebo novou kapitolou', () => {
  const kon = ids.indexOf('p_slub'), end = at('s_slub', { quest: undefined, step: kon, done: ids.slice(0, kon) }); assert.equal(transfer(end, data), null); assert.equal(transfer({ ...end, back: at('m20') }, data).save.quest, 'm20');
  assert.equal(transfer(end, next({ add: [kon, { id: 'kapitola2', zone: 'mesto', title: 'x', objective: { type: 'reach' } }] })).save.quest, 'kapitola2');
});

test('postup z novšej verzie stará stránka neotvorí, neprepíše ani neodošle', async () => {
  assert.deepEqual(transfer(at('m12', { v: V + 1 }), data), { newer: true }); const known = { heroes: data.PLAYABLE, zones: Object.keys(data.zones), quests: ids, version: V, transfer: (s) => transfer(s, data) };
  const N = new Saves(box(), { ...known, version: V + 1 }); N.write(at('m12', { v: V + 1, quest: 'buduca' })); const S = new Saves(box(), known); assert.match(S.parse(N.code()).error, /novšej verzie/);
  let sent = 0; const C = new Cloud({ clientId: 'x', file: 'o.json' }, S, { location: { protocol: 'https:', hash: '' }, sessionStorage: box(), fetch: async (u, o) => { if (o.method) sent++; return { ok: true, status: 200, json: async () => (String(u).includes('alt=media') ? N.upload : { files: [{ id: 'f' }] }) }; } }); C.token = 't'; C.until = Date.now() + 1e6;
  await assert.rejects(C.sync(), /novšej verzie/); assert.equal(sent, 0); assert.equal(S.list.length, 1); assert.ok(C.dirty);
});

test('postup zo staršej verzie prejde importom aj z Disku, hoci úloha už neexistuje', () => {
  const D = next({ drop: ['m12'] }), known = { heroes: data.PLAYABLE, zones: Object.keys(data.zones), quests: D.quests.main.map((q) => q.id), version: V + 1, transfer: (s) => transfer(s, D) }, A = new Saves(box(), { ...known, version: V }), B = new Saves(box(), known); A.rename(A.active.id, 'Ema'); A.write(at('m12'));
  assert.equal(B.parse(A.code()).player.save.quest, ids[ids.indexOf('m12') + 1]); B.merge(A.upload); assert.equal(transfer(B.list.find((p) => p.name === 'Ema').save, D).save.quest, ids[ids.indexOf('m12') + 1]);
});

test('nová verzia iba ukáže tlačidlo, hra sa sama neobnoví', async () => {
  const page = (h) => `<script type="module" src="./assets/index-${h}.js"></script><link href="./assets/index-Css.css">`, log = []; let web = page('Aaa'), down = false;
  const env = { location: { protocol: 'https:', origin: 'https://hra.sk', pathname: '/o/', reload: () => log.push('reload') }, setTimeout: (f, ms) => setTimeout(f, ms).unref(), setInterval: () => {}, document: { hidden: false, addEventListener: () => {}, querySelectorAll: () => ['./assets/index-Aaa.js', './assets/index-Css.css'].map((u) => ({ getAttribute: () => u })) }, fetch: async (u, o) => { assert.equal(o.cache, 'no-store'); if (down) throw new Error('sieť'); return { ok: true, text: async () => web }; } };
  const U = new Update({ env, prepare: async () => { log.push('uložené'); }, show: () => log.push('tlačidlo') }); assert.equal(await U.check(), false); web = '<h1>404</h1>'; assert.equal(await U.check(), false); down = true; assert.equal(await U.check(), false); down = false;
  web = page('Bbb'); assert.equal(await U.check(), true); await U.check(); assert.deepEqual(log, ['tlačidlo']); await U.apply(); await U.apply(); assert.deepEqual(log, ['tlačidlo', 'uložené', 'reload']); assert.notEqual(stamp(page('Aaa')), stamp(page('Bbb')));
});
