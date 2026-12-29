/** Celé kráľovstvo na jednom liste: rozloženie krajov, krajina medzi nimi a opar nad miestami, kde hrdina ešte nebol. */
import MAPA from '../../data/mapa/mapa.json' with { type: 'json' };
import { zones as ZONES } from '../../data/index.js';
import { rng } from '../../core/math.js';
import { BUNKA, POCET, rozbal, stredBunky, vidno } from '../../quests/Prieskum.js';
import { vKraji, zaKrajom } from './kraj.js';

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
export function naList(z, x, y) { const [a, b, k] = POLOHA[z], [p, q] = M.posun[z] ?? [0, 0]; return [a + (x + p) * k, b + (y + q) * k]; }
export const nazvy = (z, def) => MAPA.kraje[z]?.nazvy ?? Object.values(def.areas).map((a) => [a.pos[0], a.pos[1], a.name]), tajne = new Set(MAPA.tajne);
const papier = (S, w = LIST[2], h = LIST[3]) => { const c = document.createElement('canvas'); c.width = Math.round(w * S); c.height = Math.round(h * S); const g = c.getContext('2d'); g.scale(S, S); g.imageSmoothingQuality = 'high'; return [c, g]; };

/** Záber kraja s okrajom rozplynutým do okolitej krajiny. */
function vystrih(id, B, i, [x0, z0, w, h, px]) {
  const [c, g] = papier(px, w, h), [m, q] = papier(0.5, w, h), W = m.width, I = q.createImageData(W, m.height); for (let k = 0; k < W * m.height; k++) { const t = Math.max(0, Math.min(1, (13 - zaKrajom(id, B, x0 - w / 2 + (k % W + 0.5) * 2, z0 - h / 2 + (Math.floor(k / W) + 0.5) * 2)) / 10)); I.data[k * 4 + 3] = t * t * (3 - 2 * t) * 255; } q.putImageData(I, 0, 0); g.drawImage(i, 0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0, w, h); return c;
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
  for (const [w, f, o] of [[5, '#12151f', 2.5], [1.5, '#a37c3c', 5.6], [0.5, '#f0d28c', 5.6], [0.4, '#c9a45e', 8.2]]) { g.lineWidth = w; g.strokeStyle = f; g.strokeRect(x0 + o, z0 + o, W - o * 2, H - o * 2); } for (const x of [x0 + 6.500, x0 + W / 2, x0 + W - 6.500]) for (const z of [z0 + 6.500, z0 + H - 6.500]) klenot(g, x, z, 4.6);
  const [x, z] = [x0 + 44, z0 + 50]; g.save(); g.shadowColor = '#000a'; g.shadowBlur = 5 * S; g.fillStyle = '#141824e6'; g.beginPath(); g.arc(x, z, 21, 0, 7); g.fill(); g.restore(); prstenec(g, x, z, 21, 21);
  for (let i = 0; i < 8; i++) { const hlavny = !(i % 2), R = hlavny ? 27 : 14; g.save(); g.translate(x, z); g.rotate(i * Math.PI / 4); for (const s of [1, -1]) { g.beginPath(); g.moveTo(0, -R); g.lineTo(s * R * 0.16, -R * 0.2); g.lineTo(0, 0); g.closePath(); g.fillStyle = !i ? (s > 0 ? '#1d5fae' : '#8fcdf8') : s > 0 ? '#8a6a34' : '#f0d28c'; g.fill(); } g.restore(); } klenot(g, x, z, 3.4);
  napis(g, 'S', x, z - 33, 11, '#f6e6bc'); return c;
}
/** Svetlý nápis s tmavým obrysom, čitateľný na snehu aj v lese. */
export function napis(g, s, x, z, v, col = '#fbf0d2') { g.font = `700 ${v}px Cinzel, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = v * 0.4; g.strokeStyle = 'rgba(12,13,20,.82)'; g.strokeText(s, x, z); g.fillStyle = col; g.fillText(s, x, z); }
export const kdeStuha = (z) => { const [a, b, k] = POLOHA[z], [p, q] = MAPA.kraje[z]?.stuha ?? [0, 27 / k]; return [a + p * k, b + q * k]; };
/** Názov kraja na tabuľke, akú majú aj tlačidlá v hre. */
export function stuha(g, text, x, z, w = 74) {
  const v = w * 0.105, h = v * 1.02, max = w * 1.05; g.save(); g.font = `700 ${v}px Cinzel, Georgia, serif`; const t = g.measureText(text).width, s = Math.min(1, max / t), b = t * s / 2 + v * 0.7, e = h * 0.8; g.beginPath(); g.moveTo(x - b, z - h); g.lineTo(x + b, z - h); g.lineTo(x + b + e, z); g.lineTo(x + b, z + h); g.lineTo(x - b, z + h); g.lineTo(x - b - e, z); g.closePath();
  const f = g.createLinearGradient(0, z - h, 0, z + h); f.addColorStop(0, '#343b4e'); f.addColorStop(0.5, '#1c2130'); f.addColorStop(1, '#10131d'); g.shadowColor = '#000b'; g.shadowBlur = 10; g.shadowOffsetY = 3; g.fillStyle = f; g.fill(); g.shadowColor = 'transparent'; for (const [q, c] of [[v * 0.24, '#7d5e2c'], [v * 0.09, '#f0d28c']]) { g.lineWidth = q; g.strokeStyle = c; g.stroke(); } for (const q of [1, -1]) klenot(g, x + q * (b + e), z, v * 0.3);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(x, z + v * 0.05); g.scale(s, s); g.fillStyle = '#0a0c12'; g.fillText(text, 0, v * 0.09); g.fillStyle = '#f6e2b0'; g.fillText(text, 0, 0); g.restore();
}

/** Opar: hustota 0 až 1 pre políčko po štyroch metroch. `redsi` je kraj, ku ktorému má hrdina Xavierovu mapu. */
export function hustota(zones, mapa, redsi = []) {
  const K = 4, [x0, z0, W, H] = LIST, nx = Math.ceil(W / K), nz = Math.ceil(H / K), blizko = new Float32Array(nx * nz).fill(99), D = new Float32Array(nx * nz);
  const pecat = (x, z, R) => { const n = Math.ceil(R / K), a = (x - x0) / K, b = (z - z0) / K; for (let j = Math.max(0, Math.floor(b - n)); j <= Math.min(nz - 1, b + n); j++) for (let i = Math.max(0, Math.floor(a - n)); i <= Math.min(nx - 1, a + n); i++) { const d = Math.hypot(i + 0.5 - a, j + 0.5 - b) * K, k = j * nx + i; if (d < blizko[k]) blizko[k] = d; } };
  for (const id in mapa) { if (!POLOHA[id]) continue; const [a, b] = POLOHA[id], J = MAPA.kraje[id]?.podzemie; if (medailon(id) || J) { const [rx, rz] = J ?? [RM, RM]; for (let k = 0; k < D.length; k++) { const x = x0 + (k % nx + 0.5) * K, z = z0 + (Math.floor(k / nx) + 0.5) * K, q = Math.hypot((x - a) / (rx + 5), (z - b) / (rz + 5)); if (q < 1.4) blizko[k] = Math.min(blizko[k], q < 1 ? 0 : 30 + (q - 1) * 65); } continue; } const m = rozbal(mapa[id]); for (let i = 0; i < POCET * POCET; i++) if (vidno(m, i)) { const [x, z] = stredBunky(i); pecat(...naList(id, x, z), 58); } }
  for (let k = 0; k < D.length; k++) { const x = x0 + (k % nx + 0.5) * K, z = z0 + (Math.floor(k / nx) + 0.5) * K; let v = null; for (const id of KRAJINA) { const [a, b] = POLOHA[id]; if (vKraji(id, zones[id], x - a, z - b)) { v = id; break; } } const [a, b] = v ? [BUNKA * 0.8, BUNKA * 1.9] : [30, 56], h = Math.max(0, Math.min(1, (blizko[k] - a) / (b - a))); D[k] = h * (v && redsi.includes(v) ? 0.5 : 0.97); }
  for (let n = 0; n < 3; n++) { const P = D.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; D[k] = (P[k] * 4 + (P[k - 1] + P[k + 1] + P[k - nx] + P[k + nx]) * 2 + P[k - nx - 1] + P[k - nx + 1] + P[k + nx - 1] + P[k + nx + 1]) / 16; } }
  return { nx, nz, D };
}
/** Hmla nad nepoznaným: chladné oblaky, rozplynuté na okraji známeho. */
export function opar(S, { nx, nz, D }) {
  const [, , W, H] = LIST, [c, g] = papier(S), r = rng(12); g.fillStyle = '#7f8b9f'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { const x = r() * W, z = r() * H, R = 16 + r() * 46, q = g.createRadialGradient(x, z - R * 0.2, 0, x, z, R); q.addColorStop(0, ['rgba(196,206,222,.34)', 'rgba(78,90,114,.30)', 'rgba(150,162,184,.34)'][i % 3]); q.addColorStop(1, 'rgba(130,142,164,0)'); g.fillStyle = q; g.fillRect(x - R, z - R, R * 2, R * 2); }
  const m = document.createElement('canvas'); m.width = nx; m.height = nz; const q = m.getContext('2d'), I = q.createImageData(nx, nz); for (let k = 0; k < D.length; k++) I.data[k * 4 + 3] = D[k] * 255; q.putImageData(I, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; const v = document.createElement('canvas'); v.width = nx * 3; v.height = nz * 3; const w = v.getContext('2d'); w.imageSmoothingQuality = 'high'; w.drawImage(m, 0, 0, v.width, v.height); g.drawImage(v, 0, 0, nx * 4, nz * 4); return c;
}
