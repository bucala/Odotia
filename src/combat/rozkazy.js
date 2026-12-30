import { dist2 } from '../core/math.js';

/** Rozkazy družine. `far` ako ďaleko od hrdinu smú bojovať, `okruh` násobí dosah pozornosti, `pri` drží spoločníka pri hrdinovi, `low` kedy sa začne brániť. */
export const ROZKAZY = {
  volne: { nazov: 'Voľne', popis: 'Každý bojuje, ako vie najlepšie.', far: 20, okruh: 1, low: 0.45 },
  utoc: { nazov: 'Útoč', popis: 'Všetci idú na nepriateľa, ktorého si zasiahol naposledy.', far: 30, okruh: 1.5, low: 0.25, cielom: true },
  bran: { nazov: 'Bráň', popis: 'Družina stráži teba a skôr použije obranu.', far: 16, okruh: 0.5, low: 0.8, brani: true },
  pri: { nazov: 'Pri mne', popis: 'Družina ide tesne za tebou a bojuje, iba keď je nepriateľ na dosah.', far: 9, okruh: 0.45, low: 0.45, pri: 5 },
};
export const PORADIE = Object.keys(ROZKAZY);
export const dalsiRozkaz = (r) => PORADIE[(PORADIE.indexOf(r) + 1) % PORADIE.length];

/** Na koho spoločník zaútočí. Spoločník `c`, hrdina `h`, boj `w`, rozkaz `R`. */
export function vyber(c, h, w, R) {
  const cfg = c.def.ai; let target = null, best = Infinity;
  for (const e of w.foes(c)) {
    if (!e.ai.awake || e.mier) continue; const d = dist2(c.pos, e.pos), dh = dist2(h.pos, e.pos); if (dh > cfg.engageRange * R.okruh) continue;
    let s = cfg.role === 'tank' ? dh : d + (e === w.focus ? -8 : 0); if (R.cielom && e === w.focus) s -= 60; if (R.brani) s = dh - (e.ai.target === h ? 6 : 0);
    if (s < best) { best = s; target = e; }
  }
  return target;
}
