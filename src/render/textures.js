import * as THREE from 'three';
import { clamp, lerp, rng, smooth } from '../core/math.js';

/** Procedurálne dlaždicové textúry: každý recept vracia [r,g,b,výška] pre bod (u,v) v 0..1. */
const SIZE = 128; // iba náhrada, kým sa stiahnu skutočné povrchy
const lattice = new Float32Array(65536); { const r = rng(7); for (let i = 0; i < 65536; i++) lattice[i] = r(); }
const at = (x, y, p, s) => lattice[(((x % p) + p) % p + (((y % p) + p) % p) * 157 + s * 911) & 65535];
function n(u, v, p, s = 0) {
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let a = x - xi, b = y - yi;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  return lerp(lerp(at(xi, yi, p, s), at(xi + 1, yi, p, s), a), lerp(at(xi, yi + 1, p, s), at(xi + 1, yi + 1, p, s), a), b);
}
const f = (u, v, p, s = 0, o = 4) => { let a = 0.5, r = 0, t = 0; for (let i = 0; i < o; i++) { r += a * n(u, v, p << i, s + i); t += a; a *= 0.55; } return r / t; };
/** Tehlová mriežka s posunom riadkov → [vzdialenosť od škáry, id]. */
function bricks(u, v, cols, rows, jitter = 0.12) {
  const y = v * rows, row = Math.floor(y); const x = u * cols + (row % 2) * 0.5 + (at(row, 3, rows, 5) - 0.5) * 0.3; const col = Math.floor(x);
  const id = at(((col % cols) + cols) % cols, row, 97, 11);
  const fx = x - col, fy = y - row, w = (id - 0.5) * jitter;
  return [Math.min(Math.min(fx - 0, 1 - fx + w * 0) / cols, Math.min(fy, 1 - fy) / rows), id];
}
function cells(u, v, p, s = 0) {
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, dx = cx + 0.15 + at(cx, cy, p, s) * 0.7 - x, dy = cy + 0.15 + at(cx, cy, p, s + 1) * 0.7 - y, d = Math.hypot(dx, dy);
    if (d < d1) { d2 = d1; d1 = d; id = at(cx, cy, p, s + 2); } else if (d < d2) d2 = d;
  }
  return [d2 - d1, id, d1];
}
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const RECIPES = {
  stone(u, v) { const [d, id] = bricks(u, v, 5, 8), g = f(u, v, 8, 1, 5), e = smooth(0.001, 0.014, d + (g - 0.5) * 0.008); const c = mul(mix([118, 112, 106], [150, 140, 128], id), 0.68 + g * 0.6); const moss = smooth(0.56, 0.75, f(u, v, 4, 20)); return [...mix(mix([52, 48, 44], c, e), [74, 82, 50], moss * 0.4), e * 0.7 + g * 0.3 + id * 0.12]; },
  wood(u, v) { const p = v * 6, k = Math.floor(p), id = at(k, 2, 64, 3), fy = p - k; const gr = f(u * 1 + id, v * 1, 4, k + 2, 3) * 0.4 + n(u, v, 128, k) * 0.12 + n(u * 0.25 + id, v, 64, 9) * 0.5; const e = smooth(0, 0.07, Math.min(fy, 1 - fy)); return [...mul(mix([84, 56, 34], [122, 86, 54], id * 0.6 + gr * 0.4), (0.55 + gr * 0.75) * (0.35 + 0.65 * e)), e * 0.7 + gr * 0.3]; },
  plaster(u, v) { const g = f(u, v, 5, 4, 5), s = f(u, v, 3, 40, 3), cr = cells(u, v, 5, 60)[0]; const e = smooth(0.0, 0.025, cr) * 0.25 + 0.75; return [...mul(mix([176, 160, 134], [214, 200, 172], g), (0.78 + s * 0.35) * lerp(1, e, smooth(0.5, 0.7, s))), g * 0.5 + e * 0.5]; },
  roof(u, v) { const [d0, id] = bricks(u, v, 12, 12); const row = v * 12 - Math.floor(v * 12), g = f(u, v, 16, 6, 3); const e = smooth(0, 0.007, d0); return [...mul(mix([92, 52, 40], [138, 82, 58], id), (0.5 + g * 0.6) * (0.45 + 0.55 * e) * (0.75 + row * 0.35)), row * 0.7 * e + g * 0.15 + id * 0.1]; },
  slate(u, v) { const [d0, id] = bricks(u, v, 14, 14); const row = v * 14 - Math.floor(v * 14), g = f(u, v, 16, 6, 3); const e = smooth(0, 0.006, d0); return [...mul(mix([58, 66, 82], [88, 96, 112], id), (0.55 + g * 0.6) * (0.45 + 0.55 * e) * (0.75 + row * 0.35)), row * 0.7 * e + g * 0.15 + id * 0.1]; },
  cobble(u, v) { const [d, id, c] = cells(u, v, 11, 30), g = f(u, v, 16, 8, 3), e = smooth(0.03, 0.22, d); return [...mix([58, 50, 40], mul(mix([112, 104, 96], [150, 138, 122], id), 0.65 + g * 0.6), e), e * (0.85 - c * 0.35) + g * 0.15]; },
  grass(u, v) { const g = f(u, v, 6, 12, 5), h = n(u, v, 170, 2) * 0.6 + n(u, v, 256, 3) * 0.4, s = f(u, v, 3, 50, 3); return [...mul(mix([50, 60, 26], [96, 98, 44], g * 0.6 + h * 0.4), (0.62 + h * 0.6) * (0.75 + s * 0.4)), h * 0.6 + g * 0.4]; },
  dirt(u, v) { const g = f(u, v, 6, 14, 5), [d, id, c] = cells(u, v, 20, 70), st = id > 0.7 ? smooth(0.3, 0.12, c) : 0; return [...mix(mul([98, 76, 52], 0.55 + g * 0.8), [128, 118, 104], st * 0.8), g * 0.6 + st * 0.5]; },
  trail(u, v) { const g = f(u, v, 6, 14, 5), [d, id, c] = cells(u, v, 16, 71), st = id > 0.45 ? smooth(0.34, 0.14, c) : 0; return [...mix(mul([112, 96, 74], 0.55 + g * 0.8), [146, 138, 122], st * 0.85), g * 0.5 + st * 0.5]; },
  rock(u, v) { const g = f(u, v, 4, 16, 6), [d] = cells(u + g * 0.12, v + g * 0.1, 5, 80), r = 1 - Math.abs(f(u, v, 5, 25, 5) * 2 - 1); const k = 0.4 + g * 0.6 + r * 0.25; return [...mul(mix([96, 90, 86], [136, 126, 116], r), k * (0.7 + 0.3 * smooth(0, 0.12, d))), g * 0.5 + r * 0.4 + smooth(0, 0.1, d) * 0.2]; },
  snow(u, v) { const g = f(u, v, 4, 18, 5), h = n(u, v, 256, 5); return [...mul(mix([196, 208, 226], [240, 244, 250], g), 0.88 + h * 0.12), g * 0.8 + h * 0.2]; },
  sand(u, v) { const g = f(u, v, 4, 19, 4), w = 0.5 + 0.5 * Math.sin((v * 26 + g * 3) * 6.283), h = n(u, v, 256, 6); return [...mul(mix([176, 146, 104], [206, 176, 130], g), 0.86 + w * 0.08 + h * 0.1), w * 0.6 + g * 0.4]; },
  sandstone(u, v) { const [d, id] = bricks(u, v, 4, 6), g = f(u, v, 8, 3, 5), e = smooth(0.0, 0.008, d); return [...mul(mix([186, 156, 118], [206, 178, 138], id * 0.5 + g * 0.5), (0.8 + g * 0.3) * (0.78 + 0.22 * e)), e * 0.7 + g * 0.3]; },
  basalt(u, v) { const [d, id] = cells(u, v, 7, 90), g = f(u, v, 6, 27, 5), e = smooth(0.0, 0.1, d); return [...mix([26, 12, 12], mul(mix([54, 46, 52], [78, 66, 72], id), 0.55 + g * 0.8), e), e * 0.6 + g * 0.4]; },
  bark(u, v) { const g = f(u, v * 0.3, 14, 44, 4), h = n(u, v * 0.4, 40, 45); return [...mul([92, 72, 56], 0.4 + g * 0.6 + h * 0.3), g * 0.7 + h * 0.3]; },
  cloth(u, v) { const g = f(u, v, 8, 33, 5), h = n(u, v, 128, 12); return [255, 255, 255, g * 0.8 + h * 0.2]; },
};

