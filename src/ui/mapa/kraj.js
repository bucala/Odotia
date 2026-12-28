/** Kreslená mapa v štýle stredovekého rukopisu: jeden maliar pre minimapu aj veľkú mapu. Jednotka je meter, stred kraja je v nule. */
import motivy from '../../data/mapa/motivy.json' with { type: 'json' };
import MAPA from '../../data/mapa/mapa.json' with { type: 'json' };
import { rng } from '../../core/math.js';
import { BOG, ICE, POOLS, pathDist } from '../../world/paths.js';
import { GLADES, LES_PATHS, WILD_PATHS, WITCH_PATH, rimAt } from '../../world/forest.js';

export const INK = '#3d2614', CESTA = '#ecdcb4';
export const CESTY = { mesto: [[[-52, 4], [52, 4]], [[0, -66], [0, 66]], [[-24, 40], [-24, -36]], [[25, 40], [25, -36]]], les: [...LES_PATHS, ...WITCH_PATH, ...WILD_PATHS], baziny: BOG, mraz: ICE, pristav: [[[-44, 8], [44, 8]], [[0, 8], [0, 46]]] };
/** Farby podkladu [zem, tieň kopcov], ozdoby a stromy krajov sú v mapa.json. Kraj bez farby je podzemie. */
const K = MAPA.kraje, JAS = { svadba: ['#a9b070', '#6c7440'] }, STAVBY = MAPA.stavby.map(([re, n, k]) => [new RegExp(re, 'i'), n, k]);
const farba = (id) => K[id]?.zem ?? JAS[id], JAMA = ['#6a5140', '#3c2a20'];
export const podklad = (id) => (farba(id) ?? JAMA)[0];
const OBRUC = new Set(['mesto', 'hrad']);

/** Kresby na jednom obrázku. Kým sa nenačítajú, mapa sa nakreslí bez nich a potom znova. */
const LIST = {};
export function nacitaj(url, meno) { const i = new Image(); LIST[meno] = i; i.src = url; return i.decode().catch(() => { LIST[meno] = null; }); }
export const hotovo = (m = 'kraj') => !!LIST[m]?.complete && LIST[m].naturalWidth > 0;
/** Motív `n` široký `w`, spodkom v bode (x, z). */
export function motiv(c, n, x, z, w, flip) { const m = motivy.kraj[n] ? 'kraj' : 'znaky', q = motivy[m][n]; if (!hotovo(m)) return; const h = w * q[3] / q[2]; if (!flip) c.drawImage(LIST[m], q[0], q[1], q[2], q[3], x - w / 2, z - h, w, h); else { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(LIST[m], q[0], q[1], q[2], q[3], -w / 2, z - h, w, h); c.restore(); } }
export const pomer = (n) => { const q = motivy.kraj[n] ?? motivy.znaky[n]; return q[3] / q[2]; };

const inHome = (H, x, z, e = 0.6) => H.some((h) => { const a = (h.pos[2] ?? 0) * Math.PI / 180, dx = x - h.pos[0], dz = z - h.pos[1], u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(u) < h.size[0] / 2 + e && Math.abs(v) < h.size[1] / 2 + e; });
/** Z kolízií nechá iba to, čo patrí na mapu: múry, veže, skaly, stromy a vodu. Vnútro domov nie. */
export const dolezite = (def, L) => L.filter(([x, z, r, hx, hz, , h]) => !inHome(def.homes ?? [], x, z) && (r ? (h < 0.6 ? r > 2 : h > 4.5 && r < 0.6 ? true : r > 1.3 && h > 1) : Math.max(hx, hz) > 1.7 && h > 2));
export const zoStatik = (S) => S.map((k) => [k.x, k.z, k.r ?? 0, k.hx ?? 0, k.hz ?? 0, k.rot ?? 0, k.h ?? 0, k.strecha ? 1 : 0]);

