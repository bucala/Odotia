import ZONY from '../data/zones.json' with { type: 'json' };
import { clamp, fbm, lerp, smooth } from '../core/math.js';
import { LM, KRAJE, SVET, chodnikLM, doSveta, mrazivo, odKraja, potokLM, priechod, rovno, vRame, vyskaKde, zaKrajom, zoSveta } from './svet.js';
import { GLADES, HRBOL, LES_PATHS, ROVINA, rimAt } from './forest.js';
import { BOG, CINA, GLAD, PALAC, ICE, PEVNOST, POOLS, PUST, RISA, pathDist } from './paths.js';

/** Tvar celého sveta bez vykresľovania. Každý kraj má svoju výšku, medzi krajmi sa výšky miešajú podľa vzdialenosti, takže susedia stavajú tú istú krajinu a na hranici nie je schod ani škára. */
const O = { x: 0, z: 0 }, O2 = { x: 0, z: 0 };

// ---- les a mráz -------------------------------------------------------------------
/** Výška lesa vo vlastných súradniciach, ktoré sú zároveň svetové. `arena` je dvor bosorky, `chodnik(x, z)` vzdialenosť od starých chodníkov. */
const tvarLesa = (AX, AZ, pd, LX, LZ, MX, MZ) => (x, z) => {
  const R = Math.hypot(x, z), m = Math.hypot(x - MX, z - MZ), l = Math.hypot(x - LX, z - LZ), c = Math.hypot(x + 22, z - 56), calm = smooth(6, 16, c) * smooth(2, 9, pd(x, z)) * 0.8 + 0.2, pr = rovno(x, z);
  let h = (fbm(x * 0.035 + 40, z * 0.035 + 40, 4) - 0.5) * 7 * calm * smooth(24, 40, l); h = lerp(h, 13, smooth(47, 21, m)); h += smooth(24, 50, m) * smooth(80, 40, m) * (fbm(x * 0.1 + 9, z * 0.1 + 9, 3) - 0.5) * 3 * calm; h = lerp(h, 0.35, smooth(23, 14, Math.hypot(x - AX - 2, z - AZ + 2))); h = lerp(h, -3.6, smooth(27, 19, l)); for (const [a, b, q] of Object.values(GLADES)) { const d = Math.hypot(x - a, z - b); if (d < q + 12) h = lerp(h, 0.6, smooth(q + 12, q - 6, d) * 0.85); } { const d = Math.hypot(x - HRBOL[0], z - HRBOL[1]); if (d < ROVINA + 5) h = lerp(h, 0.4, smooth(ROVINA + 5, ROVINA - 2, d) * 0.9); }
  if (pr > 0) h = lerp(h, 0.5 + h * 0.3, pr); const e = rimAt(x, z); if (R > e) h += smooth(e, e + 51, R) * 26 * (0.4 + fbm(x * 0.03 + 70, z * 0.03 + 70, 3)) * (1 - priechod(x, z)); return h;
};
/** Výška Mrazivého kraja v jeho súradniciach. */
const tvarMrazu = (LX, LZ, YX, YZ) => (x, z) => {
  const R = Math.hypot(x, z), l = Math.hypot(x - LX, z - LZ), y = Math.hypot(x - YX, z - YZ + 4), calm = smooth(2, 10, pathDist(x, z, ICE)); let h = (fbm(x * 0.04 + 60, z * 0.04 + 60, 4) - 0.45) * 8 * (0.15 + calm * 0.85); h = lerp(h, -0.4, smooth(25, 17, l)); h = lerp(h, 0.6, smooth(21, 13, y));
  if (z > 60) { doSveta('mraz', x, z, O2); const pr = rovno(O2.x, O2.z); if (pr > 0) h = lerp(h, 0.5 + h * 0.3, pr); if (R > 80) h += smooth(80, 135, R) * 42 * (0.45 + fbm(x * 0.03 + 11, z * 0.03 + 11, 3)) * (1 - priechod(O2.x, O2.z)); return h; }
  return h + smooth(80, 135, R) * 42 * (0.45 + fbm(x * 0.03 + 11, z * 0.03 + 11, 3));
};
export const LES = { jazero: [52, 0], hora: [-46, -42] }, MRAZ = { jazero: [24, 4], brloh: [-12, -50] };
const brazda = (h, X, Z) => { const d = potokLM(X, Z); return d < 5 ? h - 0.75 * smooth(4.2, 1.6, d) : h; };
const mrazVyska = tvarMrazu(...MRAZ.jazero, ...MRAZ.brloh), lesH = tvarLesa(ZONY.les.witch.arena[0], ZONY.les.witch.arena[1], (x, z) => pathDist(x, z, LES_PATHS), ...LES.jazero, ...LES.hora);
/** Les a mráz spolu: od okraja lesa sa plynule mení na tvar mrazu. */
function lesMraz(x, z) { const k = mrazivo(x); if (!k) return x > -110 ? lesH(x, z) : brazda(lesH(x, z), x, z); zoSveta('mraz', x, z, O); const b = mrazVyska(O.x, O.z); return brazda(k < 1 ? lerp(lesH(x, z), b, k) : b, x, z); }

