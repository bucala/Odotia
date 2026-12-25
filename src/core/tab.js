/** Krčma: pivo sa platí na štyri splátky, prvá hneď. Kto má na doske tri pivá, musí najprv niečo splatiť. */
export const PINT = {
  part: (t) => t.price / t.parts, credit: (t) => t.price - t.price / t.parts, full: (tab, t) => tab.debt >= t.limit * PINT.credit(t),
  can: (tab, t, coins) => tab.debt + PINT.credit(t) <= t.limit * PINT.credit(t) && coins >= PINT.part(t),
  drink: (tab, t) => { tab.debt += PINT.credit(t); tab.n++; return PINT.part(t); }, pay: (tab, t, coins) => { const n = Math.min(tab.debt, PINT.part(t), coins); tab.debt -= n; return n; },
};