export function ciara(c, p, w, col) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); for (let i = 0; i < p.length; i++) { const [x, z] = p[i]; if (!i) c.moveTo(x, z); else if (i < p.length - 1) c.quadraticCurveTo(x, z, (x + p[i + 1][0]) / 2, (z + p[i + 1][1]) / 2); else c.lineTo(x, z); } c.stroke(); }
/** Krémová cesta s atramentovým okrajom a tenkými koľajami. */
export function cesty(c, L, w) { c.lineCap = c.lineJoin = 'round'; for (const p of L) ciara(c, p, w + 0.7, 'rgba(61,38,20,.85)'); for (const p of L) ciara(c, p, w, CESTA); c.save(); c.setLineDash([w * 1.1, w * 0.9]); for (const p of L) ciara(c, p, w * 0.1, 'rgba(120,84,44,.55)'); c.restore(); }
/** Voda: modrá plocha s vlnkami. `tvar` položí obrys. */
export function voda(c, tvar, [x0, z0, x1, z1], col = '#4f7f9c', ink = '#22405a') {
  c.save(); c.beginPath(); tvar(); c.fillStyle = col; c.fill(); c.clip(); c.strokeStyle = ink; c.globalAlpha = 0.5; c.lineWidth = 0.16; for (let z = z0, j = 0; z < z1; z += 1.5, j++) { c.beginPath(); for (let x = x0 + (j % 2) * 1.7; x < x1; x += 3.4) { c.moveTo(x, z); c.quadraticCurveTo(x + 0.8, z - 0.75, x + 1.6, z); c.quadraticCurveTo(x + 2.2, z + 0.4, x + 2.7, z); } c.stroke(); }
  c.globalAlpha = 0.55; c.strokeStyle = '#d6e6e6'; c.lineWidth = 1.5; c.beginPath(); tvar(); c.stroke(); c.restore(); c.strokeStyle = INK; c.lineWidth = 0.45; c.beginPath(); tvar(); c.stroke();
}
const kruh = (c, x, z, r) => () => { for (let i = 0; i <= 36; i++) { const a = i / 36 * 6.2832, k = r * (1 + Math.sin(a * 3 + x) * 0.04 + Math.sin(a * 5 + z) * 0.025); if (i) c.lineTo(x + Math.cos(a) * k, z + Math.sin(a) * k); else c.moveTo(x + Math.cos(a) * k, z + Math.sin(a) * k); } };
/** Oblé kopce s jemným šrafovaním, ako ich kreslili starí majstri. */
export function kopce(c, r, n, bod, tien, [a, b] = [9, 22]) {
  c.lineCap = 'round'; for (let i = 0; i < n; i++) {
    const p = bod(r); if (!p) continue; const w = a + r() * (b - a), h = w * (0.16 + r() * 0.16), [x, z] = p, s = (r() - 0.5) * h; const g = c.createLinearGradient(0, z - h, 0, z + h * 1.6); g.addColorStop(0, tien); g.addColorStop(1, `${tien}00`); c.globalAlpha = 0.42; c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, z); c.quadraticCurveTo(x, z - h * 2 + s, x + w / 2, z + s); c.quadraticCurveTo(x, z + h * 2.4, x - w / 2, z); c.fill();
    c.globalAlpha = 0.5; c.strokeStyle = INK; c.lineWidth = 0.24; c.beginPath(); c.moveTo(x - w / 2, z); c.quadraticCurveTo(x, z - h * 2 + s, x + w / 2, z + s); c.stroke(); c.globalAlpha = 0.28; c.lineWidth = 0.15; c.beginPath(); for (let k = 0.14; k < 0.9; k += 0.055 + r() * 0.03) { const X = x - w / 2 + w * k, Z = z + (-h * 2 + s) * 2 * k * (1 - k) + s * k * k, l = h * (0.35 + r() * 0.6); c.moveTo(X, Z + 0.2); c.quadraticCurveTo(X + (k - 0.5) * l * 0.9, Z + l * 0.5, X + (k - 0.5) * l * 1.8, Z + l); } c.stroke();
  } c.globalAlpha = 1;
}
/** Múr z nadhľadu: tmavšia stena, svetlý ochoz a zúbky. */
function mur(c, x, z, hx, hz, rot, h, col = '#c9bd9f', bok = '#8f8063') {
  const e = Math.min(h, 7) * 0.42, C = Math.cos(-rot), S = Math.sin(-rot), P = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => [x + a * C - b * S, z + a * S + b * C]); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 0.28;
  for (let i = 0; i < 4; i++) { const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 4]; if (bx - ax > -0.05) continue; c.fillStyle = bok; c.beginPath(); c.moveTo(ax, az); c.lineTo(bx, bz); c.lineTo(bx, bz - e); c.lineTo(ax, az - e); c.closePath(); c.fill(); c.stroke(); c.save(); c.globalAlpha = 0.35; c.lineWidth = 0.14; c.beginPath(); const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5)); for (const t of [0.34, 0.67]) { c.moveTo(ax, az - e * t); c.lineTo(bx, bz - e * t); } for (let k = 1; k < n; k++) { const t = k / n, y = (k % 3) / 3; c.moveTo(ax + (bx - ax) * t, az + (bz - az) * t - e * y); c.lineTo(ax + (bx - ax) * t, az + (bz - az) * t - e * (y + 0.33)); } c.stroke(); c.restore(); }
  c.fillStyle = col; c.beginPath(); P.forEach(([a, b], i) => (i ? c.lineTo(a, b - e) : c.moveTo(a, b - e))); c.closePath(); c.fill(); c.stroke(); if (Math.min(hx, hz) > 0.7 && Math.max(hx, hz) > 4) { c.save(); c.setLineDash([0.9, 0.9]); c.lineWidth = 0.6; c.globalAlpha = 0.6; c.beginPath(); P.forEach(([a, b], i) => (i ? c.lineTo(a, b - e) : c.moveTo(a, b - e))); c.closePath(); c.stroke(); c.restore(); }
}
function balvan(c, x, z, r, sneh) { const h = r * 1.5; c.fillStyle = sneh ? '#b9c4ca' : '#a09a86'; c.strokeStyle = INK; c.lineWidth = 0.26; c.beginPath(); c.moveTo(x - r, z + r * 0.5); c.lineTo(x - r * 0.8, z - h * 0.4); c.lineTo(x - r * 0.2, z - h); c.lineTo(x + r * 0.55, z - h * 0.75); c.lineTo(x + r, z + r * 0.4); c.quadraticCurveTo(x, z + r * 0.9, x - r, z + r * 0.5); c.fill(); c.stroke(); c.fillStyle = sneh ? '#f6f8f6' : 'rgba(255,248,220,.35)'; c.beginPath(); c.moveTo(x - r * 0.8, z - h * 0.4); c.lineTo(x - r * 0.2, z - h); c.lineTo(x + r * 0.55, z - h * 0.75); c.lineTo(x + r * 0.1, z - h * 0.35); c.closePath(); c.fill(); c.globalAlpha = 0.45; c.lineWidth = 0.15; c.beginPath(); for (let k = 0.15; k < 0.9; k += 0.17) { c.moveTo(x + r * k, z - h * 0.55 * (1 - k)); c.lineTo(x + r * k * 0.9, z + r * 0.45); } c.stroke(); c.globalAlpha = 1; }