// ---- ostatné kraje vo vlastných súradniciach -------------------------------------------
const box = (x, z, a, b, c, d) => Math.max(a - x, x - c, b - z, z - d);
/** Ako ďaleko je bod za hradbami hradu. */
export const zaHradbami = (x, z) => Math.min(box(x, z, -44, -84, 44, 84), box(x, z, 44, -80, 88, 56), box(x, z, -88, -80, -44, -5), box(x, z, -88, 4, -44, 56)) - 3;
function tvarHradu(x, z) { const o = zaHradbami(x, z); return smooth(5, -5, z) * 3 - (o > 0 ? smooth(0, 26, o) * 13.5 + (fbm(x * 0.08 + 40, z * 0.08 + 40) - 0.5) * 9 * smooth(0, 10, o) : 0); }
function tvarMesta(x, z) { const e = Math.max(Math.abs(x) - 66, Math.abs(z) - 70); return e > 0 ? (fbm(x * 0.03 + 30, z * 0.03 + 30) - 0.3) * 7 * smooth(0, 45, e) : 0; }
const [FX, FZ, FR] = [0, -36, 21];
function tvarBazin(x, z) { const R = Math.hypot(x, z), calm = smooth(1.5, 7, pathDist(x, z, BOG)); let h = (fbm(x * 0.06 + 30, z * 0.06 + 30, 3) - 0.52) * 2.4 * calm; h = lerp(h, 0.12, smooth(FR + 6, FR - 1, Math.hypot(x - FX, z - FZ))); for (const [a, b, q] of POOLS) h = lerp(h, -2.2, smooth(q + 1.6, q - 2, Math.hypot(x - a, z - b))); return h + smooth(80, 88, R) * 1.1 + smooth(82, 130, R) * 20 * (0.4 + fbm(x * 0.03 + 7, z * 0.03 + 7, 3)); }
const [OX, OZ, OR] = RISA.oaza, [NX, NZ] = RISA.nadvorie, [PX, PZ] = RISA.palac, [SX, SZ] = RISA.stlpy, [X0, Z0, X1, Z1] = RISA.mesto, ROVNE = [[-80, 18, 15, 25, 0.1], [NX, NZ, 17, 26, 0], [44, -78, 25, 36, 0], [PX, PZ, 19, 28, 0], [SX, SZ, 14, 23, 0], [OX, OZ, 22, 34, 0.2]];
/** Ako hlboko v meste Záhar bod leží; záporné číslo je vonku. */
export const vMeste = (x, z) => Math.min(x - X0, X1 - x, z - Z0, Z1 - z);
/** Duny: dlhé chrbty s miernou návetrnou a strmou záveternou stranou. */
function duna(x, z) { const w = fbm(x * 0.012 + 5, z * 0.012 + 5, 3) * 34, t = ((x * 0.86 + z * 0.5 + w) / 27) % 1, u = t < 0 ? t + 1 : t, h = u < 0.72 ? smooth(0, 0.72, u) : 1 - smooth(0.72, 1, u); return h * 4.6 * (0.35 + fbm(x * 0.02 + 31, z * 0.02 + 31, 2)) + fbm(x * 0.05 + 7, z * 0.05 + 7, 3) * 1.2 - 0.6; }
function tvarPuste(x, z) {
  const R = Math.hypot(x, z); let h = duna(x, z) * (0.12 + 0.88 * smooth(2, 13, pathDist(x, z, PUST))); for (let i = 0; i < ROVNE.length; i++) { const [a, b, p, q, y] = ROVNE[i], d = Math.hypot(x - a, z - b); if (d < q) h = lerp(h, y, smooth(q, p, d)); } h = lerp(h, 0, smooth(-11, -1.5, vMeste(x, z))); const w = Math.hypot(x - OX, z - OZ); if (w < OR + 3) h = lerp(h, -1.7, smooth(OR + 1.8, OR - 4.5, w));
  return h + smooth(104, 150, R) * 26 * (0.35 + fbm(x * 0.022 + 11, z * 0.022 + 11, 3));
}
export const MAJAK = [38, -14];
/** Breh sa zvažuje do mora, maják stojí na skalnatom výbežku. Na strane k mestu je iba nízke vresovisko. */
function tvarZatoky(x, z) {
  const s = -5 + (fbm(x * 0.06 + 12, 4, 2) - 0.5) * 6, m = Math.hypot(x - MAJAK[0], z - MAJAK[1]), bok = Math.max(Math.abs(x), z), kraj = smooth(50, 84, bok) * smooth(-8, 14, z) * lerp(1, 0.32, smooth(-12, 12, z - Math.abs(x)));
  let h = lerp(-4.6, 0.2, smooth(s - 12, s + 3, z)) + (fbm(x * 0.08 + 3, z * 0.08 + 3, 2) - 0.5) * 0.5 * smooth(-4, 6, z); h = lerp(h, 1.5 + (fbm(x * 0.3, z * 0.3, 2) - 0.5) * 0.5, smooth(12.5, 7.5, m)); return h + kraj * (9 + fbm(x * 0.03 + 5, z * 0.03 + 9, 3) * 16);
}
/** Kotlina medzi horami: mesto na rovine, pevnosť na vyššej skalnej terase. */
function tvarGladiotie(x, z) {
  const R = Math.hypot(x, z), p = pathDist(x, z, GLAD); let h = (fbm(x * 0.05 + 21, z * 0.05 + 21, 3) - 0.46) * 6 * (0.12 + 0.88 * smooth(2, 12, p)); h = lerp(h, 0, smooth(14, 1, box(x, z, -50, 2, 50, 54)) * 0.92); h = lerp(h, PEVNOST.y * smooth(5, -6, z), smooth(9, 1, box(x, z, -PEVNOST.x - 4, PEVNOST.z0 - 5, PEVNOST.x + 4, 5)));
  return h + smooth(79, 128, R) * 46 * (0.45 + fbm(x * 0.03 + 41, z * 0.03 + 41, 3));
}
/** Kotlina červených hôr: mesto na rovine, palác na terase a jazierko v záhrade štyroch období. */
function tvarMestaZaPustou(x, z) {
  const R = Math.hypot(x, z), p = pathDist(x, z, CINA); let h = (fbm(x * 0.05 + 81, z * 0.05 + 81, 3) - 0.46) * 5 * (0.1 + 0.9 * smooth(2, 12, p)); h = lerp(h, 0, smooth(12, 1, box(x, z, -61, -22, 61, 47))); h = lerp(h, -1.7, smooth(PALAC.rybnik[2] + 0.7, PALAC.rybnik[2] - 2.6, Math.hypot(x - PALAC.rybnik[0], z - PALAC.rybnik[1])));
  const { x: X, z0, z1, y } = PALAC, v = smooth(3.4, 1.4, box(x, z, -X - 1, z0 - 1, X + 1, z1 + 1)), r = Math.abs(x) < 6 && z > z1 - 2 ? smooth(-7.6, z1 - 0.6, z) : 0; h = lerp(h, y, Math.max(v * (Math.abs(x) < 6 && z > z1 ? 0 : 1), r));
  return h + smooth(77, 126, R) * 44 * (0.45 + fbm(x * 0.03 + 61, z * 0.03 + 61, 3));
}
const TVARY = { bezmena: tvarMestaZaPustou, gladiotia: tvarGladiotie, hrad: tvarHradu, mesto: tvarMesta, baziny: tvarBazin, pust: tvarPuste, pristav: tvarZatoky };
const tvar = (id, X, Z) => { if (id === 'les' || id === 'mraz') return lesMraz(X, Z); zoSveta(id, X, Z, O); return TVARY[id](O.x, O.z) + vyskaKde(id); };

