/** Celé kráľovstvo na jednom liste: rozloženie krajov, krajina medzi nimi a opar nad miestami, kde hrdina ešte nebol. */
import MAPA from '../../data/mapa/mapa.json' with { type: 'json' };
import { zones as ZONES } from '../../data/index.js';
import { rng } from '../../core/math.js';
import { BUNKA, POCET, rozbal, stredBunky, vidno } from '../../quests/Prieskum.js';
import { vKraji, zaKrajom } from './kraj.js';
import { rotKraja, spojeKraja, zaHranicou } from '../../world/svet.js';
import { pathDist } from '../../world/paths.js';

let latka = null; const DREVO = new URL('../../assets/povrch/wood_c_512.webp', import.meta.url).href;
/** Drevo rámu a tabuliek je to isté, z akého sú v hre stoly a debny. Bez neho sa kreslí jednou farbou. */
export async function drevo() { if (latka) return; const i = new Image(); i.src = DREVO; try { await i.decode(); latka = i; } catch { /* nabudúce sa skúsi znova */ } }
const doska = (g, m = 26) => { if (!latka) return '#6b4524'; const p = g.createPattern(latka, 'repeat'); p.setTransform(new DOMMatrix().scale(m / latka.width)); return p; };
/** Rozmery listu v metroch: [x0, z0, šírka, výška]. */
export const LIST = MAPA.list;
/** Poloha krajov na liste: [x, z, mierka]. Nadväzujú na seba tak ako prechody v hre. */
export const POLOHA = Object.fromEntries(Object.entries(MAPA.kraje).map(([z, k]) => [z, [...k.pos, k.mierka ?? 1]]));
/** Malé a tajné miesta: medailóny v rohu listu, ukážu sa až po návšteve. Oblasť, na ktorú sa v mapa.json zabudlo, dostane medailón sama. */
const M = MAPA.medailony, RM = M.r, MEDAILON = { ...M.ukaz }; for (const z in ZONES) if (!POLOHA[z] && !MEDAILON[z]) { const B = ZONES[z].bounds; MEDAILON[z] = B.r ?? (B.walk ? 45 : Math.max(B.x, B.z)); }
Object.keys(MEDAILON).forEach((z, i) => { POLOHA[z] = [M.od[0] + (i % M.vrade) * M.krok, M.od[1] + Math.floor(i / M.vrade) * M.krok, RM / MEDAILON[z] * 0.86]; });
/** Farba okolo záberu na minimape. */
export const okolie = (z) => MAPA.kraje[z]?.okolie ?? '#0d0f16';
export const medailon = (z) => z in MEDAILON;
export const KRAJINA = Object.keys(MAPA.kraje).filter((z) => !MAPA.kraje[z].podzemie), JAMY = Object.keys(MAPA.kraje).filter((z) => MAPA.kraje[z].podzemie);
export function naList(z, x, y) { const [a, b, k] = POLOHA[z], [p, q] = M.posun[z] ?? [0, 0], [u, v] = naSever(z, x, y); return [a + (u + p) * k, b + (v + q) * k]; }
/** Kraj môže byť vo svete otočený. Mapa má sever vždy hore, záber sa preto fotí už otočený a body sa otočia tu. `spat` vedie z mapy do súradníc kraja. */
export const naSever = (z, x, y, spat = 1) => { const r = rotKraja(z) * spat; if (!r) return [x, y]; const c = Math.round(Math.cos(r) * 1e9) / 1e9, s = Math.round(Math.sin(r) * 1e9) / 1e9; return [x * c + y * s, y * c - x * s]; };
export const nazvy = (z, def) => MAPA.kraje[z]?.nazvy ?? Object.values(def.areas).map((a) => [a.pos[0], a.pos[1], a.name]), tajne = new Set(MAPA.tajne);
const papier = (S, w = LIST[2], h = LIST[3]) => { const c = document.createElement('canvas'); c.width = Math.round(w * S); c.height = Math.round(h * S); const g = c.getContext('2d'); g.scale(S, S); g.imageSmoothingQuality = 'high'; return [c, g]; };

