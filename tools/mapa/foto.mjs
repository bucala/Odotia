/** Zábery krajov pre mapu (`npm run mapa`): každú oblasť odfotí zhora v skutočnej hre a krajinu medzi nimi postaví z tých istých povrchov. Iba niektoré: `node tools/mapa/foto.mjs les krajina`. */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const need = createRequire(import.meta.url), load = () => { try { return need('playwright'); } catch { return need(`${execFileSync('npm', ['root', '-g']).toString().trim()}/playwright`); } }, KAM = new URL('../../src/assets/mapa/', import.meta.url), ZOZ = new URL('../../src/data/mapa/snimky.json', import.meta.url), chcem = process.argv.slice(2);
mkdirSync(KAM, { recursive: true }); let M = {}; try { M = JSON.parse(readFileSync(ZOZ)); } catch { /* prvé fotenie */ }
const server = await createServer({ server: { port: 0, hmr: false }, logLevel: 'error' }); await server.listen(); const url = `http://localhost:${server.httpServer.address().port}/`;
const browser = await load().chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let rad = null; async function fotograf() {
  const p = await browser.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', (e) => console.log('CHYBA', e.message)); await p.goto(url); await p.waitForFunction(() => window.odotia?.state === 'menu', null, { timeout: 40000 });
  const vsetko = await p.evaluate(async () => { const F = (window.F = await import('/tools/mapa/fotograf.js')); await F.start(odotia); return F.ZOZNAM; }); rad ??= [['krajina'], ...vsetko.sort((a, b) => b[3] - a[3])].filter(([id]) => !chcem.length || chcem.includes(id));
  for (let u; (u = rad.shift());) { const [id, ...m] = u, t = Date.now(), d = await p.evaluate((u) => (u[0] === 'krajina' ? F.krajina(odotia, 2.2) : F.oblast(odotia, ...u)), u), b = Buffer.from(d.split(',')[1], 'base64'); writeFileSync(new URL(`${id}.webp`, KAM), b); if (m.length) M[id] = m; console.log(id, `${Math.round(b.length / 1024)} kB`, `${((Date.now() - t) / 1000).toFixed(0)} s`); }
}
await Promise.all([fotograf(), fotograf()]); writeFileSync(ZOZ, `${JSON.stringify(M)}\n`); await browser.close(); await server.close(); process.exit(0);
