import { strecha } from './strecha.js';
import { listMaterial } from './krik.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { surface, branchTexture, grassTexture, glowTexture } from '../render/textures.js';
import { MOKRO, DAZD, NOHY, N_NOH, HRDINA } from './ziva.js';
import { compact } from '../render/lod.js';
import { eaves, quoins, shutters } from './ozdoby.js';
import { clamp, fbm, lerp, noise, rng, smooth } from '../core/math.js';
import META from '../assets/modely/modely.json' with { type: 'json' };

/** Dotykové zariadenia dostanú redší porast a stromy bez tieňa. */
const LITE = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
/** Veľkosť dlaždice v metroch. */
const TILE = { stone: 2.7, wood: 1.9, plaster: 2.4, roof: 2.5, slate: 2.8, rock: 4.2, basalt: 3.6, cobble: 2.6, grass: 3, dirt: 3, trail: 3.4, snow: 4.5, bark: 1.4, sand: 6.5, sandstone: 3.4 };
/** Hĺbka reliéfu v metroch; iné povrchy sú takmer rovné. */
export const DEEP = { stone: 0.07, cobble: 0.055, roof: 0.05, slate: 0.02, basalt: 0.05, rock: 0.06, dirt: 0.03, trail: 0.05, sandstone: 0.035 };
const mats = {}, isStone = (n) => ['stone', 'rock', 'basalt', 'cobble'].includes(n);
export function material(name) {
  if (mats[name]) return mats[name];
  if (name === 'glow') return (mats.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }));
  if (name === 'metal') return (mats.metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.85, roughness: 0.5 }));
  if (name === 'glazura') return (mats.glazura = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05, side: THREE.DoubleSide }));
  if (name === 'list') return (mats.list = listMaterial(wind));
  if (name === 'flag') return (mats.flag = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
  return (mats[name] = weathered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), name));
}
/** Poloha práve navštíveného kraja vo svete. Vzory kameňa sa rátajú zo svetových súradníc, takže pri prechode do vedľajšieho kraja nepreskočia. */
export const VO_SVETE = { value: new THREE.Matrix4() };
/** Dokončí stavbu po častiach naraz; stavba kraja za jazdy si ju berie po kúskoch (`Otvoreny.js`). */
export function naraz(g) { if (typeof g?.next !== 'function') return g; let k; do k = g.next(); while (!k.done); return k.value; }
/** Zmena vlastností prekladu materiálu; preloží sa znova, iba ak sa niečo naozaj zmenilo. */
export function define(m, D) { let c = false; for (const [k, v] of Object.entries(D)) if ((m.defines[k] !== undefined) !== !!v) { c = true; if (v) m.defines[k] = v === true ? '' : v; else delete m.defines[k]; } if (c) m.needsUpdate = true; }
/** Spoločné nastavenie reliéfu: hra ho zapína podľa kvality. */
export const RELIEF = { on: false };
// Posun obrazu podľa výšky povrchu, aby kamene naozaj vystupovali. `hgt` číta výšku v bode, `d1`, `d2` sú zmeny súradníc na pixel.
const DIG = `vec2 dig(sampler2D tx,vec2 u0,vec3 V,float dep,vec2 d1,vec2 d2){ float n=mix(18.,8.,V.z); vec2 st=-V.xy/max(V.z,.3)*dep/n; float h=1.,ds=1./n,ph=1.,pt=1.; vec2 u=u0; float t=textureGrad(tx,u,d1,d2).b; for(int i=0;i<18;i++){ if(t>=h||float(i)>=n) break; ph=h; pt=t; h-=ds; u+=st; t=textureGrad(tx,u,d1,d2).b; } float a=t-h,b=ph-pt; return u-st*(a/max(a+b,1e-4)); }`;
/** Rozbije opakovanie dlaždíc: veľké škvrny, zatečeniny pod hranami, mach pri zemi a lesk vlhkého kameňa. */
export function weathered(m, name) {
  const stone = isStone(name), low = surface(name), T = { value: 1 / TILE[name] }; m.map = low; m.defines.HRUBE = '';
  const kopia = (m) => (S) => { const s = S?.[0]; m.map = s?.c ?? low; m.normalMap = s?.n ?? null; m.roughnessMap = s?.d ?? null; m.normalScale.setScalar(name === 'plaster' ? 0.7 : 1); define(m, { HRUBE: !s?.d, FOTO: !!s?.d, RELIEF: !!s?.d && RELIEF.on && !!DEEP[name] }); if (s) m.needsUpdate = true; }; m.userData.skin = { names: [name], put: kopia(m), kopia };
  m.onBeforeCompile = (s) => {
    s.uniforms.uTile = T; s.uniforms.uMok = MOKRO; s.uniforms.uSvet = VO_SVETE; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying vec3 vWn; varying vec2 vRaw; uniform float uTile; uniform mat4 uSvet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wq4=vec4(position,1.);\n#ifdef USE_INSTANCING\nwq4=instanceMatrix*wq4;\n#endif\nvWq=(uSvet*modelMatrix*wq4).xyz; vWn=mat3(uSvet)*mat3(modelMatrix)*normal; vRaw=uv*uTile;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWq; varying vec3 vWn; varying vec2 vRaw; vec2 pUv; float gWet; uniform float uMok; ${NOISE}\n#define vMapUv pUv\n#define vNormalMapUv pUv\n#define vRoughnessMapUv pUv`)
      .replace('#include <uv_pars_fragment>', '').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replaceAll('vNormalMapUv', 'vRaw')).replace('void main() {', `${DIG}\nvoid main() {`)
      .replace('#include <map_fragment>', `pUv=vRaw;
        #ifdef RELIEF
          { float far=1.-smoothstep(9.,20.,vViewPosition.z); if(far>0.){ mat3 tb=getTangentFrame(-vViewPosition,normalize(vNormal),vRaw); vec3 V=normalize(normalize(vViewPosition)*tb); if(V.z>.05) pUv=dig(roughnessMap,vRaw,V,${((DEEP[name] ?? 0) / TILE[name]).toFixed(5)}*far,dFdx(vRaw),dFdy(vRaw)); } }
        #endif
        #include <map_fragment>
        gWet=0.;
        #ifdef HRUBE
          float m1=nn(vWq.xz*.24+vWq.y*.2+3.); diffuseColor.rgb*=.72+m1*.5;
        #else
        vec4 dd=texture2D(roughnessMap,pUv); diffuseColor.rgb*=mix(1.,dd.r,.6);
        vec2 wq=abs(vWn.y)>.6?vWq.xz:(abs(vWn.x)>abs(vWn.z)?vWq.zy:vWq.xy); float m1=ff(wq*.21+3.),m2=ff(wq*.9+11.); diffuseColor.rgb*=.66+m1*.62; diffuseColor.rgb*=mix(vec3(1.05,.98,.92),vec3(.94,.99,1.05),m2);
        float wall=1.-smoothstep(.3,.7,abs(vWn.y)); float drip=smoothstep(.52,.78,nn(vec2(wq.x*2.6,wq.y*.17)))*wall; diffuseColor.rgb*=1.-drip*.3;
        ${stone ? 'float moss=smoothstep(.5,.72,m2*.5+m1*.5+(.5-dd.b)*.3)*(wall*smoothstep(2.6,.0,vWq.y)*.75+(1.-wall)*.35); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.135,.05)*(.6+m2),moss*.62);' : ''}
        ${name === 'cobble' ? 'gWet=smoothstep(.50,.66,m1)*.85*smoothstep(.95,.45,dd.b); diffuseColor.rgb*=1.-gWet*.42;' : ''}
        #endif
        if(uMok>.01){ float hore=smoothstep(.1,.8,vWn.y); float mk=uMok*mix(.28,${stone ? '.62' : '.4'}+.38*smoothstep(.45,.62,m1),hore); diffuseColor.rgb*=1.-mk*.34; gWet=max(gWet,mk*.92); }`)
      .replace('#include <fog_fragment>', '/* vzdialené stavby v hmle celkom nezmiznú, inak by z nich bola plochá škvrna pred horami */\n#ifdef USE_FOG\n float fogFactor=min(.8,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth)); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness;\n#ifdef HRUBE\nroughnessFactor=.92;\n#else\nroughnessFactor*=dd.g;\n#endif\nroughnessFactor=mix(roughnessFactor,.16,gWet);');
  };
  m.customProgramCacheKey = () => 'odotia-w-' + (stone ? name : 0) + (DEEP[name] ?? ''); return m;
}
const NOISE = 'float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);} float ff(vec2 p){return nn(p)*.5+nn(p*2.1+3.)*.28+nn(p*4.3+9.)*.15;}';
/** UV v metroch podľa normály, aby textúry sedeli na každom kvádri. */
export function boxUV(g) { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); if (ay > ax && ay > az) { u[i * 2] = p.getX(i); u[i * 2 + 1] = p.getZ(i); } else if (ax > az) { u[i * 2] = p.getZ(i); u[i * 2 + 1] = p.getY(i); } else { u[i * 2] = p.getX(i); u[i * 2 + 1] = p.getY(i); } } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; }

