import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surface, branchTexture, grassTexture, glowTexture } from '../render/textures.js';
import { clamp, fbm, lerp, noise, rng, smooth } from '../core/math.js';

/** Dotykové zariadenia dostanú redší porast a stromy bez tieňa. */
const LITE = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const TILE = { stone: 3.2, wood: 2, plaster: 3, roof: 2.6, slate: 2.6, rock: 7, basalt: 6, cobble: 3.5, grass: 5, dirt: 4.5, snow: 7 };
const mats = {};
export function material(name) {
  if (mats[name]) return mats[name];
  if (name === 'glow') return (mats.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }));
  if (name === 'metal') return (mats.metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.5 }));
  if (name === 'flag') return (mats.flag = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  const m = new THREE.MeshStandardMaterial({ ...surface(name, TILE[name]), vertexColors: true, roughness: name === 'slate' ? 0.6 : 0.92, metalness: 0 }); m.normalScale.setScalar(1.35); weathered(m, name); return (mats[name] = m);
}
/** Rozbije opakovanie dlaždíc: veľké škvrny, zatečeniny pod hranami, mach pri zemi a lesk vlhkého kameňa. */
function weathered(m, name) {
  const stone = ['stone', 'rock', 'basalt', 'cobble'].includes(name) ? 1 : 0;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWq=(modelMatrix*vec4(position,1.)).xyz; vWn=mat3(modelMatrix)*normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWq; varying vec3 vWn; float gWet; ${NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 wq=abs(vWn.y)>.6?vWq.xz:(abs(vWn.x)>abs(vWn.z)?vWq.zy:vWq.xy); float m1=ff(wq*.21+3.),m2=ff(wq*.9+11.); diffuseColor.rgb*=.66+m1*.62; diffuseColor.rgb*=mix(vec3(1.06,.98,.9),vec3(.92,.99,1.07),m2);
        float wall=1.-smoothstep(.3,.7,abs(vWn.y)); float drip=smoothstep(.52,.78,nn(vec2(wq.x*2.6,wq.y*.17)))*wall; diffuseColor.rgb*=1.-drip*.3; gWet=0.;
        ${stone ? 'float moss=smoothstep(.5,.72,m2*.6+m1*.55)*(wall*smoothstep(2.6,.0,vWq.y)*.75+(1.-wall)*.35); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.135,.05)*(.6+m2),moss*.62);' : ''}
        ${name === 'cobble' ? 'gWet=smoothstep(.50,.66,m1)*.85; diffuseColor.rgb*=1.-gWet*.42;' : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,gWet);');
  };
  m.customProgramCacheKey = () => 'odotia-w-' + (name === 'cobble' ? 2 : stone);
}
const NOISE = 'float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);} float ff(vec2 p){return nn(p)*.5+nn(p*2.1+3.)*.28+nn(p*4.3+9.)*.15;}';
/** UV v metroch podľa normály, aby textúry sedeli na každom kvádri. */
function boxUV(g) { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay > ax && ay > az) { u[i * 2] = p.getX(i); u[i * 2 + 1] = p.getZ(i); } else if (ax > az) { u[i * 2] = p.getZ(i); u[i * 2 + 1] = p.getY(i); } else { u[i * 2] = p.getX(i); u[i * 2 + 1] = p.getY(i); } } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }

