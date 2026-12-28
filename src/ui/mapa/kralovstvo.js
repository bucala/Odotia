/** Celé kráľovstvo na jednom liste: rozloženie krajov, krajina medzi nimi a opar nad miestami, kde hrdina ešte nebol. */
import plany from '../../data/mapa/plany.json' with { type: 'json' };
import MAPA from '../../data/mapa/mapa.json' with { type: 'json' };
import { zones as ZONES } from '../../data/index.js';
import { rng } from '../../core/math.js';
import { BUNKA, POCET, rozbal, stredBunky, vidno } from '../../quests/Prieskum.js';
import { INK, cesty, hotovo, kopce, kresliKraj, motiv, pomer, vKraji, voda } from './kraj.js';

/** Rozmery listu v metroch: [x0, z0, šírka, výška]. */
export const LIST = MAPA.list, SPOJE = MAPA.spoje;
/** Poloha krajov na liste: [x, z, mierka]. Nadväzujú na seba tak ako prechody v hre. */
export const POLOHA = Object.fromEntries(Object.entries(MAPA.kraje).map(([z, k]) => [z, [...k.pos, k.mierka ?? 1]]));
/** Malé a tajné miesta: medailóny v rohu listu, ukážu sa až po návšteve. Oblasť, na ktorú sa v mapa.json zabudlo, dostane medailón sama. */
const M = MAPA.medailony, RM = M.r, MEDAILON = { ...M.ukaz }; for (const z in ZONES) if (!POLOHA[z] && !MEDAILON[z]) { const B = ZONES[z].bounds; MEDAILON[z] = B.r ?? (B.walk ? 45 : Math.max(B.x, B.z)); }
Object.keys(MEDAILON).forEach((z, i) => { POLOHA[z] = [M.od[0] + (i % M.vrade) * M.krok, M.od[1] + Math.floor(i / M.vrade) * M.krok, RM / MEDAILON[z] * 0.86]; });
export const medailon = (z) => z in MEDAILON;
export const KRAJINA = Object.keys(MAPA.kraje).filter((z) => !MAPA.kraje[z].podzemie), JAMY = Object.keys(MAPA.kraje).filter((z) => MAPA.kraje[z].podzemie);
export function naList(z, x, y) { const [a, b, k] = POLOHA[z], [p, q] = M.posun[z] ?? [0, 0]; return [a + (x + p) * k, b + (y + q) * k]; }
export const nazvy = (z, def) => MAPA.kraje[z]?.nazvy ?? Object.values(def.areas).map((a) => [a.pos[0], a.pos[1], a.name]), tajne = new Set(MAPA.tajne);
const mimo = (zones, x, z, e) => { for (const id of KRAJINA) { const [a, b] = POLOHA[id]; if (vKraji(id, zones[id], x - a, z - b, e)) return false; } return true; };