const BOULDERS = ['namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_04', 'boulder_01'];
/** Zoznam tvarov delí na polovice podľa stredov, kým má kus viac než `max` trojuholníkov. */
function pieces(list, max) {
  const L = list.map((g) => { g.computeBoundingBox(); const b = g.boundingBox; return { g, t: g.index.count / 3, c: [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2] }; });
  const cut = (P) => {
    if (P.length < 2 || P.reduce((s, p) => s + p.t, 0) <= max) return [P.map((p) => p.g)]; const w = [0, 1].map((k) => Math.max(...P.map((p) => p.c[k])) - Math.min(...P.map((p) => p.c[k]))), k = w[0] > w[1] ? 0 : 1; if (w[k] < 12) return [P.map((p) => p.g)];
    const mid = P.map((p) => p.c[k]).sort((a, b) => a - b)[P.length >> 1], A = P.filter((p) => p.c[k] < mid), B = P.filter((p) => p.c[k] >= mid); return A.length && B.length ? [...cut(A), ...cut(B)] : [P.map((p) => p.g)];
  }; return cut(L);
}
/** Zbiera statickú geometriu podľa materiálu a na konci ju zlúči do pár meshov. */
export class Kit {
  constructor(map, seed = 1) { this.map = map; this.parts = {}; this.r = rng(seed); this.lights = []; this.group = new THREE.Group(); this.tick = []; this.stack = [new THREE.Matrix4()]; this.models = {}; this.q = rng(seed + 991); this.yaw = 0; this.ox = 0; this.oz = 0; }
  /** To isté ako `at` pre stavbu po častiach. */
  *vnutri(x, y, z, yaw, gen) { let it; const { yaw: Y, ox, oz } = this; this.at(x, y, z, yaw, () => { it = [this.stack.at(-1), this.yaw, this.ox, this.oz]; }); this.stack.push(it[0]); [, this.yaw, this.ox, this.oz] = it; yield* gen(); this.stack.pop(); this.yaw = Y; this.ox = ox; this.oz = oz; }
  /** Lokálny súradnicový systém: všetko vo fn sa posunie a otočí. */
  at(x, y, z, yaw, fn) { const m = new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), ONE), prev = { yaw: this.yaw, ox: this.ox, oz: this.oz }; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.ox += x * c + z * s; this.oz += -x * s + z * c; this.yaw += yaw; this.stack.push(this.stack.at(-1).clone().multiply(m)); fn(this); this.stack.pop(); Object.assign(this, prev); }
  world(x, z) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.ox + x * c + z * s, this.oz - x * s + z * c]; }
  add(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, color = '#ffffff', { uv = true, vary = 0.12, ao = 0, farby } = {}) {
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (uv) boxUV(g); M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE); g.applyMatrix4(M4);
    const p = g.attributes.position, n = p.count, c = farby ?? new Float32Array(n * 3), base = new THREE.Color(color), k0 = 1 - vary + this.r() * vary * 2; let lo = Infinity, hi = -Infinity; if (ao) for (let i = 0; i < n; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
    if (!farby) for (let i = 0; i < n; i++) { const k = k0 * (ao ? 1 - ao * (1 - (p.getY(i) - lo) / (hi - lo || 1)) : 1); c[i * 3] = base.r * k; c[i * 3 + 1] = base.g * k; c[i * 3 + 2] = base.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.applyMatrix4(this.stack.at(-1)); (this.parts[this.plain ? mat + '|' : mat] ??= []).push(g); return this;
  }
  box(mat, x, y, z, w, h, d, color, ry = 0, o) { return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, 0, ry, 0, color, o); }
  cyl(mat, x, y, z, r0, r1, h, color, seg = 14, o = {}) { const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1); const u = g.attributes.uv, N = g.attributes.normal, P = g.attributes.position; /* podstavy majú vlastnú mierku, inak by sa na nízkom valci vzor rozťahal do pásov */ for (let i = 0; i < u.count; i++) if (Math.abs(N.getY(i)) > 0.999) u.setXY(i, P.getX(i), P.getZ(i)); else u.setXY(i, u.getX(i) * 6.283 * Math.max(r0, r1), u.getY(i) * h); return this.add(mat, g, x, y + h / 2, z, 0, 0, 0, color, { uv: false, ...o }); }
  solidBox(x, z, hx, hz, h, rot = 0) { const [wx, wz] = this.world(x, z); return this.map.add({ x: wx, z: wz, hx, hz, rot: this.yaw + rot, h }); }
  solid(x, z, r, h) { const [wx, wz] = this.world(x, z); this.map.add({ x: wx, z: wz, r, h }); }
  light(x, y, z, color = '#ff9a4a', power = 1, flame = true) { const p = V.set(x, y, z).applyMatrix4(this.stack.at(-1)).clone(); this.lights.push({ pos: p, color, power, flame }); }
  /** Podrobný model s rozmermi [šírka, výška, hĺbka] stojaci spodkom na y (truhlica má vlastný pôvod a mierku); `simple` postaví náhradu, kým nie je stiahnutý. */
  model(name, x, y, z, ry, size, simple, tint) {
    const { lo, hi } = META[name], s = typeof size === 'number' ? [size, size, size] : name.startsWith('treasure') ? size : size.map((v, k) => v / (hi[k] - lo[k])), m = new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), new THREE.Vector3(...s)).premultiply(this.stack.at(-1)); if (!name.startsWith('treasure')) m.multiply(new THREE.Matrix4().makeTranslation(-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2));
    const o = (this.models[name] ??= { at: [], tint: [] }); o.at.push(...m.elements); o.tint.push(new THREE.Color(tint ?? '#ffffff').getHex()); if (simple) { this.plain = true; simple(); this.plain = false; } return this;
  }
  /** `split` rozdelí veľké celky na kusy podľa polohy, aby karta nekreslila tie, ktoré sú mimo záberu. */
  finish(scene, split = 0) { return naraz(this.dokonci(scene, split)); }
  *dokonci(scene, split = 0) {
    for (const [name, { at, tint }] of Object.entries(this.models)) { const h = new THREE.Group(); h.visible = false; h.userData = { model: name, at, big: Math.max(...META[name].hi.map((v, i) => v - META[name].lo[i])), ...(tint.some((c) => c !== 0xffffff) ? { tint } : {}) }; this.group.add(h); } this.models = {};
    for (const [key, all] of Object.entries(this.parts)) for (const list of split ? pieces(all, split) : [all]) { const name = key.replace('|', ''), m = new THREE.Mesh(mergeGeometries(list), material(name)); if (name !== key) m.userData.simple = true; m.castShadow = name !== 'glow'; m.receiveShadow = true; this.group.add(m); list.forEach((g) => g.dispose()); yield; }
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
    const { floors = 2, lit = 0.6, sign } = o, beam = '#7a614c'; this.box('stone', 0, -0.6, 0, w, 3.3, d, '#e8dccc', 0, { ao: 0.35 }); { const c = this.solidBox(0, 0, w / 2 + 0.15, d / 2 + 0.15, 4.7 + (floors - 1) * 2.5); if (c) c.strecha = strecha(c.x, c.z, c.rot, w, d, floors); } quoins(this, w, d, 2.6); this.upper(w, d, o);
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
    const rh = Math.min(w, 9) * 0.52 + 0.4, o = 0.32 * (floors - 1), W = w + o * 2, D = d + o * 2, tri = this.roofGable(W, D, rh, hh, roofMat, roof); eaves(this, W, D, rh, hh);
    for (const s of [1, -1]) { this.add('plaster', new THREE.ExtrudeGeometry(tri, { depth: 0.12, bevelEnabled: false }), 0, hh, s * (D / 2 - 0.06) - 0.06, 0, 0, 0, tint); this.box('wood', 0, hh, s * D / 2, 0.17, rh * 0.86, 0.18, beam); this.window(0, hh + 0.45, s * (D / 2 + 0.07), s > 0 ? 0 : Math.PI, r() < lit * 0.6, 0.5); }
    this.box('stone', w * 0.28, hh, -d * 0.2, 0.75, rh + 0.9, 0.75, '#c0b0a4'); this.box('stone', w * 0.28, hh + rh + 0.9, -d * 0.2, 0.92, 0.16, 0.92, '#a89888');
  }
  window(x, y, z, ry, lit, s = 0.8) { this.at(x, y, z, ry, () => { this.box(lit ? 'glow' : 'metal', 0, 0, 0, s * 0.8, s * 1.15, 0.05, lit ? '#ff9c3c' : '#2a3038', 0, { vary: lit ? 0.25 : 0.1 }); for (const k of [1, -1]) this.box('wood', k * s * 0.44, -0.06, 0.04, 0.09, s * 1.15 + 0.12, 0.09, '#5a4230'); this.box('wood', 0, s * 1.15, 0.04, s + 0.1, 0.09, 0.1, '#5a4230'); this.box('wood', 0, -0.1, 0.07, s + 0.16, 0.09, 0.16, '#5a4230'); this.box('wood', 0, 0, 0.04, 0.045, s * 1.15, 0.05, '#4a3626'); this.box('wood', 0, s * 0.55, 0.04, s * 0.8, 0.045, 0.05, '#4a3626'); if (s > 0.6) shutters(this, s, x, z, y > 2); }); }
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
  gate(x, z, yaw, { w = 5, h = 8, t = 3, color = '#ffffff', port = true, zastavy = true } = {}) {
    this.at(x, 0, z, yaw, () => {
      for (const s of [1, -1]) { this.tower(s * (w / 2 + 2.1), 0, 2.1, h + 2.5, { roof: null, color }); }
      const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.6, 0); s.lineTo(-w / 2 - 0.6, h - 3.1); s.lineTo(w / 2 + 0.6, h - 3.1); s.lineTo(w / 2 + 0.6, 0); s.lineTo(w / 2, 0); s.absarc(0, 0, w / 2, 0, Math.PI, false); s.lineTo(-w / 2 - 0.6, 0);
      const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 }); this.add('stone', g, 0, 3.1, -t / 2, 0, 0, 0, color); for (let i = 0; i < 4; i++) for (const k of [1, -1]) this.box('stone', -w / 2 + 0.6 + i * 1.3, h, k * (t / 2 - 0.2), 0.75, 1, 0.4, color);
      for (const k of [1, -1]) this.model('gothic_statue', k * (w / 2 + 2.1), h + 3.1, 0, 0, 1.15); if (port) { for (let i = 0; i < 7; i++) this.box('metal', -w / 2 + 0.4 + i * (w - 0.8) / 6, 3.3, 0, 0.09, 2.4, 0.09, '#4a4440'); }
      for (const k of [1, -1]) { if (zastavy) this.banner(k * (w / 2 + 2.1), 7.2, t / 2 + 0.75, 0); this.torch(k * (w / 2 + 0.7), 2.6, t / 2 + 0.5); }
    });
  }
  banner(x, y, z, yaw, color = '#7a161a') { this.at(x, y, z, yaw, () => { const g = new THREE.PlaneGeometry(1.1, 3.2, 6, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / 3.2; p.setZ(i, Math.sin(p.getX(i) * 4 + v * 5) * 0.09 * v); if (v > 0.99) p.setY(i, p.getY(i) + Math.abs(p.getX(i)) * 0.8); } g.computeVertexNormals(); this.add('flag', g, 0, -1.6, 0, 0, 0, 0, color); this.box('metal', 0, -0.05, 0, 1.4, 0.07, 0.07, '#a08a50'); this.add('flag', new THREE.CircleGeometry(0.28, 6), 0, -1.3, 0.1, 0, 0, 0, '#c89a3c'); }); }
  torch(x, y, z) { this.box('metal', x, y - 0.5, z, 0.07, 0.6, 0.07, '#3a3230'); this.cyl('metal', x, y, z, 0.08, 0.14, 0.2, '#4a4038', 8); this.light(x, y + 0.32, z, '#ff9444', 1); }
  barrel(x, z, y = 0, s = 1) { this.model('wine_barrel_01', x, y, z, this.q() * 6, [0.76 * s, 0.92 * s, 0.76 * s], () => { this.cyl('wood', x, y, z, 0.32 * s, 0.38 * s, 0.45 * s, '#a07a50', 12); this.cyl('wood', x, y + 0.45 * s, z, 0.38 * s, 0.32 * s, 0.45 * s, '#a07a50', 12); for (const k of [0.15, 0.7]) this.cyl('metal', x, y + k * s, z, 0.375 * s, 0.375 * s, 0.06, '#4a4440', 12); }); if (y < 0.1) this.solid(x, z, 0.36 * s, 0.9); }
  crate(x, z, s = 0.8, y = 0, ry = 0) { const h = s / 2, sn = Math.sin(ry), cs = Math.cos(ry); for (let i = 0; i < 4; i++) { const o = (i % 2 - 0.5) * h, t = i > 1; this.model('wooden_crate_02', x + (t ? sn : cs) * o, y + (t ? h : 0), z + (t ? cs : -sn) * o, ry + (t ? Math.PI / 2 : 0) + (this.q() - 0.5) * 0.05, [h * 0.98, h, s * 1.02]); }
    this.plain = true; this.box('wood', x, y, z, s, s, s, '#a8845a', ry); for (const k of [0, s - 0.09]) this.box('wood', x, y + k, z, s + 0.07, 0.1, s + 0.07, '#7a5c3c', ry); this.plain = false; if (y < 0.1) this.solidBox(x, z, s / 2, s / 2, s, ry); }
  stall(x, z, yaw, color) { this.at(x, 0, z, yaw, () => { for (const a of [1, -1]) for (const b of [1, -1]) this.box('wood', a * 1.4, 0, b * 0.9, 0.12, b > 0 ? 2.2 : 2.7, 0.12, '#7a5a3a'); this.box('wood', 0, 0.85, 0.3, 3, 0.1, 1.1, '#8a6844'); this.box('wood', 0, 0, 0.75, 3, 0.85, 0.08, '#6a4e34'); for (let i = 0; i < 6; i++) this.add('flag', new THREE.PlaneGeometry(0.54, 2.4, 1, 4), -1.35 + i * 0.54, 2.48, 0.05, -Math.PI / 2 + 0.25, 0, 0, i % 2 ? '#d8c8a8' : color, { vary: 0.05 }); const fr = ['#b04a2a', '#c08a30', '#6a8a3a', '#8a4a5a']; for (let i = 0; i < 26; i++) this.add('flag', new THREE.SphereGeometry(0.075, 7, 5), -1.25 + this.r() * 2.5, 1.0 + this.r() * 0.08, -0.05 + this.r() * 0.7, 0, 0, 0, fr[Math.floor(i / 7)]); this.model('wicker_basket_01', -1.1, 0.95, 0.5, 0.3, 1.25); this.model('wicker_basket_01', 0.35, 0.95, 0.55, 1.9, 1.15); this.model('wooden_bucket_01', 1.75, 0, 0.5, 0.8, 0.95); this.solidBox(0, 0.3, 1.55, 0.7, 1.1); }); }
  rock(x, y, z, s, { mat = 'rock', color = '#ffffff', solid = true, flat = 0.75 } = {}) {
    const real = mat === 'rock'; if (real) { const n = BOULDERS[Math.floor(this.q() * 4)]; this.model(n, x, y - s * flat * 0.45, z, this.q() * 6.28, [s * (1.7 + this.q() * 0.3), s * flat * 1.4, s * (1.7 + this.q() * 0.3)], null, color); this.plain = true; } const g = new THREE.IcosahedronGeometry(s, 3), p = g.attributes.position, o = this.r() * 90; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 0.72 + fbm(a / s * 1.5 + o, b / s * 1.5 + c / s * 1.3 + o, 4) * 0.62; p.setXYZ(i, a * k, b * k * flat, c * k); } g.computeVertexNormals(); this.add(mat, smoothNormals(g), x, y, z, 0, this.r() * 6, 0, color); this.plain = false; if (solid) this.solid(x, z, s * 0.85, s); }
}
function smoothNormals(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(); const key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) ?? new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); m.set(k, v); } for (let i = 0; i < p.count; i++) { const v = m.get(key(i)); const l = v.length() || 1; n.setXYZ(i, v.x / l, v.y / l, v.z / l); } return g; }