/** Zbiera statickú geometriu podľa materiálu a na konci ju zlúči do pár meshov. */
export class Kit {
  constructor(map, seed = 1) { this.map = map; this.parts = {}; this.r = rng(seed); this.lights = []; this.group = new THREE.Group(); this.tick = []; this.stack = [new THREE.Matrix4()]; this.yaw = 0; this.ox = 0; this.oz = 0; }
  /** Lokálny súradnicový systém: všetko vo fn sa posunie a otočí. */
  at(x, y, z, yaw, fn) { const m = new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), ONE), prev = { yaw: this.yaw, ox: this.ox, oz: this.oz }; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.ox += x * c + z * s; this.oz += -x * s + z * c; this.yaw += yaw; this.stack.push(this.stack.at(-1).clone().multiply(m)); fn(this); this.stack.pop(); Object.assign(this, prev); }
  world(x, z) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.ox + x * c + z * s, this.oz - x * s + z * c]; }
  add(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, color = '#ffffff', { uv = true, vary = 0.12, ao = 0 } = {}) {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (uv) boxUV(g); M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE); g.applyMatrix4(M4);
    const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), base = new THREE.Color(color), k0 = 1 - vary + this.r() * vary * 2; let lo = Infinity, hi = -Infinity; if (ao) for (let i = 0; i < n; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
    for (let i = 0; i < n; i++) { const k = k0 * (ao ? 1 - ao * (1 - (p.getY(i) - lo) / (hi - lo || 1)) : 1); c[i * 3] = base.r * k; c[i * 3 + 1] = base.g * k; c[i * 3 + 2] = base.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.applyMatrix4(this.stack.at(-1)); (this.parts[mat] ??= []).push(g); return this;
  }
  box(mat, x, y, z, w, h, d, color, ry = 0, o) { return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, 0, ry, 0, color, o); }
  cyl(mat, x, y, z, r0, r1, h, color, seg = 14, o = {}) { const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 6.283 * Math.max(r0, r1), u.getY(i) * h); return this.add(mat, g, x, y + h / 2, z, 0, 0, 0, color, { uv: false, ...o }); }
  solidBox(x, z, hx, hz, h, rot = 0) { const [wx, wz] = this.world(x, z); this.map.add({ x: wx, z: wz, hx, hz, rot: this.yaw + rot, h }); }
  solid(x, z, r, h) { const [wx, wz] = this.world(x, z); this.map.add({ x: wx, z: wz, r, h }); }
  light(x, y, z, color = '#ff9a4a', power = 1, flame = true) { const p = V.set(x, y, z).applyMatrix4(this.stack.at(-1)).clone(); this.lights.push({ pos: p, color, power, flame }); }
  finish(scene) {
    for (const [name, list] of Object.entries(this.parts)) { const m = new THREE.Mesh(mergeGeometries(list), material(name)); m.castShadow = name !== 'glow'; m.receiveShadow = true; this.group.add(m); list.forEach((g) => g.dispose()); }
    this.parts = {}; scene.add(this.group); return this.group;
  }

  // ---- stavby -------------------------------------------------------------
  roofGable(w, d, h, y, mat, color, over = 0.45) {
    const hw = w / 2 + over, len = d + over * 2, a = Math.atan2(h, hw), sl = Math.hypot(hw, h) + 0.12;
    for (const s of [1, -1]) this.add(mat, new THREE.BoxGeometry(sl, 0.16, len, 1, 1, 1), s * (hw / 2), y + h / 2 + 0.02, 0, 0, 0, -s * a, color);
    this.box('wood', 0, y + h, 0, 0.2, 0.18, len + 0.1, '#6a5a4a');
    const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h * (w / 2) / hw)]); return tri;
  }
  house(w, d, o = {}) {
    const { floors = 2, lit = 0.6, sign } = o, beam = '#7a614c'; this.box('stone', 0, -0.6, 0, w, 3.3, d, '#e8dccc', 0, { ao: 0.35 }); this.solidBox(0, 0, w / 2 + 0.15, d / 2 + 0.15, 4.7 + (floors - 1) * 2.5); this.upper(w, d, o);
    this.box('wood', w * 0.18, 0, d / 2 + 0.03, 1.15, 2.1, 0.14, '#6b4a30'); this.box('wood', w * 0.18, 2.1, d / 2 + 0.06, 1.45, 0.2, 0.22, beam); for (const s of [1, -1]) this.box('wood', w * 0.18 + s * 0.65, 0, d / 2 + 0.06, 0.16, 2.1, 0.2, beam); this.box('stone', w * 0.18, -0.15, d / 2 + 0.45, 1.6, 0.27, 0.8, '#d8ccc0');
    this.window(-w * 0.24, 0.95, d / 2 + 0.02, 0, this.r() < lit);
    if (sign) { this.box('wood', w * 0.18 + 1.2, 2.5, d / 2 + 0.55, 0.08, 0.08, 1.1, beam); this.box('wood', w * 0.18 + 1.2, 1.75, d / 2 + 0.75, 0.08, 0.65, 0.65, '#a07040'); }
  }
  /** Poschodia, štíty, strecha a komín domu. */
  upper(w, d, { floors = 2, tint = '#ffffff', roof = '#ffffff', roofMat = 'roof', lit = 0.6 } = {}) {
    const r = this.r, h0 = 2.7, h1 = 2.5, beam = '#7a614c', hh = h0 + (floors - 1) * h1;
    for (let f = 1; f < floors; f++) {
      const y = h0 + (f - 1) * h1, o = 0.32 * f, W = w + o * 2, D = d + o * 2; this.box('plaster', 0, y, 0, W, h1, D, tint);
      const bx = (x, yy, z, a, b, c, ry = 0) => this.box('wood', x, yy, z, a, b, c, beam, ry);
      for (const s of [1, -1]) {
        bx(0, y - 0.12, s * D / 2, W + 0.2, 0.26, 0.2); bx(0, y + h1 - 0.2, s * D / 2, W + 0.2, 0.2, 0.18); bx(s * W / 2, y - 0.12, 0, 0.2, 0.26, D + 0.2); bx(s * W / 2, y + h1 - 0.2, 0, 0.18, 0.2, D + 0.2);
        const n = Math.max(2, Math.round(W / 1.7)); for (let i = 0; i <= n; i++) bx(-W / 2 + (i / n) * W, y, s * D / 2, 0.17, h1, 0.17);
        const m = Math.max(2, Math.round(D / 1.7)); for (let i = 1; i < m; i++) bx(s * W / 2, y, -D / 2 + (i / m) * D, 0.17, h1, 0.17);
        for (const e of [1, -1]) { const L = Math.hypot(W / n, h1) - 0.2; this.add('wood', new THREE.BoxGeometry(0.14, L, 0.12), e * (W / 2 - W / n / 2), y + h1 / 2, s * (D / 2 + 0.01), 0, 0, e * Math.atan2(W / n, h1), beam); }
        for (let i = 0; i < n; i++) if (i > 0 && i < n - 1 || n < 4) { const on = r() < lit; this.window(-W / 2 + ((i + 0.5) / n) * W, y + 0.75, s * (D / 2 + 0.02), s > 0 ? 0 : Math.PI, on); }
      }
    }
    const rh = Math.min(w, 9) * 0.52 + 0.4, o = 0.32 * (floors - 1), W = w + o * 2, D = d + o * 2, tri = this.roofGable(W, D, rh, hh, roofMat, roof);
    for (const s of [1, -1]) { this.add('plaster', new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }), 0, hh, s * (D / 2 - 0.06) - 0.06, 0, 0, 0, tint); this.box('wood', 0, hh, s * D / 2, 0.17, rh * 0.86, 0.18, beam); this.window(0, hh + 0.45, s * (D / 2 + 0.07), s > 0 ? 0 : Math.PI, r() < lit * 0.6, 0.5); }
    this.box('stone', w * 0.28, hh, -d * 0.2, 0.75, rh + 0.9, 0.75, '#c0b0a4'); this.box('stone', w * 0.28, hh + rh + 0.9, -d * 0.2, 0.92, 0.16, 0.92, '#a89888');
  }
  window(x, y, z, ry, lit, s = 0.8) { this.at(x, y, z, ry, () => { this.box(lit ? 'glow' : 'metal', 0, 0, 0, s * 0.8, s * 1.15, 0.05, lit ? '#ff9c3c' : '#2a3038', 0, { vary: lit ? 0.25 : 0.1 }); for (const k of [1, -1]) this.box('wood', k * s * 0.44, -0.06, 0.04, 0.09, s * 1.15 + 0.12, 0.09, '#5a4230'); this.box('wood', 0, s * 1.15, 0.04, s + 0.1, 0.09, 0.1, '#5a4230'); this.box('wood', 0, -0.1, 0.07, s + 0.16, 0.09, 0.16, '#5a4230'); this.box('wood', 0, 0, 0.04, 0.045, s * 1.15, 0.05, '#4a3626'); this.box('wood', 0, s * 0.55, 0.04, s * 0.8, 0.045, 0.05, '#4a3626'); }); }
  /** Hradba medzi dvoma bodmi s cimburím. */
  wall(x0, z0, x1, z1, h = 7, t = 1.6, { mat = 'stone', color = '#ffffff', solid = true, crenel = true } = {}) {
    const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0); this.at((x0 + x1) / 2, 0, (z0 + z1) / 2, yaw, () => { this.box(mat, 0, -2, 0, t, h + 2, L, color, 0, { ao: 0.3 }); this.box(mat, 0, h - 0.5, 0, t + 0.5, 0.4, L, color); this.box(mat, 0, -1, 0, t + 0.6, 1.8, L, color); if (crenel) { const n = Math.floor(L / 1.8); for (let i = 0; i < n; i++) for (const s of [1, -1]) this.box(mat, s * (t / 2 + 0.05), h - 0.1, -L / 2 + (i + 0.5) * (L / n), 0.4, 1.15, 0.95, color); } if (solid) this.solidBox(0, 0, t / 2 + 0.2, L / 2, h); });
  }
  tower(x, z, r, h, { roof = 'slate', color = '#ffffff', y = -2, solid = true, lit = true, seg = 16, cone = 1.35 } = {}) {
    this.cyl('stone', x, y, z, r * 1.12, r, h - y, color, seg, { ao: 0.3 }); this.cyl('stone', x, h - 0.7, z, r, r * 1.22, 0.7, color, seg); this.cyl('stone', x, h, z, r * 1.22, r * 1.22, 0.6, color, seg); const n = Math.max(6, Math.round(r * 5)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; this.box('stone', x + Math.sin(a) * r * 1.16, h + 0.6, z + Math.cos(a) * r * 1.16, 0.65, 0.95, 0.35, color, a); }
    if (roof) { this.cyl(roof, x, h + 0.5, z, r * 1.08, 0.02, r * 2 * cone, '#ffffff', seg); this.cyl('metal', x, h + 0.4 + r * 2 * cone, z, 0.04, 0.02, 1.2, '#b09a60', 5); }
    if (lit) for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, yy = 3 + ((i * 2.7 + x * 0.3) % Math.max(1, h - 5)); this.box(this.r() < 0.6 ? 'glow' : 'metal', x + Math.sin(a) * r * 1.02, Math.abs(yy), z + Math.cos(a) * r * 1.02, 0.35, 1.0, 0.2, this.r() < 0.99 ? '#ff9a40' : '#222', a); }
    if (solid) this.solid(x, z, r * 1.12, h);
  }
  gate(x, z, yaw, { w = 5, h = 8, t = 3, color = '#ffffff', port = true } = {}) {
    this.at(x, 0, z, yaw, () => {
      for (const s of [1, -1]) { this.tower(s * (w / 2 + 2.1), 0, 2.1, h + 2.5, { roof: null, color }); }
      const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.6, 0); s.lineTo(-w / 2 - 0.6, h - 3.1); s.lineTo(w / 2 + 0.6, h - 3.1); s.lineTo(w / 2 + 0.6, 0); s.lineTo(w / 2, 0); s.absarc(0, 0, w / 2, 0, Math.PI, false); s.lineTo(-w / 2 - 0.6, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 }); this.add('stone', g, 0, 3.1, -t / 2, 0, 0, 0, color); for (let i = 0; i < 4; i++) for (const k of [1, -1]) this.box('stone', -w / 2 + 0.6 + i * 1.3, h, k * (t / 2 - 0.2), 0.75, 1, 0.4, color);
      if (port) { for (let i = 0; i < 7; i++) this.box('metal', -w / 2 + 0.4 + i * (w - 0.8) / 6, 3.3, 0, 0.09, 2.4, 0.09, '#4a4440'); }
      for (const k of [1, -1]) { this.banner(k * (w / 2 + 2.1), 7.2, t / 2 + 0.75, 0); this.torch(k * (w / 2 + 0.7), 2.6, t / 2 + 0.5); }
    });
  }
  banner(x, y, z, yaw, color = '#7a161a') { this.at(x, y, z, yaw, () => { const g = new THREE.PlaneGeometry(1.1, 3.2, 6, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / 3.2; p.setZ(i, Math.sin(p.getX(i) * 4 + v * 5) * 0.09 * v); if (v > 0.99) p.setY(i, p.getY(i) + Math.abs(p.getX(i)) * 0.8); } g.computeVertexNormals(); this.add('flag', g, 0, -1.6, 0, 0, 0, 0, color); this.box('metal', 0, -0.05, 0, 1.4, 0.07, 0.07, '#a08a50'); this.add('flag', new THREE.CircleGeometry(0.28, 6), 0, -1.3, 0.1, 0, 0, 0, '#c89a3c'); }); }
  torch(x, y, z) { this.box('metal', x, y - 0.5, z, 0.07, 0.6, 0.07, '#3a3230'); this.cyl('metal', x, y, z, 0.08, 0.14, 0.2, '#4a4038', 8); this.light(x, y + 0.32, z, '#ff9444', 1); }
  barrel(x, z, y = 0, s = 1) { this.cyl('wood', x, y, z, 0.32 * s, 0.38 * s, 0.45 * s, '#a07a50', 12); this.cyl('wood', x, y + 0.45 * s, z, 0.38 * s, 0.32 * s, 0.45 * s, '#a07a50', 12); for (const k of [0.15, 0.7]) this.cyl('metal', x, y + k * s, z, 0.375 * s, 0.375 * s, 0.06, '#4a4440', 12); if (y < 0.1) this.solid(x, z, 0.36 * s, 0.9); }
  crate(x, z, s = 0.8, y = 0, ry = 0) { this.box('wood', x, y, z, s, s, s, '#a8845a', ry); for (const k of [0, s - 0.09]) this.box('wood', x, y + k, z, s + 0.07, 0.1, s + 0.07, '#7a5c3c', ry); if (y < 0.1) this.solidBox(x, z, s / 2, s / 2, s, ry); }
  stall(x, z, yaw, color) { this.at(x, 0, z, yaw, () => { for (const a of [1, -1]) for (const b of [1, -1]) this.box('wood', a * 1.4, 0, b * 0.9, 0.12, b > 0 ? 2.2 : 2.7, 0.12, '#7a5a3a'); this.box('wood', 0, 0.85, 0.3, 3, 0.1, 1.1, '#8a6844'); this.box('wood', 0, 0, 0.75, 3, 0.85, 0.08, '#6a4e34'); for (let i = 0; i < 6; i++) this.add('flag', new THREE.PlaneGeometry(0.54, 2.4, 1, 4), -1.35 + i * 0.54, 2.48, 0.05, -Math.PI / 2 + 0.25, 0, 0, i % 2 ? '#d8c8a8' : color, { vary: 0.05 }); const fr = ['#b04a2a', '#c08a30', '#6a8a3a', '#8a4a5a']; for (let i = 0; i < 26; i++) this.add('flag', new THREE.SphereGeometry(0.075, 7, 5), -1.25 + this.r() * 2.5, 1.0 + this.r() * 0.08, -0.05 + this.r() * 0.7, 0, 0, 0, fr[Math.floor(i / 7)]); this.solidBox(0, 0.3, 1.55, 0.7, 1.1); }); }
  rock(x, y, z, s, { mat = 'rock', color = '#ffffff', solid = true, flat = 0.75 } = {}) { const g = new THREE.IcosahedronGeometry(s, 3), p = g.attributes.position, o = this.r() * 90; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 0.72 + fbm(a / s * 1.5 + o, b / s * 1.5 + c / s * 1.3 + o, 4) * 0.62; p.setXYZ(i, a * k, b * k * flat, c * k); } g.computeVertexNormals(); this.add(mat, smoothNormals(g), x, y, z, 0, this.r() * 6, 0, color); if (solid) this.solid(x, z, s * 0.85, s); }
}
function smoothNormals(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(); const key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) ?? new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); m.set(k, v); } for (let i = 0; i < p.count; i++) { const v = m.get(key(i)); const l = v.length() || 1; n.setXYZ(i, v.x / l, v.y / l, v.z / l); } return g; }