/** Podklad: krajina, kraje a obloha. Kreslí sa iba raz, potom sa mapa len posúva. */
export function podklad(zones, S, videne) {
  const [x0, z0, W, H] = LIST, c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); const g = c.getContext('2d'); g.scale(S, S); g.translate(-x0, -z0); g.imageSmoothingQuality = 'high'; const r = rng(77), tu = (e) => (q) => { for (let i = 0; i < 12; i++) { const x = x0 + q() * W, z = z0 + 66 + q() * (H - 66); if (mimo(zones, x, z, e)) return [x, z]; } return null; };
  g.fillStyle = '#b5ad72'; g.fillRect(x0, z0, W, H); const skvrna = (x, z, R, col, a) => { const q = g.createRadialGradient(x, z, R * 0.1, x, z, R); q.addColorStop(0, col); q.addColorStop(1, `${col}00`); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - R, z - R, R * 2, R * 2); g.globalAlpha = 1; };
  for (let i = 0; i < 90; i++) skvrna(x0 + r() * W, z0 + r() * H, 30 + r() * 60, ['#8f9450', '#cbb882', '#a59a58', '#d6c792'][i % 4], 0.5);
  for (const [id, col, R] of [['mraz', '#eef2f0', 165], ['baziny', '#858a4e', 140], ['les', '#9ca35c', 180], ['hrad', '#c2b48c', 130], ['mesto', '#d2be8a', 120]]) { const [a, b] = POLOHA[id]; for (let i = 0; i < 3; i++) skvrna(a, b, R, col, 0.75); }
  for (const [x, z, q] of [[-70, -120, 80], [120, -100, 80], [-90, 96, 70], [130, -70, 70]]) skvrna(x, z, q, '#9ca35c', 0.6);
  kopce(g, r, 300, (q) => [x0 + q() * W, z0 + 66 + q() * (H - 66)], '#94904f', [16, 42]);
  // políčka juhovýchodne od mesta
  g.save(); g.lineJoin = 'round'; for (const [x, z, w, h, a, col] of MAPA.polia) { g.save(); g.translate(x, z); g.rotate(a); g.transform(1, 0, 0.25, 1, 0, 0); g.fillStyle = col; g.globalAlpha = 0.85; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = INK; g.lineWidth = 0.5; g.strokeRect(-w / 2, -h / 2, w, h); g.globalAlpha = 0.4; g.lineWidth = 0.22; g.beginPath(); for (let k = -w / 2 + 1.6; k < w / 2; k += 2 + r()) { g.moveTo(k, -h / 2 + 1); g.quadraticCurveTo(k + r() * 2 - 1, 0, k + r() - 0.5, h / 2 - 1); } g.stroke(); g.restore(); } g.restore();
  // záliv na juhozápade a potok, ktorý doň tečie
  g.lineCap = 'round'; for (const [w, col] of [[7.4, INK], [6.2, '#4f7f9c']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-318, 78); g.bezierCurveTo(-280, 90, -292, 130, -262, 150); g.stroke(); }
  voda(g, () => { g.moveTo(-318, 156); g.bezierCurveTo(-280, 136, -250, 150, -214, 146); g.bezierCurveTo(-178, 142, -150, 160, -138, 184); g.bezierCurveTo(-128, 206, -134, 226, -146, 231); g.lineTo(-240, 231); g.bezierCurveTo(-262, 236, -290, 226, -318, 240); g.closePath(); }, [-320, 134, -124, 244]);
  cesty(g, SPOJE, 3.4);
  // lesíky, vrchy a zver v divočine
  const T = []; const smie = (x, z, d) => mimo(zones, x, z, d) && !SPOJE.some((p) => p.some((q, i) => i && usek(x, z, p[i - 1], q) < d * 0.9)) && !(x < -124 && z > 132 && z < 236) && !(x > 40 && z > 108 && z < 300) && !vJame(x, z, 9) && z < z0 + H - 14, body = [];
  const sad = (n, e, m, w, oblast) => { for (let i = 0; i < n * 14 && n > 0; i++) { const x = x0 + r() * W, z = z0 + 74 + r() * (H - 74); if (!oblast(x, z) || !smie(x, z, e) || body.some((b) => Math.hypot(b[0] - x, (b[1] - z) * 1.5) < b[2] + w * 0.36)) continue; body.push([x, z, w * 0.36]); n--; const k = typeof m === 'string' ? m : m[Math.floor(r() * m.length)], s = w * (0.85 + r() * 0.3), f = r() < 0.5; T.push([z, () => motiv(g, k, x, z, s, f)]); } };
  sad(9, 10, 'stit', 52, (x, z) => x < -92 && z < -112); sad(9, 9, ['skala', 'stit'], 46, (x, z) => z < -90 && (x < -70 || (x > 96 && x < 150))); sad(6, 8, 'skala', 40, (x, z) => x > 280 || x < -290 || z < -270); sad(34, 6, 'zasnezene', 20, (x, z) => x < -110 && z < 70); sad(46, 6, ['duby', 'duby', 'smreky'], 22, (x, z) => z < 130 && x > -130); sad(20, 6, 'mrtvy', 13, (x, z) => x > 110 && z > -90 && z < 112); sad(34, 6, 'duby', 21, (x, z) => z > 60); sad(12, 5, 'kopec', 28, (x, z) => z > 90); sad(30, 4, 'dub', 11, () => true);
  for (const [m, x, z, w, f] of MAPA.zver) T.push([z, () => motiv(g, m, x, z, w, f)]);
  T.sort((a, b) => a[0] - b[0]); for (const t of T) t[1]();
  for (const id of KRAJINA) { const [a, b] = POLOHA[id]; g.save(); g.translate(a, b); if (id === 'pristav') { g.beginPath(); g.rect(-52, -36, 104, 86); g.clip(); } kresliKraj(g, id, zones[id], plany[id] ?? [], { volne: true }); g.restore(); }
  // podsvetie v reze skalou a medailóny navštívených miest
  for (const id of JAMY) if (videne(id)) { const [a, b, k] = POLOHA[id], [rx, rz] = MAPA.kraje[id].podzemie; g.save(); g.beginPath(); g.ellipse(a, b, rx, rz, 0, 0, 7); g.fillStyle = '#4a3528'; g.fill(); g.lineWidth = 3.2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.2; g.strokeStyle = '#c9a45e'; g.stroke(); g.clip(); g.globalAlpha = 0.3; g.strokeStyle = '#1c100a'; g.lineWidth = 0.6; for (let i = 0; i < 150; i++) { const x = a - rx + r() * rx * 2, z = b - rz + r() * rz * 2; g.beginPath(); g.moveTo(x, z); g.lineTo(x + 4 + r() * 5, z + 3); g.stroke(); } g.globalAlpha = 1; g.translate(a, b); g.scale(k, k); kresliKraj(g, id, zones[id], plany[id] ?? [], { volne: true }); g.restore(); }
  for (const id in MEDAILON) if (videne(id)) { const [a, b, k] = POLOHA[id]; g.save(); g.beginPath(); g.arc(a, b, RM, 0, 7); g.fillStyle = '#4a3528'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.lineWidth = 1.2; g.strokeStyle = '#c9a45e'; g.stroke(); g.clip(); g.translate(a, b); g.scale(k, k); if (M.posun[id]) g.translate(...M.posun[id]); kresliKraj(g, id, zones[id], plany[id] ?? [], { polka: MEDAILON[id] * 1.3 }); g.restore(); }
  return c;
}
const vJame = (x, z, e) => JAMY.some((id) => { const k = MAPA.kraje[id]; return Math.hypot((x - k.pos[0]) / (k.podzemie[0] + e), (z - k.pos[1]) / (k.podzemie[1] + e)) < 1; });
function usek(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }

