import { reached } from '../data/index.js';
import { pocet } from './Dennik.js';
import { Z } from './pokoj.js';

const C = Z.ciny;
/** Čísla, ktoré činy sledujú. Všetko sa číta z uloženej hry, preto sa započíta aj to, čo hráč spravil dávno. */
export const pocty = (g) => ({ tajne: pocet({ flags: g.flags }), vedlajsie: Object.values(g.quests.side).filter((s) => s?.state === 'done').length, ohne: g.life.ohne?.length ?? 0, udalosti: g.life.cesta?.n ?? 0, odmietnute: g.life.sepot?.nie ?? 0, arena: g.life.arena?.rekord ?? 0, utoky: Object.keys(g.life.spolu ?? {}).length });
export const splneny = (c, g, P = pocty(g)) => (c.step ? reached(g.quests.step, c.step) : c.flag ? !!g.flags[c.flag] : P[c.pocet] >= c.n);
/** Farby, ktoré už hráč smie nosiť. */
export const farby = (n) => C.farby.filter(([, , od]) => n >= od);
/** Kniha činov: úspechy uložené v hre, za ne farby odevu. `life.ciny` sú ohlásené činy, `life.farba` zvolený odtieň. */
export class Ciny {
  constructor(game) { this.g = game; this.t = 3; }
  enter() { this.t = 3; }
  /** Farba patrí k vzhľadu hrdinu, preto je aj v jeho kľúči. */
  vzhlad(v) { const f = this.g.life?.farba; return f ? { ...v, key: `${v.key}+${f}`, farba: +f } : v; }
  tick(dt) {
    if ((this.t -= dt) > 0) return; this.t = 2.5; const g = this.g; if (g.fighting || g.dialogue.active || g.bench) return; const M = (g.life.ciny ??= {}), prve = !Object.keys(M).length, P = pocty(g), nove = C.zoznam.filter((c) => !M[c.id] && splneny(c, g, P)); if (!nove.length) return;
    const pred = farby(Object.keys(M).length).length; for (const c of nove) M[c.id] = 1; const n = Object.keys(M).length, L = farby(n); g.audio.play('levelup', null, 0.6); g.hud.toast(prve && nove.length > 1 ? `Splnené činy: ${n}` : nove[0].nazov, C.titul); if (L.length > pred) g.hud.toast(`${L.at(-1)[1]}: v Kronike, zošit Činy`, 'Nová farba odevu'); g.save();
  }
  prefarbi(f) { const g = this.g; if (!farby(Object.keys(g.life.ciny ?? {}).length).some(([x]) => x === f)) return; if (f) g.life.farba = f; else delete g.life.farba; g.redress(); g.audio.play('buff'); g.save(); }
}
