import D from '../data/dielna.json' with { type: 'json' };

/** Kováčske úrovne, suroviny a elixíry. Všetko je uložené vo vaku hrdinu. */
export const uroven = (bag, id) => bag.lvl[id] ?? 0;
/** Cena ďalšej úrovne, alebo null, keď je kus na vrchole. */
export const cena = (bag, id) => { const n = uroven(bag, id); return n >= D.max ? null : { coins: D.ceny[n][0], ruda: D.ceny[n][1] }; };
export function vylepsi(bag, id) { const c = cena(bag, id); if (!c || !bag.items.includes(id) || bag.coins < c.coins || bag.mat.ruda < c.ruda) return false; bag.coins -= c.coins; bag.mat.ruda -= c.ruda; bag.lvl[id] = uroven(bag, id) + 1; return true; }
export const bonus = (bag, stat) => Object.entries(bag.on).reduce((v, [slot, id]) => v * (D.zlep[slot]?.[stat] ?? 1) ** uroven(bag, id), 1);
export const smie = (bag, e) => { const E = D.elixiry[e]; return !!E && bag.coins >= E.ceny.coins && bag.mat.byliny >= E.ceny.byliny && (bag.elix[e] ?? 0) < D.najviac; };
export function uvar(bag, e) { if (!smie(bag, e)) return false; const c = D.elixiry[e].ceny; bag.coins -= c.coins; bag.mat.byliny -= c.byliny; bag.elix[e] = (bag.elix[e] ?? 0) + 1; bag.pas ??= e; return true; }
/** Elixír na páse: vybraný, a keď došiel, prvý ďalší, ktorý hrdina má. */
export const naPase = (bag) => (bag.elix[bag.pas] > 0 ? bag.pas : Object.keys(D.elixiry).find((e) => bag.elix[e] > 0) ?? null);
/** Čo z nepriateľa padne. Desatinné číslo je pravdepodobnosť jedného kusu. */
export function korist(def, id, r = Math.random) {
  const t = def.boss ? 'boss' : def.elite ? 'elite' : D.zver.includes(id) ? 'zver' : 'vojak', out = {}; for (const [k, n] of Object.entries(D.korist[t])) { const m = n >= 1 ? n : r() < n ? 1 : 0; if (m) out[k] = m; } return out;
}
export { D as DIELNA };
