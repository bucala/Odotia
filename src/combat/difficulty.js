/** Nepriatelia silnejú podľa postupu v hlavnom príbehu. Všetky čísla sú v data/difficulty.json. */
const at = ([a, b], t) => a + (b - a) * t;

export function scaling(cfg, step, total, boss) {
  const t = Math.min(1, Math.max(0, step / Math.max(1, total - 1))); return Object.fromEntries(Object.entries(boss ? cfg.boss : cfg.enemy).map(([k, v]) => [k, at(v, t)]));
}

/** Definícia nepriateľa pre daný krok: neskoré schopnosti sa odomykajú poľom `from`. */
export function tuned(def, step, stepOf) {
  const list = Object.entries(def.abilities); if (!list.some(([, a]) => a.from)) return def; return { ...def, abilities: Object.fromEntries(list.filter(([, a]) => !a.from || step >= stepOf(a.from))) };
}

/** Veterán: každý N-tý vojak od daného úseku príbehu. */
export function elite(def, cfg) { const e = cfg.elite; return { ...def, elite: true, name: `${e.name}: ${def.name}`, xp: Math.round(def.xp * e.xp) }; }
