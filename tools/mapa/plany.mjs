/** Pôdorysy krajov pre kontrolu v testoch: `npm run mapa` (zábery krajov robí foto.mjs). Postaví každú oblasť v skutočnej hre a zapíše múry, stromy, skaly a vodu do src/data/mapa/plany.json. Spusti po každej prestavbe alebo pridaní oblasti. */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { zones } from '../../src/data/index.js';
import { dolezite } from '../../src/ui/mapa/kraj.js';

const need = createRequire(import.meta.url), load = () => { try { return need('playwright'); } catch { return need(`${execFileSync('npm', ['root', '-g']).toString().trim()}/playwright`); } };
const server = await createServer({ server: { port: 0, hmr: false }, logLevel: 'error' }); await server.listen();
const browser = await load().chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await browser.newPage({ viewport: { width: 640, height: 360 } });
await p.route(/\.webp$/, (r) => r.fulfill({ contentType: 'image/webp', body: Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvA8AAAAdQwAL2v/+BiOh/AAA=', 'base64') }));
await p.goto(`http://localhost:${server.httpServer.address().port}/`); await p.waitForFunction(() => window.odotia?.state === 'menu', null, { timeout: 40000 });
await p.evaluate(async () => { const g = odotia; g.fast = true; g.setQuality('low'); g.loop = () => {}; await g.begin({ side: {}, flags: {}, hero: 'gadin', zone: 'mesto', step: 20 }); for (let i = 0; i < 80 && g.dialogue.active; i++) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance(); });
const von = {}; for (const z of Object.keys(zones)) { const L = await p.evaluate((z) => { const g = odotia; g.setZone(z); return g.zone.map.statics.map((k) => [k.x, k.z, k.r ?? 0, k.hx ?? 0, k.hz ?? 0, k.rot ?? 0, k.h ?? 0, k.strecha ? 1 : 0]); }, z); von[z] = dolezite(zones[z], L).map((k) => k.map((v) => +(+v).toFixed(1))); console.log(z, von[z].length); }
writeFileSync(new URL('../../src/data/mapa/plany.json', import.meta.url), JSON.stringify(von)); await browser.close(); await server.close(); process.exit(0);
