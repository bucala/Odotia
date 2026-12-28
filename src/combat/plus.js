import dalej from '../data/dalej.json' with { type: 'json' };

/** O koľko sú nepriatelia silnejší v Novej hre+ (`n`) a v arénovej vlne. Mení odovzdané násobky. */
export function zosilni(m, boss, n = 0, vlna = 0) {
  const P = dalej.plus[boss ? 'boss' : 'nepriatel'], A = dalej.arena; if (n) { m.hp *= 1 + P.hp * n; m.damage *= 1 + P.damage * n; if (P.cooldown) m.cooldown *= Math.max(0.7, P.cooldown ** n); }
  if (vlna) { m.hp *= (1 + A.hp * vlna) * (boss ? 0.7 : 0.8); m.damage *= 1 + A.damage * vlna; } return m;
}
/** Zloženie vlny: každá piata privedie súpera, ktorého hrdina v príbehu už porazil. */
export function vlna(n, bolo, r = Math.random) {
  const A = dalej.arena, D = A.druhy.filter(([, od]) => bolo(od)).map(([t]) => t), B = A.bossovia.filter(([, od]) => bolo(od)).map(([t]) => t), boss = n % 5 === 0 && B.length ? B[(n / 5 - 1) % B.length] : null, pocet = boss ? Math.min(4, 1 + Math.floor(n / 10)) : Math.min(A.najviac, A.zaciatok + Math.floor(n * 0.6)), T = D.length ? D : ['vojak'];
  return { boss, ludia: Array.from({ length: pocet }, (_, i) => T[Math.floor(r() * T.length + i) % T.length]) };
}
export function odmena(n) { const O = dalej.arena.odmena; return { mince: O.mince + n * 2 + (n % 5 ? 0 : O.boss), ruda: n % O.ruda ? 0 : 1, byliny: n % O.byliny ? 0 : 1 }; }