/** Terén: 4 textúry (základ, cesta, skala, sneh) miešané podľa váh vo vertexoch. */
export function terrain({ size, seg = 160, height, weights, layers = ['grass', 'dirt', 'rock', 'snow'], tint }) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = g.attributes.position, w = new Float32Array(p.count * 4), c = new Float32Array(p.count * 3), col = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z)); }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = weights(x, z, n.getY(i), p.getY(i)); w.set(q, i * 4); col.set('#ffffff'); tint?.(col, x, z); const k = 0.82 + fbm(x * 0.07 + 90, z * 0.07 + 90, 3) * 0.36; c.set([col.r * k, col.g * k, col.b * k], i * 3); }
  g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const T = layers.map((l) => surface(l, TILE[l]).map), m = new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true, map: T[0] });
  m.onBeforeCompile = (s) => {
    layers.forEach((l, i) => { s.uniforms['tL' + i] = { value: T[i] }; }); s.uniforms.uTile = { value: new THREE.Vector4(...layers.map((l) => 1 / TILE[l])) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; varying vec4 vW; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=aW; vP=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vW; varying vec2 vP; uniform sampler2D tL0,tL1,tL2,tL3; uniform vec4 uTile; float gH; float gWet; ' + NOISE)
      .replace('#include <map_fragment>', `vec4 a0=texture2D(tL0,vP*uTile.x),a1=texture2D(tL1,vP*uTile.y),a2=texture2D(tL2,vP*uTile.z),a3=texture2D(tL3,vP*uTile.w);
        a0.rgb=mix(a0.rgb,texture2D(tL0,vP*uTile.x*.23+.37).rgb,.4); a2.rgb=mix(a2.rgb,texture2D(tL2,vP*uTile.z*.27).rgb,.4);
        vec4 hh=vec4(a0.a,a1.a,a2.a,a3.a)*.55+vW*1.4; hh=mix(hh,vec4(-9.),lessThan(vW,vec4(.02))); float mx=max(max(hh.x,hh.y),max(hh.z,hh.w))-.22; vec4 b=max(hh-mx,0.); b/=dot(b,vec4(1.));
        diffuseColor.rgb*=a0.rgb*b.x+a1.rgb*b.y+a2.rgb*b.z+a3.rgb*b.w; gH=a0.a*b.x*.5+a1.a*b.y+a2.a*b.z+a3.a*b.w*.35; float tm=ff(vP*.16+5.),tn=ff(vP*.8); diffuseColor.rgb*=.7+tm*.55; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.78,1.02,.66),smoothstep(.5,.75,tn)*.55); gWet=smoothstep(.5,.68,tm)*b.y*.8*smoothstep(.75,.35,gH); diffuseColor.rgb*=1.-gWet*.4;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.2,gWet);')
      .replace('#include <normal_fragment_maps>', `{ vec3 vp=-vViewPosition; vec3 sx=dFdx(vp),sy=dFdy(vp); vec2 dh=vec2(dFdx(gH),dFdy(gH))*.12; vec3 r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dh.x*r1+dh.y*r2); normal=normalize(abs(dt)*normal-gr); }`);
  };
  m.customProgramCacheKey = () => 'odotia-ground'; const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return mesh;
}

/** Vzdialené pohorie okolo mapy. */
export function mountains({ r0 = 190, r1 = 820, height = 190, seed = 3, snow = 0.5, color = '#6a6468', y = -14 }) {
  const A = 180, R = 34, pos = [], col = [], idx = [], a = new THREE.Color(color), b = new THREE.Color('#dfe4ee'), g0 = new THREE.Color('#3e4530'), c = new THREE.Color();
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const t = j / R, r = lerp(r0, r1, t ** 1.3), g = (i / A) * Math.PI * 2, x = Math.cos(g) * r, z = Math.sin(g) * r; const n = 1 - Math.abs(fbm(x * 0.0052 + seed * 9 + 50, z * 0.0052 + 50, 6) * 2 - 1), e = smooth(0, 0.3, t) * (1 - smooth(0.75, 1, t) * 0.4); const h = y + (n ** 2.6) * height * e + fbm(x * 0.03 + 50, z * 0.03 + 50, 3) * 16 * e; pos.push(x, h, z); const s = smooth(snow - 0.08, snow + 0.16, (h - y) / height + (noise(x * 0.06 + 90, z * 0.06 + 90) - 0.5) * 0.25); c.copy(g0).lerp(a, smooth(0.04, 0.22, (h - y) / height)).lerp(b, s); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const p = j * (A + 1) + i, q = p + A + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.material.customProgramCacheKey = () => 'odotia-mountains'; m.material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWq=position; vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWq; varying vec3 vWn; ${NOISE} float ridge(vec2 p){ float a=.55,s=0.; for(int i=0;i<5;i++){ s+=a*(1.-abs(nn(p)*2.-1.)); p=p*2.07+vec2(3.1,7.7); a*=.5; } return s; } float cliff(vec3 q){ float a=atan(q.z,q.x)*260.; return ridge(vec2(a*.035,q.y*.018+length(q.xz)*.012)); }`)
      .replace('#include <color_fragment>', `float ck=cliff(vWq); float ny=normalize(vWn).y; float sn=smoothstep(.45,.62,vColor.b)*smoothstep(.34,.62,ny*.55+ck*.55); float up=smoothstep(.1,.32,vColor.r); vec3 rk=mix(vec3(.13,.12,.14),vec3(.40,.36,.36),pow(ck,1.6)); vec3 wd=mix(vec3(.045,.06,.04),vec3(.10,.11,.06),nn(vWq.xz*.35)); diffuseColor.rgb=mix(mix(wd,rk,up),vec3(.80,.84,.93),sn);`)
      .replace('#include <normal_fragment_maps>', '{ float e=2.2; vec3 q=vWq; float a=cliff(q); vec3 tx=normalize(vec3(-q.z,0.,q.x)); float gx=cliff(q+tx*e)-a, gy=cliff(q+vec3(0.,e,0.))-a; vec3 w=normalize(normalize(vWn)-(tx*gx+vec3(0.,1.,0.)*gy)*2.1); normal=normalize((viewMatrix*vec4(w,0.)).xyz)*faceDirection; }');
    s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n float fogFactor=clamp(1.-exp(-vFogDepth*fogDensity*.42),0.,.86); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif'); }; return m;
}

