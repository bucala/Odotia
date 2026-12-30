import V from '../data/voda.json' with { type: 'json' };

/** Pravidlá hlbokej vody a letu nad morom. Nepoznajú grafiku ani ovládanie. */
export const VODA = V;
/** Ako hlboko je hrdina ponorený, keď pláva: voda mu siaha po plecia, bez dychu klesá pod hladinu. */
export const ponor = (vyska, dych) => vyska * (V.plecia + (dych > 0 ? 0 : 0.14));

/** Dych vo vode. `s` je {dych: 0..1}; vráti, koľko z celého zdravia hrdina v tomto kroku stratí. */
export function dychaj(s, vode, dt) {
  if (!vode) { s.dych = Math.min(1, s.dych + dt / V.navrat); return 0; }
  s.dych = Math.max(0, s.dych - dt / V.dych); return s.dych > 0 ? 0 : V.topenie * dt;
}
/** Sila na let nad morom. `d` je vzdialenosť od brehu, `predtym` tá z minulého kroku. Kto sa za polovicou neotočí, tomu krídla povolia; kto sa vracia, vydrží. */
export function let_(s, d, predtym, dt) {
  const L = V.let; if (d <= L.dosah) s.sila = Math.min(1, s.sila + dt / L.oddych); else if (d > L.dosah + L.hranica) s.sila = 0; else if (d >= predtym - 0.6 * dt) s.sila = Math.max(0, s.sila - dt / L.cas);
  return s.sila > 0;
}