/** Terén: 4 textúry (základ, cesta, skala, sneh) miešané podľa váh vo vertexoch. */
export const terrain = (o) => naraz(teren(o));
/** `von(x, z)` vynechá štvorčeky, ktoré už patria susednému kraju. */
export function* teren({ size, seg = 160, height, weights, layers = ['grass', 'dirt', 'rock', 'snow'], tint, von }) {
  const N = seg + 1, count = N * N, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2), w = new Float32Array(count * 4), c = new Float32Array(count * 3), col = new THREE.Color(), D = size / seg, g = new THREE.BufferGeometry();
  for (let j = 0, i = 0; j < N; j++) { for (let k = 0; k < N; k++, i++) { const x = k * D - size / 2, z = j * D - size / 2; pos[i * 3] = x; pos[i * 3 + 1] = height(x, z); pos[i * 3 + 2] = z; uv[i * 2] = k / seg; uv[i * 2 + 1] = 1 - j / seg; } yield; }
  // sklon zo susedných výšok; na okraji stačí jedna strana
  for (let j = 0, i = 0; j < N; j++) { for (let k = 0; k < N; k++, i++) { const l = k ? i - 1 : i, r = k < seg ? i + 1 : i, u = j ? i - N : i, d = j < seg ? i + N : i, nx = (pos[l * 3 + 1] - pos[r * 3 + 1]) / ((r - l) * D), nz = (pos[u * 3 + 1] - pos[d * 3 + 1]) / ((d - u) / N * D), L = 1 / Math.sqrt(nx * nx + 1 + nz * nz); nor[i * 3] = nx * L; nor[i * 3 + 1] = L; nor[i * 3 + 2] = nz * L; } if (j % 8 === 7) yield; }
  for (let j = 0, i = 0; j < N; j++) { for (let q = 0; q < N; q++, i++) { const x = pos[i * 3], z = pos[i * 3 + 2]; w.set(weights(x, z, nor[i * 3 + 1], pos[i * 3 + 1]), i * 4); col.set('#ffffff'); tint?.(col, x, z); const k = 0.82 + fbm(x * 0.07 + 90, z * 0.07 + 90, 3) * 0.36; c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k; } yield; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true }), U = {}, low = layers.map(surface); low.forEach((t, i) => { U['tC' + i] = { value: t }; U['tN' + i] = { value: null }; U['tD' + i] = { value: null }; }); U.uTile = { value: new THREE.Vector4(...layers.map((l) => 1 / TILE[l])) };
  m.defines.HRUBE = ''; m.userData.skin = { names: [...layers], put(S) { layers.forEach((_, i) => { U['tC' + i].value = S?.[i].c ?? low[i]; U['tN' + i].value = S?.[i].n ?? null; U['tD' + i].value = S?.[i].d ?? null; }); const full = !!S?.every((s) => s.d && s.n); define(m, { HRUBE: !full, RELIEF: full && RELIEF.on }); } };
  const deep = layers.map((l) => ((DEEP[l] ?? 0) / TILE[l]).toFixed(5)), lay = (i, l) => `if(vW[${i}]>.02){ vec2 u=vP*uTile[${i}],x1=dFdx(u),x2=dFdy(u);
          #ifdef RELIEF
          ${DEEP[l] ? `if(near>0.&&vW[${i}]>.25) u=dig(tD${i},u,pV,${deep[i]}*near,x1,x2);` : ''}
          #endif
          vec4 d=textureGrad(tD${i},u,x1,x2); vec3 c=textureGrad(tC${i},u,x1,x2).rgb; ${['grass', 'rock', 'snow', 'dirt', 'sand'].includes(l) ? `c=mix(c,textureGrad(tC${i},u*.23+.37,x1*.23,x2*.23).rgb,.42);` : l === 'trail' ? `c=mix(c,textureGrad(tC${i},u*.31+.37,x1*.31,x2*.31).rgb,.25)*mix(.66,1.1,smoothstep(.45,.95,vW[${i}]));` : ''} c*=mix(1.,d.r,.6); float h=max(0.,d.b*.55+vW[${i}]*1.4-.35); h*=h; h*=h; sw+=h; cc+=c*h; nr+=nz(textureGrad(tN${i},u,x1,x2).xy)*h; ro+=d.g*h; gH+=d.b*h; mudd+=${l === 'cobble' || l === 'dirt' ? 'h' : l === 'trail' ? 'h*.5' : '0.'}; }`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uMok: MOKRO, uDazd: DAZD, uT: wind });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; varying vec4 vW; varying vec2 vP; varying vec3 vWn; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=aW; vP=position.xz; vWn=normal; vWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vW; varying vec2 vP; varying vec3 vWn; varying vec3 vWp; uniform sampler2D tC0,tC1,tC2,tC3;\n#ifndef HRUBE\nuniform sampler2D tN0,tN1,tN2,tN3,tD0,tD1,tD2,tD3;\n#endif\nuniform mat4 modelMatrix; uniform vec4 uTile; uniform float uMok,uDazd,uT; float gWet,gR; vec3 gN; vec3 nz(vec2 q){ q=q*2.-1.; return vec3(q,sqrt(max(0.,1.-dot(q,q)))); } ${NOISE}\n${DIG}`)
      .replace('#include <map_fragment>', `
        #ifdef HRUBE
          vec4 w=vW*vW; w/=dot(w,vec4(1.)); vec3 cc=vec3(0.); ${[0, 1, 2, 3].map((i) => `if(w[${i}]>.03) cc+=texture2D(tC${i},vP*uTile[${i}]).rgb*w[${i}];`).join(' ')}
          diffuseColor.rgb*=cc*(.78+nn(vP*.16+5.)*.4); gWet=0.; gR=.95; gN=vec3(0.,0.,1.); float tm=uMok>.01?nn(vP*.3+5.):0.;
        #else
          vec3 cc=vec3(0.),nr=vec3(0.); float sw=1e-5,ro=0.,gH=0.,mudd=0.; vec3 pV=normalize((cameraPosition-vWp)*mat3(modelMatrix)).xzy; float near=1.-smoothstep(10.,22.,vViewPosition.z);
          ${layers.map((l, i) => lay(i, l)).join('\n          ')}
          cc/=sw; ro/=sw; gH/=sw; mudd/=sw; gN=normalize(nr+vec3(0.,0.,1e-4)); diffuseColor.rgb*=cc;
          float tm=ff(vP*.16+5.),tn=ff(vP*.8); diffuseColor.rgb*=.7+tm*.55; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.82,1.02,.7),smoothstep(.5,.75,tn)*.5); gWet=smoothstep(.5,.68,tm)*mudd*.9*smoothstep(.7,.3,gH); diffuseColor.rgb*=1.-gWet*.45; gR=ro;
        #endif
        /* dážď: zem stmavne a v priehlbinách sa spoja mláky, v ktorých robia kvapky kruhy */ if(uMok>.01){ float sn=${layers.includes('snow') ? `vW[${layers.indexOf('snow')}]` : '0.'}, mlaka=smoothstep(.64-.12*uMok,.70-.12*uMok,tm)*smoothstep(.93,.985,normalize(vWn).y)*uMok*(1.-sn), mk=uMok*(1.-sn); diffuseColor.rgb*=1.-mk*.30-mlaka*.28; gWet=max(gWet,max(mk*.34,mlaka*.8)); if(uDazd>.05&&mlaka>.3&&vViewPosition.z<22.){ vec2 q=vP*2.6,c=floor(q),f=fract(q)-.5; float h=hh(c),t=fract(uT*1.7+h*7.); float d=length(f-(vec2(hh(c+3.),hh(c+9.))-.5)*.5); float o=sin((d-t*.42)*46.)*exp(-pow((d-t*.42)*13.,2.))*(1.-t); gN.xy+=normalize(f+1e-4)*o*1.6*uDazd; } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(gR,.1,gWet);')
      .replace('#include <normal_fragment_maps>', '{ vec3 N=normalize(vWn); vec3 q=gN; q.xy*=(uDazd>.05?1.-gWet*.35:1.-gWet*.8)*mix(1.,.45,smoothstep(8.,30.,vViewPosition.z)); normal=normalize((viewMatrix*vec4(mat3(modelMatrix)*normalize(vec3(q.x,0.,q.y)+N*max(q.z,.2)),0.)).xyz); }');
  };
  m.customProgramCacheKey = () => 'odotia-ground-' + layers.join(); return yield* tiles(g, m, seg, von);
}
/** Terén po štvorcoch: mimo záberu sa nekreslia a vzdialené majú dvojnásobne redšiu sieť. Okraj štvorca má vždy všetky body, takže medzi susedmi nevznikne škára. */
function* tiles(g, m, seg, von) {
  const N = Math.max(1, Math.round(seg / 42 / 2) * 2), root = new THREE.Group(), p = g.attributes.position, at = (i, j) => j * (seg + 1) + i, cut = Array.from({ length: N + 1 }, (_, k) => (k === N ? seg : Math.round((k * seg) / N / 2) * 2)), mimo = von ? (i, j, e, f) => { const a = at(i, j), b = at(e, f); return von((p.getX(a) + p.getX(b)) / 2, (p.getZ(a) + p.getZ(b)) / 2); } : () => false; root.userData.ground = true;
  for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
    const [x0, x1, z0, z1] = [cut[a], cut[a + 1], cut[b], cut[b + 1]], fine = [], far = []; for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) if (!mimo(i, j, i + 1, j + 1)) fine.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
    for (let j = z0; j < z1; j += 2) for (let i = x0; i < x1; i += 2) { const e = Math.min(i + 2, x1), f = Math.min(j + 2, z1); if (mimo(i, j, e, f)) continue; if (e - i < 2 || f - j < 2) { for (let y = j; y < f; y++) for (let x = i; x < e; x++) far.push(at(x, y), at(x, y + 1), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1), at(x + 1, y)); continue; }
      const ring = [at(i, j), ...(i === x0 ? [at(i, j + 1)] : []), at(i, f), ...(f === z1 ? [at(i + 1, f)] : []), at(e, f), ...(e === x1 ? [at(e, j + 1)] : []), at(e, j), ...(j === z0 ? [at(i + 1, j)] : [])], c = at(i + 1, j + 1); ring.forEach((v, k) => far.push(c, v, ring[(k + 1) % ring.length])); }
    if (!fine.length) continue; const box = new THREE.Box3(), v = new THREE.Vector3(); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) box.expandByPoint(v.fromBufferAttribute(p, at(i, j)));
    const L = [fine, far].map((ix) => { const q = compact(g, ix); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return q; });
    const t = new THREE.Mesh(L[0], m); t.receiveShadow = true; t.userData.tile = L; root.add(t); yield;
  }
  return root;
}

/** Zalesnené kopce hneď za mapou. Zakryjú okraj terénu a plynule prejdú do vzdialenej krajiny na oblohe (render/environment.js). */
/** `more`: na severe hory chýbajú, tam sa kraj otvára k moru. */
export function mountains({ r0 = 190, r1 = 640, height = 190, seed = 3, snow = 0.5, y = -14, more = false, piesok = false, dole }) {
  const A = 240, R = 30, Q = 8, pos = [], idx = [], V = height * 0.24;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const t = j / R, r = lerp(r0, r1, t ** 1.4), g = (i / A) * Math.PI * 2, x = Math.cos(g) * r, z = Math.sin(g) * r, n = 1 - Math.abs(fbm(x * 0.0052 + seed * 9 + 50, z * 0.0052 + 50, 4) * 2 - 1), e = smooth(0, 0.35, t) * (1 - smooth(0.6, 1, t) * 0.75); pos.push(x, y + n ** 1.7 * V * e + (fbm(x * 0.02 + 50, z * 0.02 + 50, 3) - 0.4) * 20 * e - (more ? 160 * smooth(0.12, -0.12, z / r) : 0) - (dole ? dole(x, z) * 260 : 0), z); }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const p = j * (A + 1) + i, q = p + A + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const zima = snow > 0.8, DUNY = 'float gr=nn(vWq.xz*vec2(.018,.05)+3.); vec3 c=mix(vec3(.46,.29,.14),vec3(.62,.42,.22),gr); c=mix(c,vec3(.36,.21,.12)*(.8+.4*nn(vec2(vWq.y*.35,3.))),smoothstep(.80,.58,normalize(vWn).y)); diffuseColor.rgb=c;', m = { material: new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.55, side: THREE.DoubleSide }) }; m.material.customProgramCacheKey = () => `odotia-kopce-${zima}${piesok}`; m.material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWq=position; vWn=normal;');
    // koruny stromov: hrbolčeky, ktoré sa v diaľke zlejú, medzi nimi čistinky a skalky na strmom svahu
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform mat4 modelMatrix; varying vec3 vWq; varying vec3 vWn; ${NOISE} float kor(vec2 p){ return nn(p*.42)*.6+nn(p*.95+7.)*.4; }`)
      .replace('#include <color_fragment>', piesok ? DUNY : `float ny=normalize(vWn).y, big=nn(vWq.xz*.013+3.)*.65+nn(vWq.xz*.041)*.35, k=kor(vWq.xz), les=smoothstep(.30,.44,big+(k-.5)*.12), sk=smoothstep(.86,.74,ny+(k-.5)*.14);
        k=mix(k,.5,smoothstep(120.,330.,vFogDepth)); vec3 wd=mix(vec3(.016,.030,.014),vec3(.050,.070,.028),k*k)*(.8+.5*nn(vWq.xz*.09)), lu=mix(vec3(.075,.080,.030),vec3(.12,.11,.045),nn(vWq.xz*.16)); vec3 c=mix(mix(lu,wd,les),vec3(.13,.115,.11)*(.6+.8*k),sk*(1.-les*.6)); ${zima ? 'c=mix(c,vec3(.80,.86,.96),mix(1.,.45*smoothstep(.45,.75,k)+.2,les)*(1.-sk*.6));' : ''} diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', piesok ? '' : `{ float e=.7, f=clamp(1.25-vFogDepth*.0042,0.,1.), a=kor(vWq.xz), gx=kor(vWq.xz+vec2(e,0.))-a, gz=kor(vWq.xz+vec2(0.,e))-a; vec3 w=normalize(normalize(vWn)-vec3(gx,0.,gz)*2.4*f*(.25+.75*les)); normal=normalize((viewMatrix*modelMatrix*vec4(w,0.)).xyz)*faceDirection; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n float fogFactor=clamp(1.-exp(-vFogDepth*fogDensity*.2),0.,.7); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif'); };
  /* výseky: karta spracuje iba hory pred kamerou */ const out = new THREE.Group(), W = A / Q; for (let q = 0; q < Q; q++) { const ix = []; for (let j = 0; j < R; j++) for (let k = (j * A + q * W) * 6; k < (j * A + (q + 1) * W) * 6; k++) ix.push(idx[k]); out.add(new THREE.Mesh(compact(g, ix), m.material)); } return out;
}

/** Rozdelí inštancie na štvorce, aby karta nekreslila to, čo je mimo záberu alebo mimo tieňov. */
export function chunks(geo, mat, mats, cols, size) {
  const by = new Map(); mats.forEach((m, i) => { const k = `${Math.floor(m.elements[12] / size)},${Math.floor(m.elements[14] / size)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(i); });
  return [...by.values()].map((l) => { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((i, j) => { m.setMatrixAt(j, mats[i]); if (cols) m.setColorAt(j, cols[i]); }); m.computeBoundingSphere(); m.boundingSphere.radius += 1; return m; });
}
let branch, blade;
/** Posilnenie alfy v diaľke, mriežka pri kamere a okno okolo hrdinu zdieľa plný aj hĺbkový prechod listov, inak by sa ich výrezy rozišli. */
const MIP_LISTY = '{ vec2 q=vMapUv*vec2(textureSize(map,0)); float l=.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))); diffuseColor.a*=1.+max(0.,l)*.22; }';
const HASH_OKNO = 'fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))';
const BLIZKO = (z) => `{ float z=${z}; if(z<6.5 && ${HASH_OKNO}>smoothstep(3.,6.5,z)) discard; }`;
const OKNO = (z) => `if(uHrd.w>0.){ vec2 hp=gl_FragCoord.xy-uHrd.xy; float r2=dot(hp,hp); if(uHrd.z-(${z})>.5 && r2<uHrd.w*uHrd.w && smoothstep(uHrd.w,uHrd.w*.55,sqrt(r2))>${HASH_OKNO}) discard; }`;
/** Chvenie konárov vo vetre; rovnaký kód musí mať plný aj hĺbkový prechod, inak by hĺbky nesadli. */
const VERT_VIETOR = (amt) => `#include <begin_vertex>\n{ vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.); float w=sin(uT*1.6+ip.x*.4+ip.z*.3+position.y*.35)*.6+sin(uT*3.3+ip.x+position.x)*.25; transformed.x+=w*${amt}*position.y; transformed.z+=w*${amt * 0.6}*position.y; }`;
const conifer = (lite, sparse) => {
  const L = [], r = rng(21); const trunk = new THREE.CylinderGeometry(0.05, 0.26, 9, lite ? 5 : 12).translate(0, 4.5, 0), tu = trunk.attributes.uv; for (let i = 0; i < tu.count; i++) tu.setXY(i, tu.getX(i) * 1.4, tu.getY(i) * 9);
  const T = sparse ? 10 : 19; // riedky strom do diaľky: menej vetiev, zato širších
  for (let t = 0; t < T; t++) { const k = t / (T - 1), y = 1.2 + k * 7.9, len = lerp(2.75, 0.5, k ** 0.9) * (0.88 + r() * 0.24) * (sparse ? 1.3 : 1), n = sparse ? 4 : k > 0.8 ? 5 : 7; for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(len * 1.05, len, lite ? 1 : 2, lite ? 1 : 2).translate(0, len / 2, 0), p = g.attributes.position; for (let v = 0; v < p.count; v++) { const yy = p.getY(v) / len; p.setZ(v, -yy * yy * len * 0.2 - Math.abs(p.getX(v)) * 0.22); } const a = (i / n) * 6.283 + t * 0.9 + r() * 0.4; g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-Math.PI / 2 - lerp(0.16, -0.7, k) + (r() - 0.5) * 0.22, (r() - 0.5) * 0.5, 0))); g.applyMatrix4(new THREE.Matrix4().makeRotationY(a)); g.translate(0, y + r() * 0.25, 0); const nn = g.attributes.normal, q = g.attributes.position; for (let v = 0; v < nn.count; v++) { const x = q.getX(v), z = q.getZ(v), l = Math.hypot(x, z, 1.3); nn.setXYZ(v, x / l, 1.3 / l * 0.8 + 0.15, z / l); } L.push(g); } }
  return { trunk, leaves: mergeGeometries(L) };
};
let coniferGeo;
export const wind = { value: 0 };
export const tickWind = (t) => { wind.value = t; };
const sway = (m, amt, name, snowy) => {
  const low = m.map; m.userData.skin = { names: [name], put(S) { const s = S?.[0]; m.map = s?.c ?? low; m.normalMap = s?.n ?? null; m.alphaToCoverage = !!RELIEF.msaa; define(m, { FOTO: !!s }); m.needsUpdate = true; } }; if (snowy) m.defines.SNEH = ''; m.customProgramCacheKey = () => `odotia-sway-${name}`;
  m.onBeforeCompile = (s) => { if (name === 'vetva') s.uniforms.uHrd = HRDINA; s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <map_fragment>', `#include <map_fragment>
 ${MIP_LISTY} // v diaľke by priehľadnosť listy zožrala
${name === 'vetva' ? ` ${BLIZKO('vViewPosition.z')} // konáre tesne pred kamerou nezakrývajú hrdinu\n ${OKNO('vViewPosition.z')} // okno okolo hrdinu: lístie medzi ním a kamerou sa rozplynie` : ' #ifdef FOTO\n diffuseColor.rgb*=vec3(1.75,2.05,1.35);\n #endif'}
 #ifdef SNEH
 { float g=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.rgb=mix(diffuseColor.rgb*1.2,vec3(.80,.87,.97),smoothstep(.0,.09,g)*.72); }
 #endif`); if (name === 'vetva') s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uHrd;'); s.uniforms.uT = wind; s.uniforms.uNohy = NOHY; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT; uniform vec4 uNohy[${N_NOH}];`).replace('#include <begin_vertex>', name === 'trava' ? `#include <begin_vertex>\n{ vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.); float w=sin(uT*1.6+ip.x*.4+ip.z*.3+position.y*.35)*.6+sin(uT*3.3+ip.x+position.x)*.25; transformed.x+=w*${amt}*position.y; transformed.z+=w*${amt * 0.6}*position.y; vec2 od=vec2(0.); for(int i=0;i<${N_NOH};i++){ vec4 n=uNohy[i]; vec2 d=ip.xz-n.xz; float L=length(d); if(L<1.25&&abs(ip.y-n.y)<1.) od+=d/max(L,.08)*(1.-L/1.25)*(.55+.75*n.w); } if(dot(od,od)>0.){ mat3 im=mat3(instanceMatrix); vec3 o=vec3(od.x,-length(od)*.55,od.y)*position.y*1.15; transformed+=transpose(im)*o/dot(im[0],im[0]); } }` : VERT_VIETOR(amt)); }; return m; };
/** Lacný predkrok hĺbky pre koruny stromov: zapíše iba najbližšiu vrstvu lístia a hĺbkový test potom zahodí tieňovanie skrytých vrstiev ešte pred výpočtom. Vytrhnutie listov, diaľková alfa, mriežka pri kamere, chvenie aj okno okolo hrdinu musia byť rovnaké ako v plnom materiáli. */
function hlbkaListov() {
  const m = new THREE.MeshDepthMaterial({ map: branch, alphaTest: 0.42, side: THREE.DoubleSide });
  m.colorWrite = false;
  m.userData.skin = { names: ['vetva'], put(S) { const s = S?.[0]; m.map = s?.c ?? branch; m.needsUpdate = true; } };
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = wind; s.uniforms.uHrd = HRDINA;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying float vVz;').replace('#include <begin_vertex>', VERT_VIETOR(0.006)).replace('#include <project_vertex>', '#include <project_vertex>\nvVz=-mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vVz; uniform vec4 uHrd;').replace('#include <map_fragment>', `#include <map_fragment>\n${MIP_LISTY}\n${BLIZKO('vVz')}\n${OKNO('vVz')}`);
  };
  m.customProgramCacheKey = () => 'odotia-vetva-hlbka'; return m;
}
/** items: [x, y, z, mierka, odtieň 0..1, sneh 0..1] */
let bark; /** Kmeň s kôrou v metroch. */
const trunkMat = () => (bark ??= weathered(new THREE.MeshStandardMaterial({ roughness: 1 }), 'bark'));
export const trees = (items, o) => naraz(stromy(items, o));
export function* stromy(items, { snowy = '#dfe8f0', white = false } = {}) {
  branch ??= branchTexture(); coniferGeo ??= [conifer(LITE), conifer(true), conifer(true, true)]; const [near, far, tiny] = coniferGeo, g = new THREE.Group(), N = items.length, r = rng(17); const lm = sway(new THREE.MeshStandardMaterial({ map: branch, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82 }), 0.006, 'vetva', white), tm = trunkMat(), dm = hlbkaListov();
  const mats = [], cols = [], c = new THREE.Color(), sn = new THREE.Color(snowy);
  items.forEach(([x, y, z, s, h = 0.5, snow = 0], i) => { M4.compose(V.set(x, y - 0.2, z), Q.setFromEuler(E.set((r() - 0.5) * 0.06, r() * 6.3, (r() - 0.5) * 0.06)), new THREE.Vector3(s * (0.85 + r() * 0.3), s, s * (0.85 + r() * 0.3))); mats.push(M4.clone()); c.setHSL(0.19 + h * 0.14, 0.34, 0.66 + r() * 0.24).multiplyScalar(1.3); if (white) c.set('#ffffff').multiplyScalar(0.92 + r() * 0.2); else if (snow) c.lerp(sn, snow * 0.7).multiplyScalar(1 + snow * 2.2); cols.push(c.clone()); });
  yield;
  for (const m of chunks(near.leaves, lm, mats, cols, 40)) { m.userData.lod = [near.leaves, far.leaves, tiny.leaves]; m.castShadow = !LITE; m.receiveShadow = true; g.add(m); const p = new THREE.InstancedMesh(near.leaves, dm, m.count); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M4); p.setMatrixAt(i, M4); } p.computeBoundingSphere(); p.boundingSphere.radius += 1; p.renderOrder = -1; p.castShadow = false; p.userData.lod = m.userData.lod; p.userData.hlbka = true; m.userData.pre = p; g.add(p); } yield; for (const m of chunks(near.trunk, tm, mats, null, 40)) { m.userData.lod = [near.trunk, far.trunk, null]; m.castShadow = !LITE; g.add(m); } g.userData.trees = true; g.userData.stromy = items; return g;
}
/** Papradie, pne a popadané kmene pri stromoch. Kreslia sa iba s podrobnými modelmi. */
export function litter(k, list, H, free) {
  const r = rng(404); for (const [i, [x, , z, , , snow = 0]] of list.entries()) { if (snow > 0.35) continue; const a = r() * 6.28, put = (d, fn) => { const X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (free(X, Z)) fn(X, H(X, Z), Z); };
    if (i % 3) for (let j = 0; j < 2; j++) put(0.9 + j * 0.8 + r() * 0.4, (X, y, Z) => k.model('fern_02', X, y - 0.04, Z, r() * 6.28, 0.8 + r() * 0.9)); if (i % 19 === 3) put(1.5, (X, y, Z) => { k.model('tree_stump_01', X, y - 0.06, Z, r() * 6.28, 0.7); k.solid(X, Z, 0.42, 0.5); }); if (i % 13 === 5) put(1.9, (X, y, Z) => k.model('dead_tree_trunk', X, y - 0.05, Z, a, 1.15)); }
}
export const grass = (list) => naraz(trava(list));
export function* trava(list) {
  const g0 = rng(77), items = LITE ? list.filter((_, i) => i % 5 < 3).map(([x, y, z, s, n]) => [x, y, z, s * 1.2, n]) : list.flatMap((it) => { const o = [it]; const a = g0() * 6.28; o.push([it[0] + Math.cos(a) * 0.34, it[1], it[2] + Math.sin(a) * 0.34, it[3] * (0.55 + g0() * 0.35), it[4]]); return o; });
  blade ??= grassTexture(); const q = [0, 0.8, 1.6, 2.4].map((a) => new THREE.PlaneGeometry(0.95, 0.52, 1, 2).translate(0, 0.25, 0).rotateY(a)), geo = mergeGeometries(q), n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  const mats = [], cols = [], mat = sway(new THREE.MeshStandardMaterial({ map: blade, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }), 0.12, 'trava'), c = new THREE.Color(), r = rng(31), white = new THREE.Color('#ffffff'), g = new THREE.Group();
  for (const [i, [x, y, z, s, snow = 0]] of items.entries()) { M4.compose(V.set(x, y - 0.03, z), Q.setFromEuler(E.set(0, r() * 6.3, 0)), new THREE.Vector3(s, s * (0.7 + r() * 0.6), s)); mats.push(M4.clone()); c.setHSL(0.12 + noise(x * 0.13 + 50, z * 0.13 + 50) * 0.13, 0.45, 0.82 + r() * 0.3).multiplyScalar(1.5).lerp(white, snow); cols.push(c.clone()); if (i % 200 === 199) yield; } for (const m of chunks(geo, mat, mats, cols, 30)) { m.receiveShadow = true; m.userData.grass = true; g.add(m); } return g;
}

