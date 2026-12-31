/** Poruchy v skutočnej stránke. Každá má vlastný kontext, aby sa jej chyby v konzole a uložená hra nemiešali s ostatnými skúškami. */
import assert from 'node:assert/strict';

const menu = (p) => p.waitForFunction(() => window.odotia?.state === 'menu', null, { timeout: 180000 });
const stranka = async (browser, povrch) => { const c = await browser.newContext({ viewport: { width: 640, height: 360 } }); await c.route(/\.webp$/, (r) => r.fulfill({ contentType: 'image/webp', body: povrch })); return [c, await c.newPage()]; };

/** Pri štarte vypadne súbor s postavami; po návrate siete stačí tlačidlo. */
export async function vypadok(browser, url, povrch) {
  const [c, p] = await stranka(browser, povrch); let zle = true; await c.route(/humans\.bin/, (r) => (zle && r.request().resourceType() === 'fetch' ? r.abort() : r.continue())); await p.goto(url); const b = p.getByRole('button', { name: 'Skúsiť znova' }); await b.waitFor({ timeout: 180000 });
  assert.match(await p.locator('#load').innerText(), /pripojenie na internet/i); await b.click(); await p.waitForFunction(() => document.getElementById('load').textContent.startsWith('Otváram')); await b.waitFor({ timeout: 180000 }); zle = false; await b.click(); await menu(p); await p.waitForFunction(() => document.getElementById('fade').classList.contains('off')); await c.close();
}

/** Oblasť sa počas prechodu nepostaví; po načítaní sa pokračuje od uloženia. */
export async function prechod(browser, url, povrch, start) {
  const [c, p] = await stranka(browser, povrch); await p.goto(url); await menu(p); await start(p, { zone: 'mesto', step: 20 }); const ulozene = () => p.evaluate(() => { const { zone, step, bag } = JSON.parse(localStorage['odotia-hraci-v1']).list[0].save; return [zone, step, bag.coins]; });
  const pred = await p.evaluate(() => { const g = odotia; g.quests.busy = false; g.save(); g.bag.coins += 7; g.state = 'play'; Object.defineProperty(g.data.zones.les, 'environment', { get() { throw new Error('skúška'); } }); g.travel('les'); return [g.zone.id, g.quests.step, g.bag.coins - 7]; });
  const b = p.getByRole('button', { name: 'Načítať znova' }); await b.waitFor(); assert.match(await p.locator('#load').innerText(), /posledného uloženia/i);
  assert.deepEqual(await p.evaluate(() => { odotia.keep(); odotia.frame(performance.now()); return [odotia.calm, odotia.errors.list.map((x) => x.text)]; }), [false, ['Error: skúška']]); assert.deepEqual(await ulozene(), pred, 'polovičný stav sa nesmie uložiť');
  await p.evaluate(() => { localStorage['odotia-nastavenia'] = JSON.stringify({ ...JSON.parse(localStorage['odotia-nastavenia'] ?? '{}'), quality: 'low' }); }); // bez grafickej karty by nové načítanie vo vysokej kvalite trvalo dlhšie než limit
  await Promise.all([p.waitForEvent('load'), b.click()]); await menu(p); assert.deepEqual(await ulozene(), pred); await p.evaluate(() => { odotia.fast = true; odotia.continueGame(); }); await p.waitForFunction(() => odotia.state === 'play' && odotia.zone.id === 'mesto' && document.getElementById('fade').classList.contains('off')); await c.close();
}
