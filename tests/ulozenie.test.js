import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE, quests, zones } from '../src/data/index.js';
import { MAX_PLAYERS, Saves } from '../src/core/saves.js';
import { Cloud } from '../src/core/cloud.js';

const known = { heroes: PLAYABLE, zones: Object.keys(zones), quests: quests.main.map((q) => q.id) };
const box = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const game = (o = {}) => ({ hero: 'belle', zone: 'hrad', step: 12, quest: 'm12', side: {}, prog: { level: 7, xp: 10, need: 300, points: 1, up: {} }, hope: 2, flags: { vargo_zije: true }, perks: {}, usedProps: {}, life: {}, triggers: {}, bag: { seed: 5, coins: 40, picks: 2 }, level: 7, ...o });

test('stará rozohraná hra sa presťahuje prvému hráčovi', () => { const S = new Saves(box({ 'odotia-save-v1': JSON.stringify(game()) }), known); assert.equal(S.list.length, 1); assert.equal(S.read().hero, 'belle'); });

test('každý hráč má vlastný postup aj konce', () => {
  const b = box(), S = new Saves(b, known); S.write(game()); S.unlock('GOOD_ENDING'); const a = S.active.id; S.create('Ema'); assert.equal(S.read(), null); S.write(game({ hero: 'gadin' })); const T = new Saves(b, known); assert.equal(T.active.name, 'Ema'); assert.equal(T.read().hero, 'gadin'); T.select(a); assert.equal(T.read().hero, 'belle'); assert.deepEqual(Object.keys(T.active.endings), ['GOOD_ENDING']);
  assert.equal(T.create('Ema').name, 'Ema 2'); while (T.create('x')); assert.equal(T.list.length, MAX_PLAYERS); for (const p of [...T.list]) T.remove(p.id); assert.equal(T.list.length, 1); assert.equal(T.read(), null);
});

