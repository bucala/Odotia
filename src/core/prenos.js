import { zaPribehom } from './epilog.js';

/** Prenos rozohranej hry medzi verziami. Po aktualizácii môže byť úloha premenovaná, zrušená alebo presunutá, hráč však nikdy nesmie prísť o postup. */
const own = (o, k) => Object.hasOwn(o ?? {}, k);
/** Premenovanie môže prejsť viacerými verziami za sebou; null znamená zrušené. */
const now = (map, id) => { for (let i = 0; i < 20 && own(map, id); i++) id = map[id]; return id; };

/** Finále svadbou: iba ak hrá Belle alebo Gadin. */
const WEDDING = new Set(['s_ulicka', 's_slub']);
/** Úpravy uloženej hry medzi verziami: krok 2 prerobí hru z verzie 1 na verziu 2. Môže vrátiť vetu pre hráča. */
export const STEPS = {
  /** Mussuh už nemá lásku ani svadbu. Kto na nej stál alebo ju už dohral, pokračuje pred finále. */
  2(s) {
    if (s.hero !== 'mussuh') return null; const back = s.back, wed = s.zone === 'svadba' || WEDDING.has(s.quest);
    if (wed && back) { for (const k of Object.keys(s)) if (k !== 'v') delete s[k]; Object.assign(s, back); delete s.back; } else if (wed) Object.assign(s, { zone: 'ticho', quest: 'f_tmar', pos: [0, 14, 180] });
    for (const q of [s, s.back]) { if (q?.life) delete q.life.love; for (const f of ['pusa', 'usmev', 'ano', 'ano_torta']) if (q?.flags) delete q.flags[f]; } return wed ? 'Svadba je iba pre Belle a Gadina, pokračuješ pred finále' : null;
  },
  /** Kapela má sedem zastávok namiesto štyroch. Katov dom sa presťahoval na hrad: kto je v pivnici a na hrad ešte nesmie, počká na námestí. Zachránená rodina škriatkov už býva vo Fusalovom hrbole. Stav pred finále si drží vlastnú verziu a prenesie sa, až keď sa z neho pokračuje. */
  4(s, { quests }) {
    const K = s.life?.kapela, at = (id) => quests.main.findIndex((q) => q.id === id), i = at(s.quest); if (K) K.i = [0, 1, 3, 6][K.i] ?? 0; if (s.side?.s_fusal?.state === 'done') s.flags = { ...s.flags, fusal_doma: true };
    if (s.zone !== 'pivnica' || (i < 0 ? s.done ?? [] : quests.main.slice(0, i).map((q) => q.id)).includes('l_cesta')) return null; Object.assign(s, { zone: 'mesto', pos: [0, 4, 180] }); return 'Katov dom sa presťahoval na hrad, úloha ostala otvorená';
  },
  /** Premenu na draka má Mussuh až po páde Bistuska. Kto je ďalej, tomu ostane; ostatní dostanú Hnev lesa. Kto už raz dohral príbeh, draka si pamätá. */
  8(s, { quests }) {
    let told = null; for (const q of [s, s.back]) {
      if (!q) continue; const at = (id) => quests.main.findIndex((x) => x.id === id), i = at(q.quest), ma = !!q.life?.epilog || !!q.life?.plus || (i >= 0 ? i : q.step ?? 0) > at('m19'), B = q.bag; if (ma && !q.life?.plus) q.flags = { ...q.flags, drak: true };
      if (q.hero !== 'mussuh' || !B) continue; const I = Array.isArray(B.items) ? B.items : [], mal = I.includes('m_k_drak'); if (ma) { B.items = [...new Set([...I, 'm_k_drak'])]; if (B.on && !B.on.spell) B.on.spell = 'm_k_drak'; continue; }
      if (mal) B.items = I.filter((x) => x !== 'm_k_drak'); if (B.on?.spell === 'm_k_drak') B.on.spell = 'm_k_les'; if (mal && q === s) told = 'Mussuh si na draka spomenie až neskôr, zatiaľ má Hnev lesa';
    } return told;
  },
};

/** Vráti { save, note } pripravené na spustenie, { newer: true } pre hru z novšej verzie, alebo null, ak niet v čom pokračovať. `note` je veta pre hráča, keď sa jeho miesto v príbehu zmenilo. */
export function transfer(from, { characters, zones, quests, upgrades, zmeny }, steps = STEPS) {
  if (!from) return null; const V = zmeny.verzia, main = quests.main; if ((from.v ?? 1) > V) return { newer: true }; if (!characters[from.hero]) return null;
  const s = structuredClone(from), index = (id) => main.findIndex((q) => q.id === id); let told = null; for (let v = s.v ?? 1; v < V; v++) told = steps[v + 1]?.(s, { quests }) ?? told; s.v = V;
  const po = !!s.life?.epilog && s.quest === undefined; // hra po príbehu: hlavnú úlohu nemá, alebo na ňu ešte len čaká
  let i = po ? (s.flags?.oliver_hotovo ? main.length : zaPribehom(main)) : index(now(zmeny.ulohy, s.quest ?? `m${s.step + 1}`)), moved = false;
  if (i < 0) {
    if (s.back) return transfer(s.back, { characters, zones, quests, upgrades, zmeny }, steps); // po finále sa pokračuje stavom pred ním
    const last = Math.max(-1, ...(Array.isArray(s.done) ? s.done : []).map((id) => index(now(zmeny.ulohy, id)))); // zrušená úloha: pokračuje sa za poslednou splnenou
    i = last >= 0 ? last + 1 : s.quest === undefined ? -1 : Math.min(s.step, main.length - 1); if (i < 0 || i >= main.length || (main[i].needs && s.quest === undefined)) return null; moved = true; // za koniec príbehu sa ide iba cez epilóg
  }
  s.step = i; if (po) { s.done = main.slice(0, i).map((q) => q.id); delete s.quest; } else s.quest = main[i].id; const zone = now(zmeny.oblasti, s.zone ?? 'mesto'), lost = !zones[zone]; if (zone !== s.zone) delete s.pos; s.zone = zone; if (moved || lost) { s.zone = po ? 'mesto' : main[i].zone; delete s.pos; }
  const side = {}; for (const [id, q] of Object.entries(s.side ?? {})) {
    const k = now(zmeny.vedlajsie, id), Q = quests.side.find((x) => x.id === k); if (!Q || !q || side[k]) continue; const o = Q.objective; side[k] = q; if (q.state !== 'active') continue; if (o.type === 'escort') { q.free ??= []; q.out ??= []; }
    if (o.type === 'flag') { if (s.flags?.[o.flag]) q.state = 'return'; continue; } // nazbierané veci ešte nie sú splnená úloha
    const need = o.type === 'kill' ? o.groups.reduce((n, g) => n + (Object.values(zones).find((z) => z.groups[g])?.groups[g].length ?? 0), 0) : o.count ?? 1; if (q.n >= need) q.state = 'return'; // cieľ sa zmenšil a je už splnený
  } s.side = side;
  if (s.prog?.up) for (const [id, n] of Object.entries(s.prog.up)) { const max = upgrades.tree.find((u) => u.id === id)?.max ?? 0; if (n > max) { s.prog.points = (s.prog.points ?? 0) + n - max; if (max) s.prog.up[id] = max; else delete s.prog.up[id]; } } // body zo zrušeného vylepšenia sa vrátia
  return { save: s, note: told ?? (moved ? 'Príbeh sa zmenil, pokračuješ ďalšou úlohou' : lost ? 'Kraj sa zmenil, pokračuješ na inom mieste' : null) };
}
