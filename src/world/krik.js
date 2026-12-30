import * as THREE from 'three';
import { listTexture } from '../render/textures.js';
import { rng } from '../core/math.js';

/** Listnaté kríky: vetvičky s lístkami na kartičkách, ktoré držia normálu celého kríka, aby svetlo sadalo na objem a nie na každú kartičku zvlášť. */
const LITE = !!globalThis.matchMedia?.('(pointer: coarse)').matches, V = new THREE.Vector3(), N = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), C = new THREE.Color();
/** Lístky majú v textúre iba odtieň sivej, farbu dáva vrchol. */
export function listMaterial(wind) {
  const m = new THREE.MeshStandardMaterial({ map: listTexture(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.72 }); m.customProgramCacheKey = () => 'odotia-list';
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 q=(modelMatrix*vec4(position,1.)).xyz; float w=sin(uT*1.7+q.x*.8+q.z*.6)*.6+sin(uT*4.1+q.x*3.1+q.y*2.3)*.4; transformed.xz+=vec2(w,w*.6)*.012; }');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 q=vMapUv*vec2(textureSize(map,0)); float l=.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))); diffuseColor.a*=1.+max(0.,l)*.28; }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.05;');
  }; return m;
}
/** Jedna geometria z mnohých vetvičiek. `L`: [x, y, z, nx, ny, nz, veľkosť, farba, jas]. */
export function listie(k, L, mat = 'list') {
  const n = L.length, p = new Float32Array(n * 12), q = new Float32Array(n * 12), u = new Float32Array(n * 8), c = new Float32Array(n * 12), ix = [], r = k.r;
  L.forEach(([x, y, z, nx, ny, nz, s, farba, jas = 1], i) => {
    N.set(nx, ny, nz).normalize(); V.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.1).add(N).normalize(); X.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(V).normalize(); Y.crossVectors(V, X); N.y += 0.25; N.normalize(); C.set(farba); const j = jas * (0.8 + r() * 0.4), zl = (r() - 0.5) * 0.16;
    for (let a = 0; a < 4; a++) { const e = (a & 1 ? 0.5 : -0.5) * s, f = (a & 2 ? 0.5 : -0.5) * s, o = i * 12 + a * 3; p[o] = x + X.x * e + Y.x * f; p[o + 1] = y + X.y * e + Y.y * f; p[o + 2] = z + X.z * e + Y.z * f; q[o] = N.x; q[o + 1] = N.y; q[o + 2] = N.z; c[o] = C.r * j * (1 + zl); c[o + 1] = C.g * j; c[o + 2] = C.b * j * (1 - zl); u[i * 8 + a * 2] = a & 1; u[i * 8 + a * 2 + 1] = a >> 1; } const o = i * 4; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix); k.add(mat, g, 0, 0, 0, 0, 0, 0, '#ffffff', { uv: false, farby: c });
}
const KVET = [];
/** Rozkvitnutá ruža: tri vence prehnutých lupienkov okolo púčika. */
function ruzaGeo(i) {
  if (KVET[i]) return KVET[i].clone(); const pos = [], idx = [], r = rng(400 + i), S = LITE ? 1 : 2;
  for (const [pocet, sirka, dlzka, sklon, od] of LITE ? [[5, 0.95, 0.72, 1.15, 0.12], [4, 0.72, 0.62, 0.5, 0.06]] : [[5, 0.95, 0.74, 1.25, 0.14], [5, 0.8, 0.68, 0.78, 0.1], [4, 0.6, 0.6, 0.36, 0.05]]) for (let j = 0; j < pocet; j++) {
    const a = (j + r() * 0.3 + pocet * 0.17) / pocet * 6.283, b = pos.length / 3, W = S * 2, H = 3, ca = Math.cos(a), sa = Math.sin(a);
    for (let v = 0; v <= H; v++) for (let w = 0; w <= W; w++) { const t = v / H, e = (w / W - 0.5) * 2, uhol = sklon * (0.35 + t * 0.9), pol = od + Math.sin(uhol) * dlzka * t * 0.8, y = Math.cos(uhol) * dlzka * t, s = e * sirka * 0.5 * Math.sin(0.5 + t * 2.1), ohyb = e * e * 0.16 * (1 - t * 0.4), x = pol - ohyb; pos.push(x * ca - s * sa, y - 0.08 + (t > 0.9 ? -Math.abs(e) * 0.07 : 0), x * sa + s * ca); }
    for (let v = 0; v < H; v++) for (let w = 0; w < W; w++) { const q = b + v * (W + 1) + w; idx.push(q, q + 1, q + W + 1, q + W + 1, q + 1, q + W + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); KVET[i] = g; return g.clone();
}
/** Hlavička ruže polomeru `s`, otočená smerom (nx, ny, nz). Pri srdci je tmavšia, na okrajoch lupienkov svetlejšia. */
export function ruza(k, x, y, z, s, farba, nx = 0, ny = 1, nz = 0) {
  const g = ruzaGeo(Math.floor(k.r() * 4)), p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color(farba), j = 0.85 + k.r() * 0.3; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)), t = Math.min(1, 0.32 + d * 1.15) * j; c[i * 3] = a.r * t; c[i * 3 + 1] = a.g * t; c[i * 3 + 2] = a.b * t; }
  g.scale(s, s, s).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y.set(0, 1, 0), N.set(nx, ny, nz).normalize())); k.add('flag', g, x, y, z, 0, 0, 0, farba, { uv: false, farby: c });
  const b = new THREE.SphereGeometry(s * 0.2, 7, 5).scale(1, 1.4, 1).translate(N.x * s * 0.25, N.y * s * 0.25, N.z * s * 0.25); k.add('flag', b, x, y, z, 0, 0, 0, a.clone().multiplyScalar(0.55));
}
const ZELENE = ['#8cc45c', '#78b050', '#a4d468', '#66a048'], RUZE = ['#c4142c', '#d02840', '#e8d8dc', '#a01430'];
/** Strihaný živý plot so zaoblenými hranami a popínavými ružami. Strany w, d v metroch. */
export function plot(k, x, z, w, d, { h = 1.32, ruze = 0.55 } = {}) {
  const r = k.r, L = [], hx = w / 2, hz = d / 2, m2 = LITE ? 17 : 34, S = LITE ? 0.42 : 0.31, plochy = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0]];
  k.box('flag', x, -0.05, z, w - 0.26, h - 0.08, d - 0.26, '#1c2c14', 0, { ao: 0.4 });
  const bod = (n) => { const a = (r() - 0.5) * 2, b = (r() - 0.5) * 2, X = n[0] ? n[0] * hx : a * hx, Z = n[2] ? n[2] * hz : (n[0] ? a : b) * hz, Y = n[1] ? h : (b * 0.5 + 0.5) * h; V.set(X, Y, Z); /* zaoblenie horných a bočných hrán */ const R = 0.2, qx = Math.max(-hx + R, Math.min(hx - R, X)), qz = Math.max(-hz + R, Math.min(hz - R, Z)), qy = Math.min(h - R, Y), dx = X - qx, dy = Y - qy, dz = Z - qz, l = Math.hypot(dx, dy, dz) || 1, v = R + (r() - 0.6) * 0.09 + Math.sin(X * 2.3 + Z * 1.7 + Y * 2) * 0.03; return [x + qx + dx / l * v, qy + dy / l * v, z + qz + dz / l * v, dx / l, dy / l, dz / l]; };
  for (const n of plochy) { const A = n[1] ? w * d : n[0] ? d * h : w * h; for (let i = 0; i < A * m2; i++) { const b = bod(n), t = b[1] / h; L.push([...b, S * (0.75 + r() * 0.6), ZELENE[Math.floor(r() * 4)], 0.5 + t * 0.62]); } }
  listie(k, L); const dlhy = Math.max(w, d); for (let i = 0; i < dlhy * ruze * 2.4; i++) { const n = plochy[r() < 0.35 ? 4 : w > d ? (r() < 0.5 ? 0 : 1) : 2 + (r() < 0.5 ? 0 : 1)], b = bod(n); if (b[1] < 0.35) continue; ruza(k, b[0] + b[3] * 0.06, b[1] + b[4] * 0.06, b[2] + b[5] * 0.06, 0.085 + r() * 0.04, RUZE[Math.floor(r() * 2)], b[3], b[4] + 0.35, b[5]); }
  k.solidBox(x, z, hx, hz, h);
}
/** Ružový ker: košatá kopa lístia a na nej otvorené kvety. */
export function ruzovyKer(k, x, z, s = 1, farba = RUZE[Math.floor(k.r() * 4)]) {
  const r = k.r, L = [], n = LITE ? 14 : 30, R = 0.42 * s; for (let i = 0; i < n; i++) { const a = r() * 6.283, v = r() ** 0.7, d = Math.sqrt(1 - v * v), q = R * (0.7 + r() * 0.4), nx = Math.sin(a) * d, nz = Math.cos(a) * d; L.push([x + nx * q, 0.08 + v * q * 1.15, z + nz * q, nx, v + 0.2, nz, (LITE ? 0.36 : 0.27) * s, ZELENE[Math.floor(r() * 4)], 0.45 + v * 0.7]); } listie(k, L);
  for (let i = 0, m = 3 + Math.floor(r() * 4); i < m; i++) { const a = i / m * 6.283 + r(), v = 0.45 + r() * 0.55, d = Math.sqrt(1 - v * v), q = R * 1.12, nx = Math.sin(a) * d, nz = Math.cos(a) * d; ruza(k, x + nx * q, 0.12 + v * q * 1.2, z + nz * q, (0.085 + r() * 0.045) * s, farba, nx, v + 0.5, nz); }
}