/** Medzikraj je odfotený v oboch susedoch, každý ukáže svoju polovicu až po hranicu. Vráti, o koľko metrov je bod od neho. */
const zaSusedom = (id, x) => spojeKraja(id).some((s) => zaHranicou(s, id, x + POLOHA[id][0]) > 2);
const medzikraj = (id, x, z) => { let d = 99; const [a, b] = POLOHA[id]; for (const s of spojeKraja(id)) d = Math.min(d, pathDist(x + a, z + b, s.chodniky) - s.sirka); return d; };
/** Záber kraja s okrajom rozplynutým do okolitej krajiny. */
function vystrih(id, B, i, [x0, z0, w, h, px]) {
  const [c, g] = papier(px, w, h), [m, q] = papier(0.5, w, h), W = m.width, I = q.createImageData(W, m.height); for (let k = 0; k < W * m.height; k++) { const X = x0 - w / 2 + (k % W + 0.5) * 2, Z = z0 - h / 2 + (Math.floor(k / W) + 0.5) * 2, t = zaSusedom(id, X) ? 0 : Math.max(0, Math.min(1, (13 - Math.min(zaKrajom(id, B, ...naSever(id, X, Z, -1)), medzikraj(id, X, Z))) / 10)); I.data[k * 4 + 3] = t * t * (3 - 2 * t) * 255; } q.putImageData(I, 0, 0); g.drawImage(i, 0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0, w, h); return c;
}
/** Zlatý prstenec s tmavým okrajom okolo miest pod zemou. */
function prstenec(g, a, b, rx, rz) { for (const [w, f] of [[4.2, '#0d0f16'], [2, '#8a6a34'], [0.8, '#f0d28c']]) { g.lineWidth = w; g.strokeStyle = f; g.beginPath(); g.ellipse(a, b, rx, rz, 0, 0, 7); g.stroke(); } }
/** Ktoré zábery podklad potrebuje. */
export const treba = (videne) => ['krajina', ...KRAJINA, ...[...JAMY, ...Object.keys(MEDAILON)].filter(videne)];
/** Podklad: krajina, kraje a navštívené miesta pod zemou. Skladá sa iba raz, potom sa mapa len posúva. `foto` sú stiahnuté zábery, `miera` ich rozmery. */
export function podklad(zones, S, videne, foto, miera) {
  const [x0, z0, W, H] = LIST, [c, g] = papier(S); g.translate(-x0, -z0); g.fillStyle = '#4a5630'; g.fillRect(x0, z0, W, H); if (foto.krajina) g.drawImage(foto.krajina, x0, z0, W, H);
  for (const id of KRAJINA) if (foto[id]) { const [a, b] = POLOHA[id], m = miera(id), v = vystrih(id, zones[id].bounds, foto[id], m); g.drawImage(v, a + m[0] - m[2] / 2, b + m[1] - m[3] / 2, m[2], m[3]); v.width = 0; }
  for (const id of [...JAMY, ...Object.keys(MEDAILON)]) if (videne(id)) {
    const [a, b, k] = POLOHA[id], [rx, rz] = MAPA.kraje[id]?.podzemie ?? [RM, RM], [p, q] = M.posun[id] ?? [0, 0], m = miera(id); g.save(); g.shadowColor = '#000c'; g.shadowBlur = 8 * S; g.fillStyle = '#0d0f16'; g.beginPath(); g.ellipse(a, b, rx, rz, 0, 0, 7); g.fill(); g.shadowBlur = 0; g.clip();
    if (foto[id] && m) g.drawImage(foto[id], a + (m[0] + p - m[2] / 2) * k, b + (m[1] + q - m[3] / 2) * k, m[2] * k, m[3] * k); g.translate(a, b); g.scale(rx, rz); const v = g.createRadialGradient(0, 0, 0.55, 0, 0, 1); v.addColorStop(0, '#0d0f1600'); v.addColorStop(1, '#0d0f16e0'); g.fillStyle = v; g.fillRect(-1, -1, 2, 2); g.restore(); prstenec(g, a, b, rx, rz);
  }
  return c;
}