// ---- more a pobrežie ----------------------------------------------------------------------
/** Pobrežie: pre dané x najjužnejší bod pevniny. Juh a východ uzatvára more. */
const BREH = [[-480, 196], [-330, 204], [-260, 232], [-190, 262], [-110, 300], [-60, 322], [54, 326], [110, 300], [170, 268], [240, 240], [300, 176], [350, 116], [395, 62], [430, 0], [446, -70]], VYCHOD = 446;
export const HLADINA = -0.6;
/** Vzdialenosť od mora: kladná je na pevnine. */
export function odMora(X, Z) { let b = -80; if (X <= BREH[0][0]) b = BREH[0][1]; else for (let i = 1; i < BREH.length; i++) if (X <= BREH[i][0]) { const p = BREH[i - 1], q = BREH[i]; b = lerp(p[1], q[1], (X - p[0]) / (q[0] - p[0])); break; } return Math.min(b - Z, VYCHOD - X) + (fbm(X * 0.022 + 60, Z * 0.022 + 60, 3) - 0.5) * 26; }
function medzi(X, Z) { const m = odMora(X, Z); return m < 0 ? Math.max(-9, m * 0.35) - 0.9 : Math.min(m * 0.12, 2.4) - 0.9 + smooth(18, 70, m) * (fbm(X * 0.02 + 15, Z * 0.02 + 15, 4) - 0.25) * 13 + masiv(X, Z); }
/** Skalný masív v klinu medzi hradom a Mestom za púšťou: z hradu nevidno na mesto a naopak. */
function masiv(X, Z) { const d = Math.hypot((X - 163) * 1.05, (Z + 250) * 0.72); return d > 52 ? 0 : smooth(52, 8, d) * (44 + (fbm(X * 0.05 + 3, Z * 0.05 + 3, 4) - 0.5) * 46); }

