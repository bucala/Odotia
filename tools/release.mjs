/** Zostaví hru do docs/. Súbory verzie, ktorá je práve na webe, ponechá: kto má hru otvorenú, dohrá ju s nimi aj po nasadení novej. */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'vite';

const DIR = 'docs/assets', LIST = 'docs/subory.json', git = (...a) => execFileSync('git', a, { maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'ignore'] });
/** Zoznam súborov nasadenej verzie. Tie, ktoré sama iba dočasne držala, v ňom nie sú, preto sa nehromadia. */
function live() {
  try { return JSON.parse(git('show', `origin/main:${LIST}`)); } catch { /* prvé vydanie so zoznamom */ }
  try { return git('ls-tree', '-r', '--name-only', 'origin/main', `${DIR}/`).toString().trim().split('\n').map((f) => f.slice(DIR.length + 1)); } catch { return []; }
}
rmSync(DIR, { recursive: true, force: true }); await build({ build: { outDir: 'docs', emptyOutDir: false } });
const now = readdirSync(DIR).sort(); writeFileSync(LIST, `${JSON.stringify(now)}\n`); let n = 0;
for (const f of live()) if (!existsSync(`${DIR}/${f}`)) { writeFileSync(`${DIR}/${f}`, git('show', `origin/main:${DIR}/${f}`)); n++; }
console.log(`Nová verzia má ${now.length} súborov, z predošlej ostáva ${n}.`);