const kosostvorec = (g, x, z, r, k = 1) => { g.beginPath(); g.moveTo(x, z - r); g.lineTo(x + r * k, z); g.lineTo(x, z + r); g.lineTo(x - r * k, z); g.closePath(); };
const klenot = (g, x, z, r) => { const f = g.createLinearGradient(x, z - r, x, z + r); f.addColorStop(0, '#a8dcff'); f.addColorStop(1, '#1d5fae'); kosostvorec(g, x, z, r); g.fillStyle = f; g.fill(); g.lineWidth = r * 0.28; g.strokeStyle = '#e2bc6c'; g.stroke(); };
/** Rám a kompas. Ležia nad oparom, lebo k miestam nepatria. */
export function ram(S) {
  const [x0, z0, W, H] = LIST, [c, g] = papier(S); const v = g.createRadialGradient(W / 2, H / 2, W * 0.42, W / 2, H / 2, H * 0.72); v.addColorStop(0, '#0b0e1600'); v.addColorStop(1, '#0b0e16b8'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.translate(-x0, -z0);
  const B = 13, okraj = () => { g.beginPath(); g.rect(x0, z0, W, H); g.rect(x0 + B, z0 + B, W - B * 2, H - B * 2); }; g.save(); g.shadowColor = '#000'; g.shadowBlur = 9 * S; okraj(); g.fillStyle = '#3a2413'; g.fill('evenodd'); g.restore(); okraj(); g.fillStyle = doska(g, 70); g.fill('evenodd'); g.fillStyle = 'rgba(46,24,8,.42)'; g.fill('evenodd');
  for (const [w, f, o] of [[1.4, '#1d1007', 0.7], [0.7, '#c08a4a', 1.9], [0.9, '#1d1007', B - 0.4], [0.6, '#d8a25c', B - 1.4]]) { g.lineWidth = w; g.strokeStyle = f; g.strokeRect(x0 + o, z0 + o, W - o * 2, H - o * 2); }
  // rezaný pletenec: tmavá ryha a svetlá hrana vedľa nej
  for (const [d, f, w] of [[0, '#1d1007', 1.1], [0.55, '#d39a56', 0.45]]) { g.strokeStyle = f; g.lineWidth = w; for (const fz of [0, Math.PI]) { for (const s of [z0 + B / 2, z0 + H - B / 2]) { g.beginPath(); for (let q = 14; q <= W - 14; q += 1) g.lineTo(x0 + q, s + d + Math.sin((q - 14) / (W - 28) * Math.PI * 60 + fz) * 2.5); g.stroke(); } for (const s of [x0 + B / 2, x0 + W - B / 2]) { g.beginPath(); for (let q = 14; q <= H - 14; q += 1) g.lineTo(s + d + Math.sin((q - 14) / (H - 28) * Math.PI * 48 + fz) * 2.5, z0 + q); g.stroke(); } } }
  for (const x of [x0 + B / 2, x0 + W / 2, x0 + W - B / 2]) for (const z of [z0 + B / 2, z0 + H - B / 2]) { g.fillStyle = '#2a180b'; g.fillRect(x - 6, z - 6, 12, 12); klenot(g, x, z, 4.6); }
  const [x, z] = [x0 + 44, z0 + 50]; g.save(); g.shadowColor = '#000a'; g.shadowBlur = 5 * S; g.fillStyle = '#141824e6'; g.beginPath(); g.arc(x, z, 21, 0, 7); g.fill(); g.restore(); prstenec(g, x, z, 21, 21);
  for (let i = 0; i < 8; i++) { const hlavny = !(i % 2), R = hlavny ? 27 : 14; g.save(); g.translate(x, z); g.rotate(i * Math.PI / 4); for (const s of [1, -1]) { g.beginPath(); g.moveTo(0, -R); g.lineTo(s * R * 0.16, -R * 0.2); g.lineTo(0, 0); g.closePath(); g.fillStyle = !i ? (s > 0 ? '#1d5fae' : '#8fcdf8') : s > 0 ? '#8a6a34' : '#f0d28c'; g.fill(); } g.restore(); } klenot(g, x, z, 3.4);
  napis(g, 'S', x, z - 33, 11, '#f6e6bc'); return c;
}
/** Svetlý nápis s tmavým obrysom, čitateľný na snehu aj v lese. */
export function napis(g, s, x, z, v, col = '#fbf0d2') { g.font = `700 ${v}px Cinzel, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = v * 0.4; g.strokeStyle = 'rgba(12,13,20,.82)'; g.strokeText(s, x, z); g.fillStyle = col; g.fillText(s, x, z); }
export const kdeStuha = (z) => { const [a, b, k] = POLOHA[z], [p, q] = MAPA.kraje[z]?.stuha ?? [0, 27 / k]; return [a + p * k, b + q * k]; };
/** Názov kraja vypálený do drevenej cedule na dvoch klincoch. */
export function stuha(g, text, x, z, w = 74) {
  const v = w * 0.105, h = v * 0.98, max = w * 1.05; g.save(); g.font = `700 ${v}px Cinzel, Georgia, serif`; const t = g.measureText(text).width, s = Math.min(1, max / t), b = t * s / 2 + v * 1.5; g.beginPath(); for (const [p, q] of [[-1, -0.94], [-0.3, -1.03], [0.4, -0.95], [1, -1.02], [1.012, 0.2], [0.99, 0.96], [0.2, 1.03], [-0.5, 0.95], [-1.01, 1.02], [-0.99, 0]]) g.lineTo(x + b * p, z + h * q); g.closePath();
  g.shadowColor = '#000c'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = '#7a5330'; g.fill(); g.shadowColor = 'transparent'; g.save(); g.clip(); g.translate(x, z); g.fillStyle = doska(g, 34); g.fillRect(-b * 1.1, -h * 1.1, b * 2.2, h * 2.2); const f = g.createLinearGradient(0, -h, 0, h); f.addColorStop(0, 'rgba(255,214,150,.34)'); f.addColorStop(0.25, 'rgba(255,214,150,.12)'); f.addColorStop(1, 'rgba(30,14,4,.45)'); g.fillStyle = f; g.fillRect(-b * 1.1, -h * 1.1, b * 2.2, h * 2.2); g.restore();
  for (const [q, c] of [[v * 0.16, '#2a1709'], [v * 0.05, '#d8a868']]) { g.lineWidth = q; g.strokeStyle = c; g.stroke(); } for (const q of [1, -1]) { g.fillStyle = '#1b1210'; g.beginPath(); g.arc(x + q * (b - v * 0.6), z, v * 0.15, 0, 7); g.fill(); g.fillStyle = '#c9b8a0'; g.beginPath(); g.arc(x + q * (b - v * 0.6) - v * 0.04, z - v * 0.05, v * 0.06, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(x, z + v * 0.05); g.scale(s, s); g.lineWidth = v * 0.2; g.lineJoin = 'round'; g.strokeStyle = 'rgba(22,10,3,.85)'; g.strokeText(text, 0, 0); g.fillStyle = '#ffe9bd'; g.fillText(text, 0, 0); g.restore();
}
const OBRYSY = {};
/** Kraj, v ktorom hrdina ešte nebol, je v hmle iba vyrezaný obrys. */
export function obrys(g, id, B) {
  const [a, b] = POLOHA[id], N = 1.5; const R = B.r ?? (B.walk ? 140 : Math.max(B.x, B.z)), n = Math.ceil((R + 12) * 2 * N);
  const c = (OBRYSY[id] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'), I = q.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = zaKrajom(id, B, ...naSever(id, (i + 0.5 - n / 2) / N, (j + 0.5 - n / 2) / N, -1)), t = Math.max(0, 1 - Math.abs(d) / 1.5), u = Math.max(0, 1 - Math.abs(d + 1.9) / 1.1), k = (j * n + i) * 4; const s = u > t; I.data[k] = s ? 236 : 34; I.data[k + 1] = s ? 226 : 30; I.data[k + 2] = s ? 204 : 38; I.data[k + 3] = d < -3 ? 18 : Math.min(1, Math.max(t * 1.5, u)) * 215; } q.putImageData(I, 0, 0); return c; })());
  g.drawImage(c, a - n / 2 / N, b - n / 2 / N, n / N, n / N);
}

/** Opar: hustota 0 až 1 pre políčko po štyroch metroch. `redsi` je kraj, ku ktorému má hrdina Xavierovu mapu. */
export function hustota(zones, mapa, redsi = []) {
  const K = 4, [x0, z0, W, H] = LIST, nx = Math.ceil(W / K), nz = Math.ceil(H / K), blizko = new Float32Array(nx * nz).fill(99), D = new Float32Array(nx * nz);
  const pecat = (x, z, R) => { const n = Math.ceil(R / K), a = (x - x0) / K, b = (z - z0) / K; for (let j = Math.max(0, Math.floor(b - n)); j <= Math.min(nz - 1, b + n); j++) for (let i = Math.max(0, Math.floor(a - n)); i <= Math.min(nx - 1, a + n); i++) { const d = Math.hypot(i + 0.5 - a, j + 0.5 - b) * K, k = j * nx + i; if (d < blizko[k]) blizko[k] = d; } };
  for (const id in mapa) { if (!POLOHA[id]) continue; const [a, b] = POLOHA[id], J = MAPA.kraje[id]?.podzemie; if (medailon(id) || J) { const [rx, rz] = J ?? [RM, RM]; for (let k = 0; k < D.length; k++) { const x = x0 + (k % nx + 0.5) * K, z = z0 + (Math.floor(k / nx) + 0.5) * K, q = Math.hypot((x - a) / (rx + 5), (z - b) / (rz + 5)); if (q < 1.4) blizko[k] = Math.min(blizko[k], q < 1 ? 0 : 30 + (q - 1) * 65); } continue; } const m = rozbal(mapa[id]); for (let i = 0; i < POCET * POCET; i++) if (vidno(m, i)) { const [x, z] = stredBunky(i); pecat(...naList(id, x, z), 58); } }
  for (let k = 0; k < D.length; k++) { const x = x0 + (k % nx + 0.5) * K, z = z0 + (Math.floor(k / nx) + 0.5) * K; let v = null; for (const id of KRAJINA) { const [a, b] = POLOHA[id]; if (vKraji(id, zones[id], ...naSever(id, x - a, z - b, -1))) { v = id; break; } } const [a, b] = v ? [BUNKA * 0.8, BUNKA * 1.9] : [30, 56], h = Math.max(0, Math.min(1, (blizko[k] - a) / (b - a))); D[k] = h * (v && redsi.includes(v) ? 0.5 : 0.97); }
  for (let n = 0; n < 3; n++) { const P = D.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; D[k] = (P[k] * 4 + (P[k - 1] + P[k + 1] + P[k - nx] + P[k + nx]) * 2 + P[k - nx - 1] + P[k - nx + 1] + P[k + nx - 1] + P[k + nx + 1]) / 16; } }
  return { nx, nz, D };
}
/** Hmla nad nepoznaným: chladné oblaky, rozplynuté na okraji známeho. */
export function opar(S, { nx, nz, D }) {
  const [, , W, H] = LIST, [c, g] = papier(S), r = rng(12); g.fillStyle = '#7f8b9f'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { const x = r() * W, z = r() * H, R = 16 + r() * 46, q = g.createRadialGradient(x, z - R * 0.2, 0, x, z, R); q.addColorStop(0, ['rgba(196,206,222,.34)', 'rgba(78,90,114,.30)', 'rgba(150,162,184,.34)'][i % 3]); q.addColorStop(1, 'rgba(130,142,164,0)'); g.fillStyle = q; g.fillRect(x - R, z - R, R * 2, R * 2); }
  const m = document.createElement('canvas'); m.width = nx; m.height = nz; const q = m.getContext('2d'), I = q.createImageData(nx, nz); for (let k = 0; k < D.length; k++) I.data[k * 4 + 3] = D[k] * 255; q.putImageData(I, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; const v = document.createElement('canvas'); v.width = nx * 3; v.height = nz * 3; const w = v.getContext('2d'); w.imageSmoothingQuality = 'high'; w.drawImage(m, 0, 0, v.width, v.height); g.drawImage(v, 0, 0, nx * 4, nz * 4); return c;
}
