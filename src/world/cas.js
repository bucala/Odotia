import cfg from '../data/pocasie.json' with { type: 'json' };

/** Ako je tma: 0 cez deň, 1 v noci, medzi tým súmrak a úsvit. `t` sú sekundy od začiatku hry. */
export function tma(t, c = cfg) { const d = (((t % c.den) + c.den) % c.den) / c.den, [a, b] = c.noc, p = c.prechod, s = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }; return d < (a + b) / 2 ? s((d - a) / p + 0.5) : 1 - s((d - b) / p + 0.5); }
/** Ktorý stav počasia príde: `r` je náhodné číslo od 0 do 1. */
export function stav(kraj, r, c = cfg) { const K = c.kraje[kraj]; if (!K) return 'jasno'; let q = r; for (const [k, v] of Object.entries(K)) if ((q -= v) < 0) return k; return 'jasno'; }
export { cfg as POCASIE };