test('meno hráča nemôže obsahovať značky', () => { const S = new Saves(box(), known); assert.ok(!/[<>"&]/.test(S.create('<img src=x onerror="a">').name)); });

test('export a import prenesie hru súborom aj kódom', () => {
  const A = new Saves(box(), known); A.rename(A.active.id, 'Žofia Ďuriš'); A.write(game()); A.unlock('DARK_ENDING');
  for (const text of [A.pack(), A.code(), `  ${A.code().replace(/(.{60})/g, '$1\n')}  `]) { const B = new Saves(box(), known), r = B.parse(text); assert.equal(r.error, undefined); const p = B.accept(r.player); assert.equal(p.name, 'Žofia Ďuriš'); assert.deepEqual(p.save, game()); assert.ok(p.endings.DARK_ENDING); assert.equal(B.active, p); }
  const r = A.parse(A.code()).player; A.write(game({ hero: 'gadin' })); A.accept(r, 'add'); assert.equal(A.list.length, 2); A.accept(r, 'replace'); assert.equal(A.list.length, 2); assert.equal(A.read().hero, 'belle');
});

test('poškodený, cudzí alebo nebezpečný import sa odmietne', () => {
  const S = new Saves(box(), known), pack = (save) => { const T = new Saves(box(), known); T.active.save = save; return T.pack(); }; S.write(game());
  for (const t of ['', 'ahoj', '{}', '[]', S.code().slice(0, -30), S.pack().replace('"coins": 40', '"coins": 9999'), pack(game({ hero: 'pirat' })), pack(game({ quest: 'x' })), pack(game({ zone: 'nikde' })), pack(game({ level: '<b>' })), pack(game({ life: { a: '<img>' } })), pack(game({ bag: { coins: 'veľa' } }))]) assert.ok(S.parse(t).error, String(t).slice(0, 40)); assert.equal(S.list.length, 1);
});

test('plné alebo zakázané úložisko hru nezhodí', () => { const no = () => { throw new Error('zakázané'); }, S = new Saves({ getItem: no, setItem: no }, known); assert.equal(S.write(game()), false); assert.equal(S.read().hero, 'belle'); assert.equal(new Saves(null, known).read(), null); });

/** Cesta na Google a späť; `answer` je to, čo Google pripíše za mriežku. */
const login = async (C, other, answer = {}) => { C.go(other); C.env.location.hash = `#${new URLSearchParams({ state: 'stav1', access_token: 't', expires_in: '3599', scope: 'https://www.googleapis.com/auth/drive.appdata', ...answer })}`; C.back = C.receive(); return C.finish(); };
const drive = () => { const d = { file: null, calls: [], user: { permissionId: 'ucetA', displayName: 'Ema', emailAddress: 'ema@example.com' } }; d.env = { crypto: { randomUUID: () => 'stav1' }, sessionStorage: box(), history: { replaceState: () => { d.env.location.hash = ''; } }, location: { protocol: 'https:', origin: 'https://hra.sk', pathname: '/o/index.html', hash: '', assign: (u) => { d.url = new URL(u); } }, fetch: async (url, o = {}) => { d.calls.push([o.method ?? 'GET', url]); assert.equal(o.headers.Authorization, 'Bearer t'); const R = (x) => ({ ok: true, status: 200, json: async () => x }); if (o.method === 'POST') { d.file = JSON.parse(o.body.split('\r\n\r\n')[2].split('\r\n--')[0]); return R({}); } if (o.method === 'PATCH') { d.file = JSON.parse(o.body); return R({}); } if (url.includes('/about')) return R({ user: d.user }); return R(url.includes('alt=media') ? d.file : { files: d.file ? [{ id: 'f1' }] : [] }); } }; d.env.self = d.env.top = d.env; return d; };

test('záloha v Google účte spojí dve zariadenia', async () => {
  const D = drive(), cfg = { clientId: 'x', file: 'o.json' }, A = new Saves(box(), known), B = new Saves(box(), known), ca = new Cloud(cfg, A, D.env), cb = new Cloud(cfg, B, D.env); assert.ok(ca.offered); assert.ok(!new Cloud({ clientId: '' }, A, D.env).offered);
  A.rename(A.active.id, 'Ema'); A.write(game()); await login(ca); assert.deepEqual(D.file.list.filter((p) => p.save), [], 'bez opýtania sa na Disk nič neprenesie'); A.adopt(); await ca.sync(); await login(cb); assert.deepEqual(B.list.map((p) => p.name), ['Ema']); assert.equal(B.read().hero, 'belle');
  B.write(game({ step: 14, quest: 'm14' })); B.active.at += 1000; B.unlock('GOOD_ENDING'); B.active.at += 1000; A.unlock('BAD_ENDING'); A.active.at -= 5000; await cb.sync(); await ca.sync(); assert.equal(A.read().quest, 'm14'); assert.deepEqual(Object.keys(A.active.endings).sort(), ['BAD_ENDING', 'GOOD_ENDING']);
  const id = A.active.id; A.s.gone[id] = Date.now() + 9e5; A.remove(id); A.s.gone[id] = Date.now() + 9e5; await ca.sync(); B.lock = true; await cb.sync(); assert.equal(B.active.id, id, 'rozohraný hráč nesmie zmiznúť uprostred hry'); B.lock = false; B.active.at = Date.now(); D.file.gone[id] = Date.now() + 9e5; D.file.list = []; await cb.sync(); assert.ok(!B.get(id), 'zmazaný hráč ostane zmazaný');
});

test('dvaja ľudia na jednom zariadení: každý vidí a ukladá iba svojich hráčov', async () => {
  const D = drive(), S = new Saves(box(), known), C = new Cloud({ clientId: 'x', file: 'o.json' }, S, D.env), disk = {}, as = async (id) => { D.file = disk[D.now] = D.now ? D.file : null; D.now = id; D.file = disk[id] ?? null; D.user = { permissionId: id, displayName: id, emailAddress: `${id}@example.com` }; await login(C, true); };
  S.rename(S.active.id, 'Hosť'); S.write(game()); await as('a'); assert.deepEqual(S.guests.map((p) => p.name), ['Hosť']); S.create('Anna'); S.write(game({ step: 5 })); await C.sync(); assert.deepEqual(D.file.list.map((p) => p.name), ['Anna']);
  await as('b'); S.create('Boris'); S.write(game({ step: 9 })); await C.sync(); assert.deepEqual([S.list.map((p) => p.name), D.file.list.map((p) => p.name)], [['Boris'], ['Boris']]); assert.ok(!JSON.stringify(D.file).includes('@'), 'e-mail sa na Disk neposiela');
  await as('a'); assert.deepEqual(S.list.map((p) => p.name), ['Anna']); assert.equal(S.read().step, 5); await C.signOut(); assert.equal(C.on, false); assert.deepEqual(S.list.map((p) => p.name), ['Hosť']); assert.equal(S.read().hero, 'belle');
  await as('b'); S.adopt(); assert.deepEqual(S.list.map((p) => p.name).sort(), ['Boris', 'Hosť']); assert.equal(S.active.name, 'Hosť'); assert.equal(S.guests.length, 0); await C.signOut(); assert.deepEqual(S.list.map((p) => p.name), ['Hráč 1']);
});

test('po znovunačítaní stránky ostane účet vybraný, prihlásenie treba iba obnoviť', async () => {
  const D = drive(), b = box(), S = new Saves(b, known); await login(new Cloud({ clientId: 'x', file: 'o.json' }, S, D.env)); S.create('Ema'); S.write(game()); const S2 = new Saves(b, known), C2 = new Cloud({ clientId: 'x', file: 'o.json' }, S2, D.env); assert.equal(C2.who.id, 'ucetA'); assert.equal(C2.on, true, 'v tej istej karte ostane prihlásený'); D.env.sessionStorage = box(); assert.equal(new Cloud({ clientId: 'x' }, S2, D.env).on, false); assert.equal(S2.active.name, 'Ema'); await login(C2); assert.ok(D.file.list.some((p) => p.name === 'Ema' && p.save));
});

test('návrat z Googlu: kľúč zmizne z adresy, cudzia alebo zamietnutá odpoveď neprihlási', async () => {
  const mk = () => { const D = drive(); return { D, C: new Cloud({ clientId: 'x', file: 'o.json' }, new Saves(box(), known), D.env) }; }; { const { D, C } = mk(); C.go(); assert.equal(D.url.host, 'accounts.google.com'); assert.equal(D.url.searchParams.get('redirect_uri'), 'https://hra.sk/o/'); assert.equal(D.url.searchParams.get('prompt'), null); C.go(true); assert.equal(D.url.searchParams.get('prompt'), 'select_account'); await login(C); assert.equal(D.env.location.hash, ''); assert.ok(C.on); C.go(); assert.equal(D.url.searchParams.get('login_hint'), 'ema@example.com'); assert.equal(D.url.searchParams.get('prompt'), null); }
  for (const [a, re] of [[{ state: 'iny' }, /overiť/], [{ error: 'access_denied' }, /zrušené/], [{ scope: 'openid' }, /povolenia/]]) { const { C } = mk(); await assert.rejects(login(C, false, a), re); assert.equal(C.on, false); assert.equal(C.who, null); }
  const { D, C } = mk(); D.env.location.hash = '#access_token=x&state=stav1&expires_in=9'; assert.match(C.receive().error, /overiť/); D.env.location.hash = '#nieco'; assert.equal(C.receive(), null);
});

test('podvrhnuté údaje z importu ani z Disku nedostanú do stránky kód', () => {
  const zle = ['" onfocus="x()', "' onload='x()", '`x`', '&lt;b&gt;', '<img src=x>'], S = new Saves(box(), known), pack = (save) => { const T = new Saves(box(), known); T.active.save = save; return T.pack(); };
  for (const z of zle) { for (const s of [game({ life: { a: z } }), game({ flags: { [z]: 1 } }), game({ prog: { level: 1, up: { sila: z } } })]) assert.ok(S.parse(pack(s)).error, z); S.merge({ list: [{ id: `abcd${z}`, name: 'x', at: 1, endings: {}, save: game() }, { id: 'abcdef', name: 'x', at: 1, endings: {}, save: game({ life: { a: z } }) }], gone: { [z]: 5 } }); }
  assert.ok(S.parse(pack(game({ prog: { level: 1, up: { sila: 'text' } } }))).error); assert.equal(S.list.length, 1); assert.deepEqual(S.s.gone, {}); const b = box({ 'odotia-hraci-v1': JSON.stringify({ list: [{ id: 'a"><img>', name: 'x', endings: {} }], active: 'a"><img>' }) }); assert.match(new Saves(b, known).active.id, /^[a-z0-9]+$/);
  S.merge({ list: [{ id: 'buduci', name: 'x', at: 9e15, endings: {}, save: game() }], gone: {} }); assert.ok(S.get('buduci').at <= Date.now());
});

test('vo vloženom okne sa hra k prihláseniu nedostane a cudzí kľúč zmizne z adresy', () => {
  const D = drive(); D.env.sessionStorage.setItem('odotia-google', JSON.stringify({ token: 't', until: Date.now() + 1e6 })); D.env.top = {}; D.env.self = {}; assert.equal(new Cloud({ clientId: 'x' }, new Saves(box(), known), D.env).on, false);
  const E = drive(); E.env.location.hash = '#access_token=cudzi'; const C = new Cloud({ clientId: 'x' }, new Saves(box(), known), E.env); assert.equal(E.env.location.hash, ''); assert.match(C.back.error, /overiť/); assert.equal(C.on, false);
});
test('cloud: po odhlásení si ďalší hráč vyberá účet, inak hra výber navyše nepýta', async () => {
  const D = drive(), C = new Cloud({ clientId: 'x', file: 'o.json' }, new Saves(box()), D.env); await login(C); C.go(); assert.equal(D.url.searchParams.get('prompt'), null); assert.ok(D.url.searchParams.get('login_hint')); await C.signOut(); C.go(); assert.equal(D.url.searchParams.get('prompt'), 'select_account'); assert.equal(D.url.searchParams.get('login_hint'), null);
});

test('dve otvorené karty si navzájom neprepíšu postup', () => {
  const b = box(), seed = new Saves(b, known); seed.write(game({ step: 5 })); const A = new Saves(b, known), B = new Saves(b, known); A.lock = B.lock = true;
  assert.equal(B.write(game({ step: 30 })), true); assert.equal(A.write(game({ step: 6 })), false); assert.ok(A.clash); assert.equal(new Saves(b, known).read().step, 30); assert.equal(A.read().step, 6, 'rozohraná hra ostáva v pamäti'); assert.equal(A.upload.list[0].save.step, 30, 'na Disk nejde sporný postup');
  assert.equal(A.write(game({ step: 7 })), false); assert.equal(B.write(game({ step: 31 })), true); assert.equal(A.claim(), true); assert.equal(new Saves(b, known).read().step, 7); assert.equal(B.write(game({ step: 32 })), false);
});

test('karty si vymenia hráčov, konce aj zmazanie', () => {
  const b = box(), seed = new Saves(b, known); seed.write(game()); const A = new Saves(b, known), B = new Saves(b, known); A.lock = true; const id = B.create('Ema').id; assert.equal(A.write(game({ step: 13 })), true); assert.deepEqual(new Saves(b, known).list.map((p) => p.name), ['Hráč 1', 'Ema']);
  assert.equal(B.refresh(), true); B.select(A.active.id); B.unlock('GOOD_ENDING'); A.unlock('BAD_ENDING'); assert.deepEqual(Object.keys(new Saves(b, known).get(A.active.id).endings).sort(), ['BAD_ENDING', 'GOOD_ENDING']);
  B.refresh(); B.remove(id); A.write(game({ step: 14 })); assert.equal(new Saves(b, known).list.length, 1); B.refresh(); assert.equal(B.active.save.step, 14); assert.equal(A.refresh(), false, 'počas hry sa stav nemení');
});