const cache = new Map();
/** Jednoduchý povrch bez sťahovania; priehľadnosť nesie výšku. */
export function surface(name) {
  if (cache.has(name)) return cache.get(name);
  const N = SIZE, d = new Uint8Array(N * N * 4), recipe = RECIPES[name];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, c = recipe(x / N, y / N); d[i] = clamp(c[0], 0, 255); d[i + 1] = clamp(c[1], 0, 255); d[i + 2] = clamp(c[2], 0, 255); d[i + 3] = clamp(c[3], 0.02, 1) * 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; cache.set(name, t); return t;
}

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export const branchTexture = () => canvasTex(512, 512, (g) => {
  const r = rng(4); g.lineCap = 'round'; g.scale(2, 2);
  const needle = (x, y, a, l, d) => { const k = (0.45 + r() * 0.5) * d; g.strokeStyle = `rgb(${50 * k | 0},${84 * k | 0},${44 * k | 0})`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l + 1.5); g.stroke(); };
  const twig = (x, y, a, len) => { g.strokeStyle = '#33251a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); const N = len * 1.15; for (let i = 0; i < N; i++) { const t = i / N, px = x + Math.cos(a) * len * t, py = y + Math.sin(a) * len * t; for (const s of [-1, 1]) needle(px, py, a + s * (0.55 + r() * 0.6), 15 * (1.15 - t * 0.55) * (0.7 + r() * 0.5), 0.75 + t * 0.6 + r() * 0.2); } };
  for (let i = 0; i < 12; i++) { const t = i / 12; for (const s of [-1, 1]) twig(128, 250 - t * 212, -Math.PI / 2 + s * (1.02 - t * 0.4 + (r() - 0.5) * 0.12), 108 * (1 - t * 0.74) * (0.85 + r() * 0.2)); }
  twig(128, 252, -Math.PI / 2, 236);
});
export const grassTexture = () => canvasTex(256, 256, (g, w, h) => {
  const r = rng(9); for (let i = 0; i < 95; i++) { const x = 18 + r() * 220, k = 0.45 + (i / 95) * 0.6 + r() * 0.2, H = 70 + r() ** 1.4 * 175, b = (r() - 0.5) * 95, dry = r() < 0.2, W = 2.2 + r() * 2.6, gr = g.createLinearGradient(0, h, 0, h - H); const c = dry ? [150, 128, 66] : [92, 112, 44]; gr.addColorStop(0, `rgb(${c[0] * k * 0.35 | 0},${c[1] * k * 0.35 | 0},${c[2] * k * 0.35 | 0})`); gr.addColorStop(1, `rgb(${c[0] * k * 1.25 | 0},${c[1] * k * 1.2 | 0},${c[2] * k | 0})`); g.fillStyle = gr; g.beginPath(); g.moveTo(x - W, h); g.quadraticCurveTo(x - W * 0.3, h - H * 0.6, x + b, h - H); g.quadraticCurveTo(x + W * 0.8, h - H * 0.5, x + W, h); g.fill(); if (r() < 0.05) { g.fillStyle = '#e8d8a0'; g.beginPath(); g.arc(x + b, h - H, 4, 0, 7); g.fill(); } }
});
/** Vetvička s oválnymi lístkami iba v odtieňoch sivej; farbu dáva krík. */
export const listTexture = () => canvasTex(256, 256, (g) => {
  const r = rng(12), list = (x, y, a, l) => { const k = 150 + r() * 95 | 0, w = l * (0.3 + r() * 0.1); g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(0, -w, 0, w); q.addColorStop(0, `rgb(${k},${k},${k})`); q.addColorStop(0.49, `rgb(${k},${k},${k})`); q.addColorStop(0.51, `rgb(${k * 0.72 | 0},${k * 0.72 | 0},${k * 0.72 | 0})`); q.addColorStop(1, `rgb(${k * 0.8 | 0},${k * 0.8 | 0},${k * 0.8 | 0})`); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.35, -w * 1.5, l, 0); g.quadraticCurveTo(l * 0.35, w * 1.5, 0, 0); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.92, 0); g.stroke(); g.restore(); };
  for (let v = 0; v < 6; v++) { const a = v * 1.047 + 0.3, dx = Math.cos(a), dy = Math.sin(a); g.strokeStyle = '#6a6058'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + dx * 88, 128 + dy * 88); g.stroke(); for (let i = 0; i < 5; i++) for (const s of [1, -1]) list(128 + dx * (16 + i * 17), 128 + dy * (16 + i * 17), a + s * (0.95 - i * 0.09 + r() * 0.3), 40 - i * 2.5 + r() * 8); list(128 + dx * 82, 128 + dy * 82, a, 40); }
});
export const glowTexture = () => canvasTex(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.35, 'rgba(255,255,255,.45)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });

/** Detail materiálov postáv: vrstvy 0 látka, 1 koža, 2 oceľ, 3 krúžky, 4 rytina, 5 kožušina, 6 drevo, 7 prešívanica. R výška, G a B sklon výšky, A veľké škvrny. */
export const SURF = { cloth: 0, leather: 1, steel: 2, mail: 3, engraved: 4, fur: 5, wood: 6, quilt: 7 };
let detail;
/** Rovnaké vrstvy ako detailArray v dvojnásobnom rozlíšení: látka, koža, oceľ, srsť a drevo z fotografií, krúžky, rytina a prešívanie z výpočtu. */
export async function fineArray(bitmap) {
  const S = 512, L = 8, base = detailArray().image.data, url = Object.values(import.meta.glob('../assets/povrch/latky.webp', { query: '?url', import: 'default', eager: true }))[0], img = await bitmap(url, false), cv = document.createElement('canvas'); cv.width = S; cv.height = S * 6; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); img.close?.(); const px = g.getImageData(0, 0, S, S * 6).data, d = new Uint8Array(S * S * 4 * L), from = [0, 1, 2, -1, -1, 3, 4, -1];
  for (let l = 0; l < L; l++) {
    const b = l * S * S, h = new Float32Array(S * S), k = from[l], low = (x, y, c) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, q = (i, j) => base[(l * 65536 + ((Y + j) & 255) * 256 + ((X + i) & 255)) * 4 + c]; return (q(0, 0) * (1 - fx) + q(1, 0) * fx) * (1 - fy) + (q(0, 1) * (1 - fx) + q(1, 1) * fx) * fy; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, p = (Math.max(k, l === 7 ? 5 : 2) * S * S + i) * 4; h[i] = k >= 0 ? px[p] : low(x / 2, y / 2, 0) + (px[p] - 128) * (l === 7 ? 0.35 : 0.12); const o = (b + i) * 4; d[o] = clamp(h[i], 0, 255); d[o + 3] = low(x / 2, y / 2, 3); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (b + y * S + x) * 4, at = (X, Y) => h[((Y + S) % S) * S + ((X + S) % S)]; d[o + 1] = clamp(128 + (at(x + 1, y) - at(x - 1, y)), 0, 255); d[o + 2] = clamp(128 + (at(x, y + 1) - at(x, y - 1)), 0, 255); }
    await new Promise((ok) => setTimeout(ok)); // po vrstvách, aby sa obraz nezasekol
  }
  const t = new THREE.DataArrayTexture(d, S, S, L); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function detailArray() {
  if (detail) return detail; const S = 256, L = 8, d = new Uint8Array(S * S * 4 * L), T2 = Math.PI * 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const curl = (x, y, r, a, dir, w) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, q = a + dir * t * 7.2, rr = r * (1 - t * 0.86), px = x + ox + Math.cos(q) * rr, py = y + oy + Math.sin(q) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.strokeStyle = '#1c1c1c'; g.lineWidth = w; g.stroke(); g.beginPath(); g.ellipse(x + ox + Math.cos(a + dir * 0.9) * r * 1.12, y + oy + Math.sin(a + dir * 0.9) * r * 1.12, r * 0.24, r * 0.09, a + dir * 1.9, 0, 7); g.fillStyle = '#262626'; g.fill(); } };
  for (const [x, y, r, a, s] of [[64, 64, 50, 0, 1], [192, 64, 50, 3.14, -1], [64, 192, 50, 3.14, -1], [192, 192, 50, 0, 1], [128, 128, 26, 1.5, 1], [0, 128, 26, 4.7, -1], [128, 0, 26, 4.7, 1], [0, 0, 26, 1.5, -1]]) curl(x, y, r, a, s, 6);
  const eng = g.getImageData(0, 0, S, S).data; const scr = new Float32Array(S * S), rr = rng(12); for (let i = 0; i < 260; i++) { let x = rr() * S, y = rr() * S; const a = rr() * T2, l = 8 + rr() * 60, k = 0.15 + rr() * 0.5; for (let j = 0; j < l; j++) { scr[((y | 0) & 255) * S + ((x | 0) & 255)] = k; x += Math.cos(a); y += Math.sin(a); } }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, q = y * S + x, big = f(u, v, 3, 70, 4), fine = n(u, v, 128, 71), mid = f(u, v, 8, 72, 4);
    const put = (l, h) => { const o = (l * S * S + q) * 4; d[o] = clamp(h, 0, 1) * 255; d[o + 3] = clamp(big * 1.5 - 0.25, 0, 1) * 255; };
    const wx = Math.sin(u * T2 * 32), wy = Math.sin(v * T2 * 32), over = Math.sign(Math.sin(u * T2 * 16) * Math.sin(v * T2 * 16)); put(0, 0.5 + 0.2 * (over > 0 ? Math.abs(wx) : Math.abs(wy)) + (mid - 0.5) * 0.5 + (fine - 0.5) * 0.25, 0.5 + (mid - 0.5));
    const [cd] = cells(u + mid * 0.02, v, 26, 73), [c2] = cells(u, v, 6, 74); put(1, 0.3 + smooth(0, 0.35, cd) * 0.35 + mid * 0.35 - smooth(0.05, 0, c2) * 0.3, 0.35 + mid * 0.5);
    const dent = f(u, v, 5, 75, 3); put(2, 0.55 + (dent - 0.5) * 0.5 - scr[q] * 0.5 + (fine - 0.5) * 0.08, 0.35 + mid * 0.5 + scr[q] * 0.4);
    let h = 0; for (const [ox, oy, tl] of [[0, 0, 1], [0.5, 0.5, -1]]) { const rx = ((u * 12 + ox) % 1) - 0.5, ry = ((v * 12 + oy) % 1) - 0.5, rd = Math.abs(Math.hypot(rx, ry * 1.15) - 0.34); h = Math.max(h, smooth(0.15, 0.02, rd) * (0.75 + 0.25 * tl * ry * 2)); } put(3, h, 0.7 - h * 0.4);
    const e = eng[q * 4] / 128; put(4, e * 0.6 + (dent - 0.5) * 0.25 - scr[q] * 0.2, 0.75 - e * 0.35 + mid * 0.2);
    put(5, n(u, v * 0.12, 96, 76) * 0.6 + f(u, v * 0.5, 16, 77, 3) * 0.5, 0.8); put(6, f(u, v * 0.14, 24, 78, 3) * 0.75 + n(u, v * 0.3, 90, 79) * 0.25, 0.6 + mid * 0.3);
    const qv = Math.abs(((u * 4) % 1) - 0.5) * 2; put(7, Math.sqrt(1 - qv * qv * 0.92) * 0.75 + (mid - 0.5) * 0.25 + (over > 0 ? 0.03 : 0), 0.75);
  }
  for (let l = 0; l < L; l++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const b = l * S * S, o = (b + y * S + x) * 4, h = (X, Y) => d[(b + ((Y + S) % S) * S + ((X + S) % S)) * 4]; d[o + 1] = clamp(128 + (h(x + 1, y) - h(x - 1, y)) * 0.5, 0, 255); d[o + 2] = clamp(128 + (h(x, y + 1) - h(x, y - 1)) * 0.5, 0, 255); }
  detail = new THREE.DataArrayTexture(d, S, S, L); detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.minFilter = THREE.LinearMipmapLinearFilter; detail.magFilter = THREE.LinearFilter; detail.generateMipmaps = true; detail.anisotropy = 4; detail.needsUpdate = true; return detail;
}