// ---- spolu --------------------------------------------------------------------------------
/** Váha kraja vo vzdialenosti f: tesne pri okraji rozhoduje on sám, za 90 metrov už nič. */
const DOSAH = 90, POLE = 4.6e-6, vaha = (f) => { if (f >= DOSAH) return 0; const w = 1 / Math.max(f, 0.05) - 1 / DOSAH; return w * w * w; };
/** Medzikraj sa vyrovná do výšky chodníka. V serpentíne ležia pásy nad sebou, preto sa výšky susedných úsekov miešajú podľa vzdialenosti. */
function chodnik(h, X, Z, dnu) {
  for (let q = 1; q < SVET.spoje.length; q++) {
    const s = SVET.spoje[q]; if (!vRame(s, X, Z)) continue; let d = 1e9, S = 0, W = 0; for (const p of s.chodniky) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), e = Math.hypot(X - a[0] - dx * t, Z - a[1] - dz * t), w = 1 / (e * e * e * e + 0.08); d = Math.min(d, e); S += w * lerp(a[2], b[2], t); W += w; }
    const k = smooth(s.sirka + 10, s.sirka - 0.8, d) * dnu; if (k > 0) h = lerp(h, S / W, k);
  } return h;
}
/** Výška sveta v jeho súradniciach. Vnútro krajov je presne také, aké bolo. */
export function vyskaSveta(X, Z) {
  let m = 1e9, kto = null, lm = 1e9, S = 0, W = POLE; const L = KRAJE; for (let i = 0; i < L.length; i++) { const id = L[i], f = odKraja(id, X, Z); if (f < m) { m = f; kto = id; } if (id === 'les' || id === 'mraz') { if (f < lm) lm = f; } else if (f > 0) { const w = vaha(f); if (w) { S += w * tvar(id, X, Z); W += w; } } }
  if (m <= 0) return chodnik(tvar(kto, X, Z), X, Z, smooth(-9, -1, m)); { const w = vaha(lm); if (w) { S += w * lesMraz(X, Z); W += w; } } return chodnik((S + POLE * medzi(X, Z)) / W, X, Z, 1);
}
/** Výška v súradniciach kraja; tú používa stavba kraja, kolízie aj obyvatelia. */
export function vyskaKraja(id) { const y = vyskaKde(id), A = { x: 0, z: 0 }; return id === 'les' ? vyskaSveta : (x, z) => { doSveta(id, x, z, A); return vyskaSveta(A.x, A.z) - y; }; }
/** Koľko z ktorého kraja je v danom bode, spolu 1. Vracia spoločné pole v poradí `KRAJE`. */
const PODIEL = new Float64Array(KRAJE.length);
export function podiely(X, Z) { let s = 0; for (let i = 0; i < KRAJE.length; i++) { const f = odKraja(KRAJE[i], X, Z); if (f <= 0) { PODIEL.fill(0); PODIEL[i] = 1; return PODIEL; } s += PODIEL[i] = vaha(f) + 1e-12; } for (let i = 0; i < KRAJE.length; i++) PODIEL[i] /= s; return PODIEL; }
/** Vynechá štvorčeky, ktoré patria susedovi. Meter presahu zakryje škáru medzi dvoma sieťami. */
export function mimo(id) { const A = { x: 0, z: 0 }; return (x, z) => { doSveta(id, x, z, A); return zaKrajom(id, A.x, A.z) > 1.45; }; }
/** Sieť terénu za čiarou leží o chlp nižšie, aby sa dva povrchy nebili. */
export function podSuseda(id, H) { const A = { x: 0, z: 0 }; return (x, z) => { doSveta(id, x, z, A); return H(x, z) - (zaKrajom(id, A.x, A.z) > 0.1 ? 0.06 : 0); }; }
export { LM, chodnikLM };
/** Strana štvorca, ktorý kraj stavia podrobne; čo je ďalej, patrí pozadiu. */
export const ROZSAH = { les: 430, mraz: 270, mesto: 200, hrad: 240, baziny: 240, pust: 300, pristav: 200, gladiotia: 250, bezmena: 244 };
