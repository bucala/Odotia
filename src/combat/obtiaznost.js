import data from '../data/obtiaznost.json' with { type: 'json' };

export const UROVNE = data.urovne;
/** Zvolená obtiažnosť hry. Staršie uložené hry ju nemajú a hrajú sa ďalej tak ako doteraz. */
export const uroven = (life) => (Object.hasOwn(UROVNE, life?.obtiaznost ?? '') ? life.obtiaznost : data.predvolena);
/** Upraví násobky nového nepriateľa. */
export function zmierni(m, id) { const U = UROVNE[id]; m.hp *= U.hp; m.damage *= U.damage; m.cooldown *= U.cooldown; m.skill = Math.min(1, Math.max(0, (m.skill ?? 0) + U.skill)); return m; }
/** Zmena uprostred hry platí hneď: súperom, ktorí už stoja v kraji, ostane rovnaký podiel zdravia. */
export function prepni(g, id) {
  const A = UROVNE[uroven(g.life)], B = UROVNE[id]; g.life.obtiaznost = id; if (!g.combat) return; g.combat.odraz.okno = B.okno;
  for (const c of g.combat.chars) if (c.team === 'enemy') { const k = B.hp / A.hp; c.mods.hp *= k; c.hp *= k; c.maxHp *= k; c.mods.damage *= B.damage / A.damage; c.mods.cooldown *= B.cooldown / A.cooldown; c.mods.skill = Math.min(1, Math.max(0, (c.mods.skill ?? 0) + B.skill - A.skill)); }
}
