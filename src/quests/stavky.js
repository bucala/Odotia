/** Stávky u pána Gelerta: čisté počítanie bez grafiky, aby sa dalo skúšať samo. */
import dama from '../data/dama.json' with { type: 'json' };
import { GELERT, HRAC, REMIZA, novaPartia, platna } from './dama.js';

const SUR = { ruda: ['kilo rudy', 'kilá rudy', 'kíl rudy'], byliny: ['kilo bylín', 'kilá bylín', 'kíl bylín'], mince: ['minca', 'mince', 'mincí'] };
/** Stávka slovom: „25 mincí“, „2 kilá rudy“, „čaj“. */
export const slovom = (s) => (!s ? 'čaj' : `${s.n} ${SUR[s.druh][s.n === 1 ? 0 : s.n < 5 ? 1 : 2]}`);
const ma = (bag, druh) => (druh === 'mince' ? bag.coins : bag.mat[druh] ?? 0), pridaj = (bag, druh, n) => { if (druh === 'mince') bag.coins += n; else bag.mat[druh] = (bag.mat[druh] ?? 0) + n; };
/** Čo môže hrdina položiť na stôl. Výbava ani predmety úloh sa stávkovať nedajú a na dlh sa nehrá. */
export function stavky(bag, D, cfg = dama.stavky) {
  const prva = !D.partie, L = cfg.mince.map((n) => ({ druh: 'mince', n })); if (prva || !cfg.surovinyIbaPrva) for (const [druh, N] of Object.entries(cfg.suroviny)) for (const n of N) L.push({ druh, n });
  const M = L.filter((s) => ma(bag, s.druh) >= s.n); return M.length || (cfg.cajIbaPrva && !prva) ? M : [null];
}
/** Začiatok partie: stávka sa odloží zo stola hneď, aby sa nedala minúť inde, a uloží sa aj s doskou. */
export function zacni(bag, D, stavka, uroven) {
  if (D.hra || !dama.urovne.some((u) => u.id === uroven)) return false; if (stavka) { if (!Object.hasOwn(SUR, stavka.druh) || !(stavka.n > 0) || ma(bag, stavka.druh) < stavka.n) return false; pridaj(bag, stavka.druh, -stavka.n); }
  D.stavka = stavka ? { druh: stavka.druh, n: stavka.n } : null; D.uroven = uroven; D.partie = (D.partie ?? 0) + 1; D.hra = novaPartia(D.zacina ?? HRAC); return true;
}
/** Koniec partie: výhra vráti stávku a Gelertov rovnaký vklad, remíza iba stávku. */
export function skonci(bag, D, kto) {
  const s = D.stavka; if (s && kto === HRAC) pridaj(bag, s.druh, s.n * 2); if (s && kto === REMIZA) pridaj(bag, s.druh, s.n); if (kto === HRAC) D.vyhry = (D.vyhry ?? 0) + 1; D.zacina = (D.zacina ?? HRAC) === HRAC ? GELERT : HRAC; delete D.hra; delete D.stavka; return s ?? null;
}
/** Uložená partia, ktorá sa už nedá dohrať, vráti hráčovi stávku. */
export function over(bag, D) { if (!D.hra || platna(D.hra)) return true; if (D.stavka) pridaj(bag, D.stavka.druh, D.stavka.n); delete D.hra; delete D.stavka; return false; }