/** Voda alebo láva s animovaným povrchom. */
export function liquid(geo, kind) {
  const u = { uT: wind, uNohy: NOHY, uDazd: DAZD }, lava = kind === 'lava'; const m = lava ? new THREE.MeshBasicMaterial({ color: '#ffffff' }) : new THREE.MeshStandardMaterial({ color: '#0f3c46', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88, emissive: '#0a4a58', emissiveIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    const N = `uniform float uDazd; uniform vec4 uNohy[${N_NOH}];` + 'uniform float uT; varying vec3 vWp; float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);} float ff(vec2 p){return nn(p)*.5+nn(p*2.1+3.)*.28+nn(p*4.3+9.)*.15;}';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + N);
    if (lava) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec2 p=vWp.xz*.16; float q=ff(p+vec2(uT*.05,uT*.03)+ff(p*1.8-uT*.04)*1.6); float v=smoothstep(.30,.52,q); float cr=1.-smoothstep(.0,.09,abs(q-.44)); diffuseColor.rgb=mix(vec3(1.25,.24,.02),vec3(.07,.02,.02),v)+vec3(1.3,.45,.05)*cr*.8;');
    else s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec2 p=vWp.xz*.55; float e=.12; vec2 o=vec2(uT*.25,uT*.13); float a=ff(p+o)+ff(p*1.7-o*1.2),b=ff(p+o+vec2(e,0.))+ff((p+vec2(e,0.))*1.7-o*1.2),c=ff(p+o+vec2(0.,e))+ff((p+vec2(0.,e))*1.7-o*1.2); vec3 wn=normalize(vec3((a-b)*.55,1.*e*4.,(a-c)*.55)); for(int i=0;i<${N_NOH};i++){ vec4 n=uNohy[i]; vec2 d=vWp.xz-n.xz; float L=length(d); if(L<3.6&&abs(vWp.y-n.y)<1.3) wn.xz+=d/max(L,.05)*sin(L*9.-uT*8.)*exp(-L*1.1)*n.w*.55; } if(uDazd>.05){ vec2 q=vWp.xz*2.2,k=floor(q),f=fract(q)-.5; float t=fract(uT*1.6+hh(k)*7.),L=length(f),r=(L-t*.45)*14.; wn.xz+=f/max(L,.05)*sin(r*3.)*exp(-r*r)*(1.-t)*uDazd*.5; } wn=normalize(wn); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=.35+pow(ff(vWp.xz*.3+uT*.08),2.)*3.2;');
  };
  m.customProgramCacheKey = () => 'odotia-' + kind; return new THREE.Mesh(geo, m);
}
export { clamp, glowTexture };
