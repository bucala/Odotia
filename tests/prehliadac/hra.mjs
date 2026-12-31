/** Skúška v skutočnom prehliadači: `npm run test:hra`. Potrebuje Playwright s Chromiom; ak nie je v projekte, použije ten zo systému. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'vite';
import { domy } from './domy.mjs';
import { rad } from './rad.mjs';
import { nastroje, vstup } from './admin.mjs';
import { prechod, vypadok } from './poruchy.mjs';
import { UL2 } from './ulohy.mjs';
// Štyri nezávislé časti, každá s vlastným prehliadačom: `node tests/prehliadac/hra.mjs svet`, `… hranice`, `… pribeh` alebo `… postup`. Bez mena prebehnú všetky.
// Tri nezávislé časti bežia naraz, každá s vlastným prehliadačom: `node tests/prehliadac/hra.mjs svet`, `… pribeh` alebo `… postup`.
const part = process.argv[2]; if (!part) { const spusti = (n) => new Promise((ok) => spawn(process.execPath, [import.meta.filename, n], { stdio: 'inherit' }).on('exit', ok)), konce = []; // `hranice` a `svet` merajú trvanie snímky, preto bežia samy: vedľa iného prehliadača by merali jeho záťaž, nie hru
  for (const skupina of [['hranice'], ['svet'], ['pribeh', 'postup']]) konce.push(...await Promise.all(skupina.map(spusti))); process.exit(konce.some(Boolean) ? 1 : 0); }

const need = createRequire(import.meta.url), load = () => { try { return need('playwright'); } catch { return need(`${execFileSync('npm', ['root', '-g']).toString().trim()}/playwright`); } };
const server = await createServer({ server: { port: 0, hmr: false }, logLevel: 'error' }); await server.listen(); const url = `http://localhost:${server.httpServer.address().port}/`;
const browser = await load().chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] }), bad = [], t0 = Date.now();
const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } });
/** Stroj na GitHube kreslí procesorom a tri časti bežia naraz: samo otvorenie druhej karty vie trvať aj minútu. Limit má chytiť zaseknutie, nie pomalosť. */
const CAKAJ = 180000; ctx.setDefaultTimeout(CAKAJ);
const open = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); }); await p.goto(url); await p.waitForFunction(() => window.odotia?.state === 'menu', null, { timeout: CAKAJ }); return p; };
/** Hra bez čakania na efekty: snímky sa púšťajú ručne, aby výsledok nezávisel od rýchlosti stroja. */
const start = (p, o) => p.evaluate(async (o) => { const g = odotia; g.fast = true; g.setQuality('low'); g.loop = () => {}; g.hud.toast = (a, b) => (window.toasts ??= []).push(b); await g.begin({ side: {}, flags: {}, hero: 'gadin', ...o }); for (let i = 0; i < 80 && g.dialogue.active; i++) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance(); }, o);
const kept = (p) => p.evaluate(() => JSON.parse(localStorage['odotia-hraci-v1']).list[0].save), hide = (p, on) => p.evaluate((on) => { Object.defineProperty(document, 'hidden', { value: on, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, on);
const check = async (name, fn) => { const t = Date.now(); try { await fn(); console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { process.exitCode = 1; console.log(`ZLE  ${name}\n     ${e.message}`); } };

/** Skúška oblastí a postupu nepotrebuje veľké povrchy; softvérová karta by ich nahrávala minúty. */
const TINY = Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvA8AAAAdQwAL2v/+BiOh/AAA=', 'base64'); if (part !== 'pribeh') await ctx.route(/\.webp$/, (r) => r.fulfill({ contentType: 'image/webp', body: TINY }));
const p = await open(); await start(p, { zone: 'mesto', step: 20 });
if (part === 'svet') {
await p.addStyleTag({ content: 'body { display: none !important; }' }); // bez grafickej karty by skladanie stránky trvalo dlhšie než celá skúška; hra kreslí do pamäte
await check('z lesa do Mrazivého kraja sa prejde bez opony a bez zastavenia', async () => {
  const r = await p.evaluate(async () => {
    const g = odotia, was = g.quality, cakaj = (t) => new Promise((q) => { setTimeout(q, t); }); g.setQuality('high'); await g.ready; g.setZone('les'); await g.ready; const V = g.ext.svet, naj = [], kde = []; g.noRender = true;
    const ticho = () => { for (let i = 0; i < 80 && g.dialogue.active; i++) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance(); }, krok = () => { ticho(); g.hero.hp = g.hero.maxHp; const t = performance.now(); g.advance(1 / 60); return performance.now() - t; };
    ticho(); g.state = 'play'; g.hero.pos.set(-112, 0, -15); for (let i = 0; i < 1500 && !V.sused?.cely; i++) { krok(); await cakaj(2); } const cely = !!V.sused?.cely; g.camYaw = -Math.PI / 2;
    for (let n = 0; n < 4; n++) { const z = g.zone.id; let m = 0, po = 0; for (let i = 0; i < 260 && po < 60; i++) { if (g.zone.id !== z) po++; g.input.stick = po ? { x: 0, y: 0, on: false } : { x: 0, y: -1, on: true }; m = Math.max(m, krok()); if (i % 6 === 0) await cakaj(1); } naj.push(Math.round(m)); kde.push(g.zone.id); g.camYaw += Math.PI; }
    const skoky = V.skoky ?? 0; g.noRender = false; g.setQuality(was); await g.ready; g.setZone('mesto'); return { cely, naj, kde, skoky };
  });
  assert.ok(r.cely, 'susedný kraj sa nepostavil'); assert.deepEqual(r.kde, ['mraz', 'les', 'mraz', 'les']); assert.equal(r.skoky, 0, 'objavila sa opona'); console.log(`     najdlhšia snímka pri štyroch prechodoch (bez kreslenia): ${r.naj.join(', ')} ms`);
  assert.ok(Math.min(r.naj[0], r.naj[2]) <= 50 && Math.min(r.naj[1], r.naj[3]) <= 50, `najdlhšia snímka ${r.naj} ms`); // každý smer dvakrát, jeden výkyv zaneprázdneného stroja sa odpustí
});
await check('každá oblasť sa postaví, vykreslí a chvíľu beží', async () => {
  const r = {}; for (const z of await p.evaluate(() => Object.keys(odotia.data.zones))) r[z] = await p.evaluate(async (z) => { const g = odotia; g.setZone(z); g.scale = 0.3; g.resize(); for (let i = 0; i < 20; i++) g.advance(1 / 30); g.renderer.info.reset(); g.renderer.render(g.scene, g.camera); const out = [g.renderer.info.render.triangles, Number.isFinite(g.hero.pos.y)]; gc(); await new Promise((r) => setTimeout(r, 50)); return out; }, z); // medzi oblasťami musí prehliadač dostať priestor na upratanie
  for (const [z, [n, ok]] of Object.entries(r)) assert.ok(n > 1000 && ok, `${z}: ${n} trojuholníkov`);
});
await check('Kronika sveta ukáže karty všetkých úloh aj mapu, otvorí sa do pol sekundy a dá sa zavrieť', async () => {
  const r = await p.evaluate(async () => { const g = odotia; g.setZone('mesto'); g.state = 'play'; const t0 = performance.now(); g.openMap(); const cas = performance.now() - t0; for (let i = 0; i < 200 && document.querySelectorAll('.list canvas').length < 4; i++) await new Promise((r) => setTimeout(r, 50)); const o = { cas, rub: document.querySelector('.kr-k.rub')?.textContent, pocty: document.querySelector('.kr-hore p').textContent, stav: g.state, platna: document.querySelectorAll('.list canvas').length, uloh: document.querySelectorAll('.kr-k.hlavna').length, teraz: document.querySelectorAll('.vm-z.hlavna.teraz').length, videne: Object.keys(g.life.mapa).length }; document.querySelector('[data-f=vedlajsie]').click(); o.bok = document.querySelectorAll('.kr-k.vedlajsia').length; document.querySelector('[data-f=indicie]').click(); o.zosit = document.querySelector('.vm-telo').textContent.length; document.querySelector('[data-a=ok]').click(); const po = g.state; g.ext.dennik(); o.j = !!document.querySelector('.kronika'); document.querySelector('[data-a=ok]').click(); return { ...o, po, vsetkych: g.data.quests.main.length }; });
  assert.equal(r.platna, 4); assert.ok(r.cas < 500, `${r.cas} ms`); assert.match(r.pocty, /^Hlavné \d+\/59 · Vedľajšie \d+\/47$/); assert.match(r.rub, /^\?\d+$/); assert.equal(r.bok, 47); assert.ok(r.zosit > 20 && r.j); assert.equal(r.uloh, r.vsetkych); assert.ok(r.teraz >= 1); assert.ok(r.videne >= 1); assert.deepEqual([r.stav, r.po], ['pause', 'play']);
});
await check('opakované prechody nehromadia materiály ani pamäť', async () => {
  const cdp = await ctx.newCDPSession(p), r = []; for (let i = 0; i < 3; i++) { const n = await p.evaluate(async () => { const g = odotia; for (const z of ['hrad', 'mesto']) { g.setZone(z); gc(); await new Promise((r) => setTimeout(r, 50)); } return [...g.skins.users.values()].reduce((s, u) => s + u.size, 0); }); const m = await cdp.send('Runtime.getHeapUsage'); r.push([n, (m.usedSize + m.backingStorageSize) / 1048576]); }
  assert.equal(r[0][0], r[2][0], r.join()); assert.ok(r[2][1] - r[0][1] < 25, `pamäť v MB: ${r.map((x) => x[1].toFixed(0))}`);
});
await check('test výkonu nastaví automatiku a uloženej hry sa nedotkne', async () => {
  const size = p.viewportSize(); await p.setViewportSize({ width: 320, height: 200 }); // na skúšku postupu stačí malý obraz, veľký by bez grafickej karty trval minúty
  const r = await p.evaluate(async () => {
    const g = odotia, { STAGES } = await import('/src/core/skuska.js'), { benchRun, benchText } = await import('/src/ui/Bench.js'), rest = () => JSON.stringify(Object.entries(localStorage).filter(([k]) => k !== 'odotia-nastavenia')); g.quests.busy = false; g.save(); await g.toMenu(); const was = rest(), old = { ...g.prefs };
    let t = 0, min = 0; const drive = setInterval(() => { if (!g.waiting && g.bench) { g.frame((t += 17)); min = Math.max(min, g.combat.chars.length); g.save(); } }, 0), opts = { stages: STAGES.slice(2, 3), time: { wait: 0, run: 60, max: 90 }, least: 4 };
    await benchRun(g, opts); const text = benchText(g), auto = g.prefs.auto, kvalita = [g.quality, g.level], title = document.querySelector('.panel h2').textContent; document.querySelector('[data-a=undo]').click(); const undo = g.prefs.quality === (old.quality ?? 'auto');
    const p = benchRun(g, opts); await new Promise((r) => setTimeout(r, 30)); document.querySelector('[data-a=stop]').click(); await p; clearInterval(drive); const stop = document.querySelector('.panel h2').textContent;
    return { text, auto, kvalita, title, undo, stop, min, same: was === rest(), clean: !g.hero && !g.bench && g.state === 'menu' && g.renderer.info.autoReset };
  });
  assert.equal(r.title, 'Výsledok testu'); assert.equal(r.kvalita[0], 'auto'); assert.equal(r.kvalita[1], r.auto.level); assert.ok(r.auto.test); assert.ok(r.min >= 24, `postáv ${r.min}`); for (const l of ['ultra', 'high', 'medium', 'low']) assert.match(r.text, new RegExp(`les \\| ${l} `)); assert.ok(r.undo && r.same && r.clean, JSON.stringify([r.undo, r.same, r.clean])); assert.equal(r.stop, 'Test sa nedokončil');
  await p.setViewportSize(size); await start(p, { zone: 'mesto', step: 20 });
});
await check('stlačenie povrchov prebehne bez chyby karty', async () => { await ctx.unroute(/\.webp$/); const r = await p.evaluate(async () => { const g = odotia, P = g.skins.packer, had = !!P.F; P.queue.length = 0; g.setQuality('medium'); await Promise.race([g.ready, new Promise((r) => setTimeout(r, 12000))]); let n = 0; while (n < 4 && P.tick()) n++; P.queue.length = 0; return { had, now: !!P.F, n, err: g.renderer.getContext().getError() }; }); assert.equal(r.err, 0); assert.equal(r.had, r.now); if (r.had) assert.ok(r.n > 0); });
await check('opakované striedanie krajov nenecháva v pamäti staré postavy, povrchy ani tvary', async () => {
  await start(p, { zone: 'mesto', step: 30 }); const r = await p.evaluate(async () => {
    const g = odotia, { RIGS } = await import('/src/render/rig.js'), kola = []; for (let k = 0; k < 3; k++) { for (const z of ['pyramida', 'podsvetie', 'tunel', 'kaplnka']) { g.setZone(z); for (let i = 0; i < 4; i++) g.advance(1 / 30); while (g.dialogue.active) g.dialogue.next(); } await new Promise((r) => setTimeout(r, 300)); kola.push({ postavy: RIGS.size, tvary: g.renderer.info.memory.geometries }); } return kola;
  }); console.log(`     ${JSON.stringify(r)}`); assert.equal(r[2].postavy, r[1].postavy); assert.ok(r[2].tvary <= r[1].tvary, 'na grafickej karte pribúdajú tvary');
});
} else if (part === 'hranice') {
await check('všetky hranice otvoreného sveta sa prejdú peši, bez opony a bez zaseknutia', async () => {
  const r = await p.evaluate(async () => {
    const g = odotia, was = g.quality, cakaj = (t) => new Promise((q) => { setTimeout(q, t); }), V = g.ext.svet, von = []; g.setQuality('high'); await g.ready; g.quests.step = g.data.quests.main.findIndex((q) => q.id === 'p_retaze'); g.flags.po_pribehu = true; g.noRender = true;
    const ticho = () => { for (let i = 0; i < 80 && g.dialogue.active; i++) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance(); }, krok = () => { ticho(); g.hero.hp = g.hero.maxHp; for (const c of g.combat.chars) if (c.team === 'enemy') c.active = false; const t = performance.now(); g.advance(1 / 60); return performance.now() - t; };
    for (const [z, kam] of [['hrad', 'les'], ['les', 'baziny'], ['baziny', 'pust'], ['pust', 'les'], ['les', 'mesto'], ['mesto', 'pristav'], ['hrad', 'gladiotia'], ['gladiotia', 'mraz'], ['pust', 'bezmena']]) {
      if (g.zone.id !== z) { g.setZone(z); await g.ready; } const s = V.spoje.find((q) => (q.a === z && q.b === kam) || (q.b === z && q.a === kam)), body = s.chodniky[0].map((b) => [b[0], b[1]]); if (s.b === z) body.reverse(); ticho(); g.state = 'play'; const p0 = V.doKraja(z, ...body[0]); g.hero.pos.set(p0.x, g.zoneMap.heightAt(p0.x, p0.z), p0.z);
      for (let i = 0; i < 1500 && !(V.sused?.cely && V.sused.id === kam); i++) { krok(); await cakaj(1); } const skoky = V.skoky ?? 0; let m = 0, i = 0, n = 0; const sucasna = [];
      while (i < body.length && n++ < 1500) { const q = V.doKraja(g.zone.id, ...body[i]), dx = q.x - g.hero.pos.x, dz = q.z - g.hero.pos.z; if (Math.hypot(dx, dz) < 1.3) { i++; continue; } g.camYaw = Math.atan2(dx, dz); g.input.stick = { x: 0, y: -1, on: true }; const co = V.vnutro ? 'obyvatelia' : V.praca ? 'stavba' : 'chôdza', t = krok(); if (t > 50) sucasna.push(`${Math.round(t)} ms ${co} ${g.zone.id} ${n}`); m = Math.max(m, t); if (n % 5 === 0) await cakaj(1); }
      for (let k = 0; k < 90; k++) m = Math.max(m, krok()); g.input.stick = { x: 0, y: 0, on: false }; von.push({ z, kam, tu: g.zone.id, dosiel: i === body.length, opona: (V.skoky ?? 0) - skoky, naj: Math.round(m), nad50: sucasna });
    }
    g.noRender = false; g.setQuality(was); await g.ready; return von;
  });
  console.log(`     ${r.map((x) => `${x.z}→${x.kam} ${x.naj} ms`).join(', ')}`); for (const x of r) { assert.ok(x.dosiel && x.tu === x.kam, `${x.z}→${x.kam}: ${JSON.stringify(x)}`); assert.equal(x.opona, 0, `${x.z}→${x.kam}: objavila sa opona`); assert.ok(x.naj < 200 && x.nad50.length <= 3, `${x.z}→${x.kam}: najdlhšia snímka ${x.naj} ms (${x.nad50.join(', ')})`); } // zaneprázdnený stroj občas zdrží jednu snímku, zaseknutie na pol sekundy je chyba
});
await p.goto('about:blank'); // hra na pozadí by administráciu iba spomaľovala
await check('do administrácie sa dostane iba povolený účet Google', () => vstup(browser, url, TINY));
await check('administrácia skúša hru oddelene od uložených hier, mení rozhranie aj čísla', () => nastroje(browser, url, TINY));
} else if (part === 'pribeh') {
await check('do každého domu sa dá vojsť, poobzerať sa a vyjsť', async () => { const r = await p.evaluate(domy); assert.ok(r.n >= 81, `iba ${r.n} domov`); assert.deepEqual(r.zle, []); await start(p, { zone: 'mesto', step: 20 }); });
for (const [path, koniec, preskoc, repliky] of [['spolu', 'GOOD_ENDING', false, 25], ['domov', 'SHADOW_ENDING', true, 24]]) await check(`Najvyšší rád: ${koniec}, ${preskoc ? 'preskočená' : 'dopočúvaná'} scéna, záverečná obrazovka a hra po príbehu`, async () => { await start(p, { hero: 'mussuh', zone: 'mesto', step: 20 }); const r = await p.evaluate(rad, { path, preskoc }); assert.deepEqual(r, { roh: [100, 100], zona: 'rad', sedia: 9, repliky, ulozena: 'ticho', eye: true, lieta: true, ruky: 4, stav: 'end', koniec, vstup: true, osud: true, tlacidlo: false, potom: 'pristav', epilog: koniec }); });
await check('Najvyšší rád: za iného hrdinu a po obeti sa nekoná', async () => { for (const [hero, path] of [['belle', 'spolu'], ['mussuh', 'straz']]) { await start(p, { hero, zone: 'mesto', step: 20 }); assert.deepEqual(await p.evaluate((path) => { odotia.finish({ won: true, path }); return [odotia.state, odotia.zone.id]; }, path), ['end', 'mesto']); } await start(p, { zone: 'mesto', step: 20 }); });
} else {
await start(p, { zone: 'mesto', step: 20 });
await check('odchod z karty uloží aj rozrobený postup', async () => {
  await p.evaluate(() => { odotia.quests.busy = false; odotia.save(); odotia.bag.coins += 7; odotia.state = 'play'; }); const was = (await kept(p)).bag.coins; await hide(p, true); assert.equal((await kept(p)).bag.coins, was + 7); assert.equal(await p.evaluate(() => odotia.state), 'pause'); await hide(p, false); await p.evaluate(() => odotia.resume());
});
await check('počas rozhovoru sa neukladá polovica udalosti', async () => { const r = await p.evaluate(() => { const g = odotia; g.dialogue.play(Object.keys(g.data.dialogues)[0]); const calm = g.calm; for (let i = 0; i < 80 && g.dialogue.active; i++) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance(); return calm; }); assert.equal(r, false); });
await check('druhá karta neprepíše novší postup a hráč si vyberie', async () => {
  await p.evaluate(() => { odotia.quests.busy = false; odotia.save(); }); const q = await open(); await start(q, { zone: 'hrad', step: 30 }); await q.evaluate(() => { odotia.quests.busy = false; odotia.save(); }); assert.equal((await kept(q)).step, 30);
  await p.evaluate(() => { odotia.toasts = 0; odotia.save(); }); assert.equal((await kept(p)).step, 30, 'staršia karta prepísala novší postup'); await p.evaluate(() => { odotia.state = 'play'; odotia.pause(); }); assert.match(await p.locator('.newver').innerText(), /v inej karte/); await p.locator('[data-a=mine]').click(); assert.equal((await kept(p)).step, 20); assert.equal(await p.locator('.newver').count(), 0); await p.evaluate(() => odotia.resume()); await q.close({ runBeforeUnload: false });
});
await check('pauza ukáže meranie plynulosti', async () => {
  const r = await p.evaluate(() => { const g = odotia, m = g.meter; m.clear(0); g.state = 'play'; let t = g.last ?? 0; for (let i = 0; i < 4; i++) g.frame((t += 17)); const live = m.n; for (let i = 0; i < 200; i++) m.frame(33.4, 20, 9, true); g.pause(); document.querySelector('[data-s=grafika]').click(); const text = document.querySelector('.setbody').innerText; g.resume(); return { live, text, err: g.renderer.getContext().getError() }; });
  assert.ok(r.live >= 2, `snímok ${r.live}`); assert.match(r.text, /Plynulosť[^]*Brzdí procesor[^]*30 z 60/); assert.equal(r.err, 0);
});
await check('plné úložisko hráča hneď upozorní', async () => { const r = await p.evaluate(() => { const f = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('plné'); }; toasts.length = 0; odotia.save(); odotia.save(); Storage.prototype.setItem = f; const l = [...toasts]; odotia.save(); return [l, odotia.unsaved]; }); assert.deepEqual(r, [['Postup sa nedá uložiť'], null]); });
await check('dáma: stávka sa odloží, partia prežije nové načítanie a výhra ju vyplatí', async () => {
  await start(p, { zone: 'pristav', step: 999, flags: { oliver_hotovo: true }, life: { epilog: 'GOOD_ENDING' } }); await p.evaluate(UL2.pomoc); assert.deepEqual(await p.evaluate(UL2.zacni), { klavesy: [25, 27], mince: 10, zostala: true, stav: 'play' }); const s = await kept(p); assert.ok(s.life.dama.hra); await start(p, s); await p.evaluate(UL2.pomoc); assert.deepEqual(await p.evaluate(UL2.dohraj), { pred: [10, 50, true], skok: 1, vyhra: true, mince: 110, uloha: 'done', ihla: true });
});
await check('výpadok siete pri štarte sa ohlási a nový pokus hru spustí', () => vypadok(browser, url, TINY));
await check('chyba pri prechode ponúkne načítanie uloženej hry a nič nepokazí', () => prechod(browser, url, TINY, start));
await check('zbor, lávka, syry, mier s obrami a Hrungarov roh sa dajú dokončiť', async () => {
  await start(p, { zone: 'mesto', step: 30 }); await p.evaluate(UL2.pomoc); assert.deepEqual(await p.evaluate(UL2.kraje), { zbor: 'return', znacka: 'Opraviť lávku', lavka: 'return', ostala: true, syry: 'return', mier: true, roh: 'Položiť Hrungarov roh', odkaz: 'return' }); await start(p, { zone: 'mesto', step: 20 });
});
}
await check('v konzole nie je žiadna chyba', async () => assert.deepEqual(bad, []));
console.log(`Spolu ${((Date.now() - t0) / 1000).toFixed(0)} s`); await browser.close(); await server.close(); process.exit();
