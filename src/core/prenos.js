/** Prenos rozohranej hry medzi verziami. Po aktualizácii môže byť úloha premenovaná, zrušená alebo presunutá, hráč však nikdy nesmie prísť o postup. */
const own = (o, k) => Object.hasOwn(o ?? {}, k);
/** Premenovanie môže prejsť viacerými verziami za sebou; null znamená zrušené. */
const now = (map, id) => { for (let i = 0; i < 20 && own(map, id); i++) id = map[id]; return id; };

/** Úpravy tvaru uloženej hry, ak by sa raz zmenil: { 2: (s) => { … } } prerobí hru z verzie 1 na verziu 2. */
export const STEPS = {};

/** Vráti { save, note } pripravené na spustenie, { newer: true } pre hru z novšej verzie, alebo null, ak niet v čom pokračovať. `note` je veta pre hráča, keď sa jeho miesto v príbehu zmenilo. */
export function transfer(from, { characters, zones, quests, upgrades, zmeny }, steps = STEPS) {
  if (!from) return null; const V = zmeny.verzia, main = quests.main; if ((from.v ?? 1) > V) return { newer: true }; if (!characters[from.hero]) return null;
  const s = structuredClone(from), index = (id) => main.findIndex((q) => q.id === id); for (let v = s.v ?? 1; v < V; v++) steps[v + 1]?.(s); s.v = V;
  let i = index(now(zmeny.ulohy, s.quest ?? `m${s.step + 1}`)), moved = false;
  if (i < 0) {
    if (s.back) return transfer(s.back, { characters, zones, quests, upgrades, zmeny }, steps); // po finále sa pokračuje stavom pred ním
    const last = Math.max(-1, ...(Array.isArray(s.done) ? s.done : []).map((id) => index(now(zmeny.ulohy, id)))); // zrušená úloha: pokračuje sa za poslednou splnenou
    i = last >= 0 ? last + 1 : s.quest === undefined ? -1 : Math.min(s.step, main.length - 1); if (i < 0 || i >= main.length) return null; moved = true;
  }
  s.step = i; s.quest = main[i].id; const zone = now(zmeny.oblasti, s.zone ?? 'mesto'), lost = !zones[zone]; if (zone !== s.zone) delete s.pos; s.zone = zone; if (moved || lost) { s.zone = main[i].zone; delete s.pos; }
  const side = {}; for (const [id, q] of Object.entries(s.side ?? {})) {
    const k = now(zmeny.vedlajsie, id), Q = quests.side.find((x) => x.id === k); if (!Q || !q || side[k]) continue; const o = Q.objective; side[k] = q; if (q.state !== 'active') continue; if (o.type === 'escort') { q.free ??= []; q.out ??= []; }
    const need = o.type === 'kill' ? o.groups.reduce((n, g) => n + (Object.values(zones).find((z) => z.groups[g])?.groups[g].length ?? 0), 0) : o.count ?? 1; if (q.n >= need) q.state = 'return'; // cieľ sa zmenšil a je už splnený
  } s.side = side;
  if (s.prog?.up) for (const [id, n] of Object.entries(s.prog.up)) { const max = upgrades.tree.find((u) => u.id === id)?.max ?? 0; if (n > max) { s.prog.points = (s.prog.points ?? 0) + n - max; if (max) s.prog.up[id] = max; else delete s.prog.up[id]; } } // body zo zrušeného vylepšenia sa vrátia
  return { save: s, note: moved ? 'Príbeh sa zmenil, pokračuješ ďalšou úlohou' : lost ? 'Kraj sa zmenil, pokračuješ na inom mieste' : null };
}
