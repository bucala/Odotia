import characters from '../data/characters.json' with { type: 'json' };
import { PLAYABLE, SLOTS } from '../data/index.js';

/** Ladenie hry bez zmeny kódu: rozloženie rozhrania a herné čísla zo súboru `ladenie.json`, ktorý pripravuje administrácia (`admin/`). Prázdny súbor = hra presne podľa údajov v `src/data`.
    Súbor je v `public/` (odtiaľ ho zostavenie skopíruje do `docs/`). Hodnoty sa pri čítaní overia: neznáme sa zahodia, čísla sa udržia v medziach, takže pokazený súbor hru nezastaví. */
const nas = (nazov, min = 0.25, max = 4) => ({ nazov, min, max, krok: 0.05, def: 1, x: true });
export const POLIA = {
  hrdina: { nazov: 'Hrdina', p: { hp: nas('Zdravie'), damage: nas('Poškodenie'), cooldown: nas('Čakanie na schopnosti', 0.1), speed: nas('Rýchlosť pohybu', 0.5, 2), manaRegen: nas('Obnova many a výdrže') } },
  druzina: { nazov: 'Družina', p: { hp: nas('Zdravie'), damage: nas('Poškodenie'), cooldown: nas('Čakanie na schopnosti') } },
  nepriatel: { nazov: 'Nepriatelia', p: { hp: nas('Zdravie', 0.1), damage: nas('Poškodenie', 0), cooldown: nas('Prestávka medzi útokmi'), speed: nas('Rýchlosť pohybu', 0.5, 2) } },
  boss: { nazov: 'Bossovia', p: { hp: nas('Zdravie', 0.1), damage: nas('Poškodenie', 0), cooldown: nas('Prestávka medzi útokmi'), speed: nas('Rýchlosť pohybu', 0.5, 2) } },
  odmeny: { nazov: 'Odmeny', p: { xp: nas('Skúsenosti', 0, 5), mince: nas('Mince od nepriateľov', 0, 5) } },
  kamera: { nazov: 'Kamera', p: { fov: { nazov: 'Zorný uhol (stupne navyše)', min: -15, max: 20, krok: 1, def: 0 }, dialka: { nazov: 'Vzdialenosť na začiatku', min: 3.2, max: 9, krok: 0.1, def: 5.4 } } },
};
/** Časti rozhrania, ktoré sa dajú posunúť a zväčšiť. `od` je bod, od ktorého rastú; vystredené majú posun o polovicu šírky, preto rastú od nuly. */
export const PRVKY = {
  hrdina: { nazov: 'Hrdina a zdravie', css: '.hero', od: '0 0' }, mapa: { nazov: 'Minimapa', css: '.side > .map', od: '100% 0' }, uloha: { nazov: 'Panel úlohy', css: '.side > .quest', od: '100% 0' },
  druzina: { nazov: 'Družina', css: '.team', od: '0 100%' }, schopnosti: { nazov: 'Schopnosti', css: '.actions', od: '100% 100%' }, nastroje: { nazov: 'Horné tlačidlá', css: '.tools', od: '0 0' },
  boss: { nazov: 'Zdravie bossa', css: '.boss', od: '0 0' }, vyzva: { nazov: 'Výzva na akciu', css: '#prompt', od: '0 100%' }, titulky: { nazov: 'Titulky a rozhovory', css: '#sub', od: '0 100%' }, oznam: { nazov: 'Veľké oznamy', css: '#toast', od: '0 0' },
  uskok: { nazov: 'Tlačidlo úskoku', css: '#t-dodge', od: '100% 100%', dotyk: true }, skok: { nazov: 'Tlačidlo skoku', css: '#t-jump', od: '100% 100%', dotyk: true },
};
export const FARBY = { gold: ['Zlatá', '#e2b877'], blue: ['Modrá', '#5db8ff'], hp: ['Zdravie', '#c23b34'], mp: ['Mana', '#2f86e8'], ink: ['Text', '#ecebe6'], pale: ['Nadpisy', '#f3e3c2'] };
export const MEDZE = { x: [-100, 100, 0], y: [-100, 100, 0], s: [0.4, 2.5, 1] }, ZARIADENIA = { pocitac: 'Počítač', dotyk: 'Dotykové zariadenie' }, SCHOPNOST = { damage: 'Poškodenie', cooldown: 'Čakanie', cost: 'Cena' };
const VZOR = Object.fromEntries(PLAYABLE.map((h) => [h, Object.fromEntries(SLOTS.map((s) => [s, Object.fromEntries(Object.keys(SCHOPNOST).filter((k) => characters[h].abilities[s][k] > 0).map((k) => [k, characters[h].abilities[s][k]]))]))]));
const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), cislo = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(b, Math.max(a, v)) * 1000) / 1000 : d), prazdne = (o) => !Object.keys(o).length;
const uloz = (o, k, v) => { if (!prazdne(v)) o[k] = v; };