/** Rozdelí inštancie na štvorce, aby karta nekreslila to, čo je mimo záberu alebo mimo tieňov. */
function chunks(geo, mat, mats, cols, size) {
  const by = new Map(); mats.forEach((m, i) => { const k = `${Math.floor(m.elements[12] / size)},${Math.floor(m.elements[14] / size)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(i); });
  return [...by.values()].map((l) => { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((i, j) => { m.setMatrixAt(j, mats[i]); if (cols) m.setColorAt(j, cols[i]); }); m.computeBoundingSphere(); m.boundingSphere.radius += 1; return m; });
}
let branch, blade;
const conifer = () => {
  const L = [], r = rng(21); const trunk = new THREE.CylinderGeometry(0.05, 0.26, 9, 7).translate(0, 4.5, 0);
  for (let t = 0; t < 19; t++) { const k = t / 18, y = 1.2 + k * 7.9, len = lerp(2.75, 0.5, k ** 0.9) * (0.88 + r() * 0.24), n = k > 0.8 ? 5 : 7; for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(len * 1.05, len, LITE ? 1 : 2, LITE ? 1 : 2).translate(0, len / 2, 0), p = g.attributes.position; for (let v = 0; v < p.count; v++) { const yy = p.getY(v) / len; p.setZ(v, -yy * yy * len * 0.2 - Math.abs(p.getX(v)) * 0.22); } const a = (i / n) * 6.283 + t * 0.9 + r() * 0.4; g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2 - lerp(0.16, -0.7, k) + (r() - 0.5) * 0.22, (r() - 0.5) * 0.5, 0))); g.applyMatrix4(new THREE.Matrix4().makeRotationY(a)); g.translate(0, y + r() * 0.25, 0); const nn = g.attributes.normal, q = g.attributes.position; for (let v = 0; v < nn.count; v++) { const x = q.getX(v), z = q.getZ(v), l = Math.hypot(x, z, 1.3); nn.setXYZ(v, x / l, 1.3 / l * 0.8 + 0.15, z / l); } L.push(g); } }
  return { trunk, leaves: mergeGeometries(L) };
};
let coniferGeo;
export const wind = { value: 0 };
export const tickWind = (t) => { wind.value = t; };
const sway = (m, amt) => { m.onBeforeCompile = (s) => { s.uniforms.uT = wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.); float w=sin(uT*1.6+ip.x*.4+ip.z*.3+position.y*.35)*.6+sin(uT*3.3+ip.x+position.x)*.25; transformed.x+=w*${amt}*position.y; transformed.z+=w*${amt * 0.6}*position.y; }`); }; return m; };
/** items: [x, y, z, mierka, odtieň 0..1, sneh 0..1] */
/** Vetvy zaviate snehom: tá istá textúra, cez ktorú leží biela vrstva. */
const whiten = (t) => { const i = t.image, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(226,238,252,.62)'; x.fillRect(0, 0, c.width, c.height); const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.SRGBColorSpace; q.wrapS = t.wrapS; q.wrapT = t.wrapT; return q; };
let branchSnow = null;
export function trees(items, { snowy = '#dfe8f0', white = false } = {}) {
  branch ??= branchTexture(); coniferGeo ??= conifer(); const g = new THREE.Group(), N = items.length, r = rng(17); const lm = sway(new THREE.MeshStandardMaterial({ map: white ? (branchSnow ??= whiten(branch)) : branch, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.95 }), 0.006), tm = material('wood').clone(); tm.vertexColors = false; tm.color.set('#8a7060');
  const mats = [], cols = [], c = new THREE.Color(), sn = new THREE.Color(snowy);
  items.forEach(([x, y, z, s, h = 0.5, snow = 0], i) => { M4.compose(V.set(x, y - 0.2, z), Q.setFromEuler(E.set((r() - 0.5) * 0.06, r() * 6.3, (r() - 0.5) * 0.06)), new THREE.Vector3(s * (0.85 + r() * 0.3), s, s * (0.85 + r() * 0.3))); mats.push(M4.clone()); c.setHSL(0.19 + h * 0.14, 0.34, 0.66 + r() * 0.24).multiplyScalar(1.3); if (white) c.set('#ffffff').multiplyScalar(0.92 + r() * 0.2); else if (snow) c.lerp(sn, snow * 0.7).multiplyScalar(1 + snow * 2.2); cols.push(c.clone()); });
  for (const m of chunks(coniferGeo.leaves, lm, mats, cols, 56)) { m.castShadow = !LITE; m.receiveShadow = true; g.add(m); } for (const m of chunks(coniferGeo.trunk, tm, mats, null, 56)) { m.castShadow = !LITE; g.add(m); } g.userData.trees = true; return g;
}
export function grass(list) {
  const g0 = rng(77), items = LITE ? list.filter((_, i) => i % 5 < 3).map(([x, y, z, s, n]) => [x, y, z, s * 1.2, n]) : list.flatMap((it) => { const o = [it]; const a = g0() * 6.28; o.push([it[0] + Math.cos(a) * 0.34, it[1], it[2] + Math.sin(a) * 0.34, it[3] * (0.55 + g0() * 0.35), it[4]]); return o; });
  blade ??= grassTexture(); const q = [0, 0.8, 1.6, 2.4].map((a) => new THREE.PlaneGeometry(0.95, 0.52, 1, 2).translate(0, 0.25, 0).rotateY(a)), geo = mergeGeometries(q), n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  const mats = [], cols = [], mat = sway(new THREE.MeshStandardMaterial({ map: blade, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }), 0.12), c = new THREE.Color(), r = rng(31), white = new THREE.Color('#ffffff'), g = new THREE.Group();
  items.forEach(([x, y, z, s, snow = 0], i) => { M4.compose(V.set(x, y - 0.03, z), Q.setFromEuler(E.set(0, r() * 6.3, 0)), new THREE.Vector3(s, s * (0.7 + r() * 0.6), s)); mats.push(M4.clone()); c.setHSL(0.12 + noise(x * 0.13 + 50, z * 0.13 + 50) * 0.13, 0.45, 0.82 + r() * 0.3).multiplyScalar(1.5).lerp(white, snow); cols.push(c.clone()); }); for (const m of chunks(geo, mat, mats, cols, 30)) { m.receiveShadow = true; m.userData.grass = true; g.add(m); } return g;
}

/** Voda alebo láva s animovaným povrchom. */
export function liquid(geo, kind) {
  const u = { uT: wind }, lava = kind === 'lava'; const m = lava ? new THREE.MeshBasicMaterial({ color: '#ffffff' }) : new THREE.MeshStandardMaterial({ color: '#0f3c46', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88, emissive: '#0a4a58', emissiveIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    const N = 'uniform float uT; varying vec3 vWp; float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);} float ff(vec2 p){return nn(p)*.5+nn(p*2.1+3.)*.28+nn(p*4.3+9.)*.15;}';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + N);
    if (lava) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec2 p=vWp.xz*.16; float q=ff(p+vec2(uT*.05,uT*.03)+ff(p*1.8-uT*.04)*1.6); float v=smoothstep(.30,.52,q); float cr=1.-smoothstep(.0,.09,abs(q-.44)); diffuseColor.rgb=mix(vec3(1.25,.24,.02),vec3(.07,.02,.02),v)+vec3(1.3,.45,.05)*cr*.8;');
    else s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '{ vec2 p=vWp.xz*.55; float e=.12; vec2 o=vec2(uT*.25,uT*.13); float a=ff(p+o)+ff(p*1.7-o*1.2),b=ff(p+o+vec2(e,0.))+ff((p+vec2(e,0.))*1.7-o*1.2),c=ff(p+o+vec2(0.,e))+ff((p+vec2(0.,e))*1.7-o*1.2); vec3 wn=normalize(vec3((a-b)*.55,1.*e*4.,(a-c)*.55)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=.35+pow(ff(vWp.xz*.3+uT*.08),2.)*3.2;');
  };
  m.customProgramCacheKey = () => 'odotia-' + kind; return new THREE.Mesh(geo, m);
}
export { clamp, glowTexture };