/** Nočná obloha a rám s postavami. Leží nad oparom, lebo k miestam nepatrí. */
export function ram(S, hrdina) {
  const [x0, z0, W, H] = LIST, c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); const g = c.getContext('2d'), r = rng(5); g.scale(S, S); g.translate(-x0, -z0); g.imageSmoothingQuality = 'high';
  const obzor = (x) => z0 + 52 + Math.sin(x * 0.021) * 6 + Math.sin(x * 0.053 + 1) * 3; g.beginPath(); g.moveTo(x0, z0); g.lineTo(x0 + W, z0); for (let x = x0 + W; x >= x0; x -= 6) g.lineTo(x, obzor(x)); g.closePath(); const n = g.createLinearGradient(0, z0, 0, z0 + 60); n.addColorStop(0, '#22386e'); n.addColorStop(1, '#6d8fb8'); g.fillStyle = n; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.7; g.stroke();
  g.fillStyle = g.strokeStyle = '#f2e6bd'; g.lineWidth = 0.35; for (let i = 0; i < 46; i++) { const x = x0 + 10 + r() * (W - 20), z = z0 + 10 + r() * 34, q = 1 + r() * 2.6; g.beginPath(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, R = k % 2 ? q * 0.36 : q; g.lineTo(x + Math.cos(a) * R, z + Math.sin(a) * R); } g.closePath(); g.fill(); }
  motiv(g, 'kometa', -238, z0 + 34, 62); motiv(g, 'mesiac', -64, z0 + 42, 24); motiv(g, 'drak', 172, z0 + 66, 62); motiv(g, 'netopier', -132, z0 + 36, 26); motiv(g, 'netopier', 84, z0 + 34, 20); motiv(g, 'sova', -186, z0 + 74, 24);
  g.lineWidth = 1.6; g.strokeStyle = INK; g.strokeRect(x0 + 5, z0 + 5, W - 10, H - 10); g.lineWidth = 0.7; g.strokeStyle = '#c9a45e'; g.strokeRect(x0 + 7.5, z0 + 7.5, W - 15, H - 15);
  motiv(g, 'kvety', x0 + 36, z0 + H - 2, 66); motiv(g, 'liska', x0 + 78, z0 + H - 4, 26); motiv(g, 'ruzica', -272, z0 + 128, 50); g.fillStyle = INK; g.font = '900 11px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.strokeStyle = '#efe2bd'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.strokeText('S', -272, z0 + 74); g.fillText('S', -272, z0 + 74); motiv(g, hrdina, x0 + W - 30, z0 + H - 3, 78 / pomer(hrdina) * 0.92); motiv(g, 'pirri', x0 + W - 70, z0 + H - 3, 20); return c;
}
export const kdeStuha = (z) => { const [a, b, k] = POLOHA[z], [p, q] = MAPA.kraje[z]?.stuha ?? [0, 27 / k]; return [a + p * k, b + q * k]; };
/** Názov kraja na stuhe. */
export function stuha(g, text, x, z, w = 74) { motiv(g, 'stuha', x, z + 9, w); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5a1d14'; g.font = '700 7.200px Cinzel, Georgia, serif'; const s = Math.min(1, w * 0.62 / g.measureText(text).width); g.translate(x, z - w * 0.13 + 1.6); g.scale(s, s); g.fillText(text, 0, 0); g.restore(); }

/** Opar: hustota 0 až 1 pre políčko po štyroch metroch. `redsi` je kraj, ku ktorému má hrdina Xavierovu mapu. */
export function hustota(zones, mapa, redsi = []) {
  const K = 4, [x0, z0, W, H] = LIST, nx = Math.ceil(W / K), nz = Math.ceil(H / K), blizko = new Float32Array(nx * nz).fill(99), D = new Float32Array(nx * nz);
  const pecat = (x, z, R) => { const n = Math.ceil(R / K), a = (x - x0) / K, b = (z - z0) / K; for (let j = Math.max(0, Math.floor(b - n)); j <= Math.min(nz - 1, b + n); j++) for (let i = Math.max(0, Math.floor(a - n)); i <= Math.min(nx - 1, a + n); i++) { const d = Math.hypot(i + 0.5 - a, j + 0.5 - b) * K, k = j * nx + i; if (d < blizko[k]) blizko[k] = d; } };
  for (const id in mapa) { if (!POLOHA[id]) continue; const [a, b] = POLOHA[id], J = MAPA.kraje[id]?.podzemie; if (medailon(id) || J) { const [rx, rz] = J ?? [RM, RM]; for (let k = 0; k < D.length; k++) { const x = x0 + (k % nx + 0.5) * K, z = z0 + (Math.floor(k / nx) + 0.5) * K, q = Math.hypot((x - a) / (rx + 5), (z - b) / (rz + 5)); if (q < 1.4) blizko[k] = Math.min(blizko[k], q < 1 ? 0 : 30 + (q - 1) * 65); } continue; } const m = rozbal(mapa[id]); for (let i = 0; i < POCET * POCET; i++) if (vidno(m, i)) { const [x, z] = stredBunky(i); pecat(...naList(id, x, z), 58); } }
  for (let k = 0; k < D.length; k++) { const x = x0 + (k % nx + 0.5) * K, z = z0 + (Math.floor(k / nx) + 0.5) * K; let v = null; for (const id of KRAJINA) { const [a, b] = POLOHA[id]; if (vKraji(id, zones[id], x - a, z - b)) { v = id; break; } } const [a, b] = v ? [BUNKA * 0.8, BUNKA * 1.9] : [30, 56], h = Math.max(0, Math.min(1, (blizko[k] - a) / (b - a))); D[k] = h * (v && redsi.includes(v) ? 0.5 : 0.97); }
  for (let n = 0; n < 3; n++) { const P = D.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; D[k] = (P[k] * 4 + (P[k - 1] + P[k + 1] + P[k - nx] + P[k + nx]) * 2 + P[k - nx - 1] + P[k - nx + 1] + P[k + nx - 1] + P[k + nx + 1]) / 16; } }
  return { nx, nz, D };
}
/** Namaľuje opar na plátno: biele kučeravé oblaky, rozplynuté na okraji známeho. */
export function opar(S, { nx, nz, D }) {
  const [, , W, H] = LIST, c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); const g = c.getContext('2d'), r = rng(12); g.scale(S, S); g.fillStyle = '#ddd5bf'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 700; i++) { const x = r() * W, z = r() * H, R = 14 + r() * 40, q = g.createRadialGradient(x, z - R * 0.2, 0, x, z, R); q.addColorStop(0, i % 3 ? 'rgba(248,243,228,.55)' : 'rgba(176,168,150,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - R, z - R, R * 2, R * 2); }
  g.strokeStyle = 'rgba(86,68,48,.42)'; g.lineWidth = 0.55; g.lineCap = 'round'; for (let i = 0; i < 330; i++) { const x = r() * W, z = r() * H, k = 3 + r() * 5, f = r() < 0.5 ? 1 : -1; g.beginPath(); for (let t = 0; t <= 10; t++) { const a = t * 0.62, q = k * (1 - t / 13); g.lineTo(x + Math.cos(a) * q * f, z - Math.sin(a) * q * 0.7); } g.stroke(); g.beginPath(); g.moveTo(x + k * f, z); g.bezierCurveTo(x + k * f * 1.6, z + k * 0.7, x + k * f * 3, z - k * 0.2, x + k * f * 4.4, z + k * 0.4); g.stroke(); }
  const m = document.createElement('canvas'); m.width = nx; m.height = nz; const q = m.getContext('2d'), I = q.createImageData(nx, nz); for (let k = 0; k < D.length; k++) I.data[k * 4 + 3] = D[k] * 255; q.putImageData(I, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; const v = document.createElement('canvas'); v.width = nx * 3; v.height = nz * 3; const w = v.getContext('2d'); w.imageSmoothingQuality = 'high'; w.drawImage(m, 0, 0, v.width, v.height); g.drawImage(v, 0, 0, nx * 4, nz * 4); return c;
}
export { hotovo };
