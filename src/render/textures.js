import * as THREE from 'three';
import { clamp, lerp, rng, smooth } from '../core/math.js';

/** Procedurálne dlaždicové textúry: každý recept vracia [r,g,b,výška] pre bod (u,v) v 0..1. */
const SIZE = 512;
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
  rock(u, v) { const g = f(u, v, 4, 16, 6), [d] = cells(u + g * 0.12, v + g * 0.1, 5, 80), r = 1 - Math.abs(f(u, v, 5, 25, 5) * 2 - 1); const k = 0.4 + g * 0.6 + r * 0.25; return [...mul(mix([96, 90, 86], [136, 126, 116], r), k * (0.7 + 0.3 * smooth(0, 0.12, d))), g * 0.5 + r * 0.4 + smooth(0, 0.1, d) * 0.2]; },
  snow(u, v) { const g = f(u, v, 4, 18, 5), h = n(u, v, 256, 5); return [...mul(mix([196, 208, 226], [240, 244, 250], g), 0.88 + h * 0.12), g * 0.8 + h * 0.2]; },
  basalt(u, v) { const [d, id] = cells(u, v, 7, 90), g = f(u, v, 6, 27, 5), e = smooth(0.0, 0.1, d); return [...mix([26, 12, 12], mul(mix([54, 46, 52], [78, 66, 72], id), 0.55 + g * 0.8), e), e * 0.6 + g * 0.4]; },
  cloth(u, v) { const g = f(u, v, 8, 33, 5), h = n(u, v, 128, 12); return [255, 255, 255, g * 0.8 + h * 0.2]; },
};

const cache = new Map();
/** Vráti { map, normalMap }. `tile` = veľkosť dlaždice v metroch (UV sú v metroch). */
export function surface(name, tile = 3, strength = 2.4) {
  if (cache.has(name)) return cache.get(name);
  const N = SIZE, rgba = new Uint8ClampedArray(N * N * 4), h = new Float32Array(N * N), nm = new Uint8ClampedArray(N * N * 4), recipe = RECIPES[name];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, c = recipe(x / N, y / N); h[i] = c[3];
    rgba[i * 4] = c[0]; rgba[i * 4 + 1] = c[1]; rgba[i * 4 + 2] = c[2]; rgba[i * 4 + 3] = clamp(c[3], 0.02, 1) * 255;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, l = h[y * N + ((x - 1 + N) % N)], r = h[y * N + ((x + 1) % N)], u = h[((y - 1 + N) % N) * N + x], d = h[((y + 1) % N) * N + x];
    let nx = (l - r) * strength * 2, ny = (u - d) * strength * 2; const q = 1 / Math.hypot(nx, ny, 1);
    nm[i * 4] = (nx * q * 0.5 + 0.5) * 255; nm[i * 4 + 1] = (ny * q * 0.5 + 0.5) * 255; nm[i * 4 + 2] = (q * 0.5 + 0.5) * 255; nm[i * 4 + 3] = 255;
  }
  const make = (data, srgb) => {
    const t = new THREE.DataTexture(new Uint8Array(data.buffer), N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / tile, 1 / tile); t.needsUpdate = true; return t;
  };
  const out = { map: make(rgba, true), normalMap: make(nm, false) }; cache.set(name, out); return out;
}

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

export const branchTexture = () => canvasTex(256, 256, (g, w, h) => {
  const r = rng(4); g.lineCap = 'round';
  const needle = (x, y, a, l) => { const k = 0.6 + r() * 0.7; g.strokeStyle = `rgb(${44 * k | 0},${70 * k | 0},${38 * k | 0})`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); };
  const twig = (x, y, a, len) => { g.strokeStyle = '#3a2a1c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke(); for (let i = 0; i < len / 2.2; i++) { const t = i / (len / 2.2), px = x + Math.cos(a) * len * t, py = y + Math.sin(a) * len * t; for (const s of [-1, 1]) needle(px, py, a + s * (0.7 + r() * 0.5), 20 * (1.1 - t * 0.6)); } };
  for (let i = 0; i < 9; i++) { const t = i / 9; for (const s of [-1, 1]) twig(128, 250 - t * 210, -Math.PI / 2 + s * (1.0 - t * 0.35), 105 * (1 - t * 0.72)); }
  twig(128, 250, -Math.PI / 2, 236);
});
export const grassTexture = () => canvasTex(128, 128, (g, w, h) => {
  const r = rng(9); for (let i = 0; i < 46; i++) { const x = 14 + r() * 100, k = 0.6 + r() * 0.7, H = 50 + r() * 70, b = (r() - 0.5) * 44; g.fillStyle = `rgb(${104 * k | 0},${112 * k | 0},${50 * k | 0})`; g.beginPath(); g.moveTo(x - 3, h); g.quadraticCurveTo(x, h - H * 0.6, x + b, h - H); g.quadraticCurveTo(x + 2, h - H * 0.5, x + 3, h); g.fill(); }
});
export const glowTexture = () => canvasTex(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.35, 'rgba(255,255,255,.45)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