/** Hotový kraj bez názvov. `L` sú dôležité kolízie, `volne` nakreslí okraj do stratena (veľká mapa). */
export function kresliKraj(c, id, def, L, { volne = false, polka = 100 } = {}) {
  const r = rng(id.length * 131 + id.charCodeAt(0)), [zemF, tien] = farba(id) ?? JAMA, B = def.bounds, H = def.homes ?? [], P = CESTY[id] ?? [], pod = !farba(id); c.save(); c.lineJoin = 'round'; c.imageSmoothingQuality = 'high';
  if (!volne) { c.fillStyle = zemF; c.fillRect(-polka, -polka, polka * 2, polka * 2); }
  if (pod) { if (B.walk) { for (const w of [2.6, 0]) { c.fillStyle = w ? '#2a1a14' : id === 'ticho' ? '#8d84a4' : '#a5805c'; for (const a of B.walk) { c.beginPath(); if (a.c) c.arc(a.c[0], a.c[1], a.r + w, 0, 7); else c.rect(a.rect[0] - w, a.rect[1] - w, a.rect[2] - a.rect[0] + w * 2, a.rect[3] - a.rect[1] + w * 2); c.fill(); } } } else { c.fillStyle = '#2a1a14'; const X = B.x ?? B.r, Z = B.z ?? B.r; c.fillRect(-X - 1, -Z - 1, X * 2 + 2, Z * 2 + 2); c.fillStyle = id === 'arena' ? '#cfae78' : id === 'kaplnka' ? '#6f9a98' : id === 'hviezdy' ? '#8088b0' : '#b0916a'; c.fillRect(-X, -Z, X * 2, Z * 2); } }
  else if (id !== 'hrad') kopce(c, r, volne ? 0 : Math.round(polka * polka / 110), (q) => [(q() * 2 - 1) * polka, (q() * 2 - 1) * polka], tien);
  if (id === 'mesto') { c.fillStyle = 'rgba(214,190,134,.75)'; c.fillRect(-61, -65, 122, 130); kopce(c, r, 46, (q) => [(q() * 2 - 1) * 54, (q() * 2 - 1) * 58], tien, [6, 12]); }
  if (def.rooms) for (const [k, [x0, z0, x1, z1]] of Object.entries(def.rooms)) { const zel = k === 'zahrady', dvor = ['predhradie', 'dolne', 'horne'].includes(k); c.fillStyle = zel ? '#a3a862' : dvor ? '#d8c89c' : '#c39a6c'; c.fillRect(x0, z0, x1 - x0, z1 - z0); c.save(); c.beginPath(); c.rect(x0, z0, x1 - x0, z1 - z0); c.clip(); c.globalAlpha = 0.16; c.strokeStyle = INK; c.lineWidth = 0.16; if (!zel) { c.beginPath(); const s = dvor ? 3.4 : 2.2; for (let x = x0; x < x1; x += s) { c.moveTo(x, z0); c.lineTo(x, z1); } for (let z = z0; z < z1; z += s) { c.moveTo(x0, z); c.lineTo(x1, z); } c.stroke(); } c.restore(); if (zel) kopce(c, r, 12, (q) => [x0 + 6 + q() * (x1 - x0 - 12), z0 + 6 + q() * (z1 - z0 - 12)], tien, [6, 11]); }
  if (id === 'pristav') voda(c, () => { c.moveTo(-polka * 1.2, -4); for (let x = -56; x <= 56; x += 4) c.lineTo(x, -5 + Math.sin(x * 0.35) * 1.4 + (Math.hypot(x - 38, 0) < 14 ? -12 : 0)); c.lineTo(polka * 1.2, -4); c.lineTo(volne ? 46 : polka * 1.2, -polka * 1.2); c.lineTo(volne ? -46 : -polka * 1.2, -polka * 1.2); c.closePath(); }, [-polka * 1.2, -polka * 1.2, polka * 1.2, 0]);
  if (id === 'les') { for (const [x, z, q] of Object.values(GLADES)) { c.fillStyle = 'rgba(206,204,128,.6)'; c.beginPath(); kruh(c, x, z, q)(); c.fill(); } voda(c, kruh(c, 52, 0, 25), [26, -26, 78, 26]); }
  if (id === 'baziny') for (const [x, z, q] of POOLS) voda(c, kruh(c, x, z, q), [x - q * 1.2, z - q * 1.2, x + q * 1.2, z + q * 1.2], '#5c7a6a', '#263c30');
  if (id === 'mraz') voda(c, kruh(c, 24, 4, 19.5), [2, -18, 46, 26], '#a9cbd8', '#5b8298');
  if (id === 'mesto') { cesty(c, P.slice(2), 4.4); cesty(c, P.slice(0, 2), 7.4); c.fillStyle = CESTA; c.strokeStyle = INK; c.lineWidth = 0.35; c.beginPath(); c.arc(0, 4, 15.5, 0, 7); c.stroke(); c.fill(); c.globalAlpha = 0.25; c.lineWidth = 0.18; for (const q of [12.5, 9, 5]) { c.beginPath(); c.arc(0, 4, q, 0, 7); c.stroke(); } c.globalAlpha = 1; } else cesty(c, P, id === 'pristav' ? 4 : 3);
  if (id === 'pristav') for (const x of [-14, 8]) { c.fillStyle = '#a98a5c'; c.strokeStyle = INK; c.lineWidth = 0.28; c.fillRect(x - 1.9, -34, 3.8, 38); c.strokeRect(x - 1.9, -34, 3.8, 38); c.lineWidth = 0.14; c.beginPath(); for (let z = -33; z < 4; z += 1.2) { c.moveTo(x - 1.9, z); c.lineTo(x + 1.9, z); } c.stroke(); }
  // všetko, čo stojí, sa kreslí odzadu dopredu
  const T = []; for (const k of L) { const [x, z, q, hx, hz, rot, h, st] = k; if (h < 0.6 || (q && id === 'pristav' && z < -8 && x > 30)) continue; if (q) { if (h > 4.5 && q < 0.6) { const V = K[id]?.stromy; if (V) { const n = V[Math.floor(r() * V.length)], w = n === 'zasnezene' ? 7.5 : n === 'smrek' ? 5 : n === 'trstie' ? 5 : 8; T.push([z + 0.6, () => motiv(c, n, x, z + 1, w * (0.85 + (x * 7.3 % 1 + 1) % 1 * 0.4), x * 3 % 2 > 1)]); } } else if (OBRUC.has(id)) T.push([z + q, () => (h > 3 ? motiv(c, 'veza', x, z + q + 0.6, Math.max(5, q * 2.5)) : null)]); else T.push([z + q * 0.5, () => balvan(c, x, z, q * 1.15, id === 'mraz')]); } else if (id === 'pristav' && !st) continue; else if (st) T.push([z + hz, () => motiv(c, (x * 13 + 400) % 3 > 1 ? 'dom' : 'chalupa', x, z + hz + 1, Math.max(hx, hz) * 2.9, x < 0)]); else T.push([z + Math.abs(Math.sin(rot)) * hx + Math.abs(Math.cos(rot)) * hz, () => mur(c, x, z, hx, hz, rot, h)]); }
  H.forEach((h, i) => { const [x, z] = h.pos, w = Math.max(h.size[0], h.size[1] * 0.85), s = STAVBY.find(([re]) => re.test(h.name ?? '')), n = s?.[1] ?? ['dom', 'chalupa', 'dom', 'rad', 'dom'][i % 5]; T.push([z + h.size[1] / 2, () => motiv(c, n, x, z + h.size[1] / 2 + 0.8, w * (s?.[2] ?? 1.55), i % 2 === 1)]); });
  for (const [n, x, z, w, f] of K[id]?.ozdoby ?? []) T.push([z, () => motiv(c, n, x, z, w, f)]);
  T.sort((a, b) => a[0] - b[0]); for (const t of T) t[1](); c.restore();
}
/** Patrí bod do kraja? */
export function vKraji(id, def, x, z, e = 0) { const B = def.bounds; if (id === 'les') return Math.hypot(x, z) < rimAt(x, z) + e; if (B.r) return Math.hypot(x, z) < B.r + e; if (B.walk) return B.walk.some((a) => (a.c ? Math.hypot(x - a.c[0], z - a.c[1]) < a.r + e : x > a.rect[0] - e && x < a.rect[2] + e && z > a.rect[1] - e && z < a.rect[3] + e)); return Math.abs(x) < B.x + e && Math.abs(z) < B.z + e; }
export { pathDist };