/** Vráti iba platné hodnoty, ktoré sa líšia od predvolených. */
export function over(vstup) {
  const V = obj(vstup), out = { verzia: 1 }, hra = {}, R = {}, F = {};
  for (const [s, { p }] of Object.entries(POLIA)) { const O = obj(obj(V.hra)[s]), o = {}; for (const [k, P] of Object.entries(p)) { const v = cislo(O[k], P.min, P.max, P.def); if (v !== P.def) o[k] = v; } uloz(hra, s, o); }
  const S = {}; for (const h of PLAYABLE) { const H = {}; for (const s of SLOTS) { const o = {}, O = obj(obj(obj(V.schopnosti)[h])[s]); for (const [k, z] of Object.entries(VZOR[h][s])) { const v = cislo(O[k], z / 5, z * 5, z); if (v !== z) o[k] = v; } uloz(H, s, o); } uloz(S, h, H); }
  for (const z of Object.keys(ZARIADENIA)) { const Z = {}; for (const e of Object.keys(PRVKY)) { const O = obj(obj(obj(V.rozhranie)[z])[e]), o = {}; for (const [k, [a, b, d]] of Object.entries(MEDZE)) { const v = cislo(O[k], a, b, d); if (v !== d) o[k] = v; } if (O.skry === true) o.skry = true; uloz(Z, e, o); } uloz(R, z, Z); }
  for (const [k, [, d]] of Object.entries(FARBY)) { const v = obj(V.farby)[k]; if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) && v.toLowerCase() !== d) F[k] = v.toLowerCase(); }
  uloz(out, 'hra', hra); uloz(out, 'schopnosti', S); uloz(out, 'rozhranie', R); uloz(out, 'farby', F); return out;
}
/** Štýl, ktorý prvky posunie. `translate` a `scale` sa skladajú s vlastným `transform` prvku, nič preto neprepisujú. */
export function styl(L) {
  const out = []; for (const [z, Z] of Object.entries(L.rozhranie ?? {})) for (const [e, o] of Object.entries(Z)) {
    const p = PRVKY[e], r = [`transform-origin: ${p.od}`]; if (o.x || o.y) r.push(`translate: ${o.x ?? 0}vw ${o.y ?? 0}vh`); if (o.s) r.push(`scale: ${o.s}`); if (o.skry) r.push('visibility: hidden !important');
    out.push(`body${z === 'dotyk' ? '.touch' : ':not(.touch)'} ${p.css} { ${r.join('; ')}; }`);
  }
  const F = Object.entries(L.farby ?? {}); if (F.length) out.push(`:root { ${F.map(([k, v]) => `--${k}: ${v}`).join('; ')}; }`); return out.join('\n');
}

let platne = { verzia: 1 };
/** Práve platné ladenie. */
export const ladenie = () => platne;
/** Hodnota poľa, napríklad `lad('hrdina', 'hp')`. */
export const lad = (s, k) => platne.hra?.[s]?.[k] ?? POLIA[s].p[k].def;
/** Vynásobí vlastnosti postavy poľami z danej skupiny. */
export function vynasob(m, s) { const L = platne.hra?.[s]; if (L) for (const k in L) if (typeof m[k] === 'number') m[k] *= L[k]; return m; }
/** Nastaví ladenie. S hrou `g` platí hneď, okrem nepriateľov, ktorí už stoja v kraji. */
export function uplatni(vstup, g) {
  const L = over(vstup); platne = L; for (const h of PLAYABLE) for (const s of SLOTS) Object.assign(characters[h].abilities[s], VZOR[h][s], L.schopnosti?.[h]?.[s]);
  if (typeof document !== 'undefined') { let e = document.getElementById('ladenie'); if (!e) { e = document.createElement('style'); e.id = 'ladenie'; document.head.append(e); } e.textContent = styl(L); }
  if (g?.hero) { if (!g.hero.form) { g.dress2(g.hero); g.hud.buildActions(); } g.applyMods(); } return L;
}
/** Súbor sa číta spolu s ostatnými údajmi hry. Keď chýba alebo sa oneskorí, hra začne s predvolenými hodnotami. */
export async function nacitaj(subor = 'ladenie.json') {
  if (!/^https?:$/.test(location.protocol)) return; try { const r = await fetch(subor, { cache: 'no-cache', signal: AbortSignal.timeout(3000) }); if (r.ok) uplatni(await r.json()); } catch { /* predvolené hodnoty */ }
}
