import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { angDiff, clamp, fbm, noise } from '../core/math.js';
import { surface } from './textures.js';

/** Eliptické rezy [y, rx, rz, ox, oz] spojené do hladkej plochy. */
export function loft(sections, seg = 16, { capTop = true, capBottom = true, shape } = {}) {
  const pos = [], uv = [], idx = [], S = [...sections];
  if (capBottom) S.unshift([S[0][0], 1e-4, 1e-4, S[0][3], S[0][4]]);
  if (capTop) S.push([S.at(-1)[0], 1e-4, 1e-4, S.at(-1)[3], S.at(-1)[4]]);
  S.forEach(([y, rx, rz, ox = 0, oz = 0], j) => {
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, k = shape ? shape(a, y, j) : 1; pos.push(ox + Math.sin(a) * rx * k, y, oz + Math.cos(a) * rz * k); uv.push((i / seg) * 2, y * 2); }
  });
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; const up = S[j + 1][0] >= S[j][0] || true; if (up) idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // zjemni šev
  const nrm = g.attributes.normal; for (let j = 0; j < S.length; j++) { const a = j * (seg + 1), b = a + seg; const v = new THREE.Vector3(nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)).normalize(); nrm.setXYZ(a, v.x, v.y, v.z); nrm.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
export const ball = (r, sx = 1, sy = 1, sz = 1, d = 16) => new THREE.SphereGeometry(r, d, Math.max(6, d * 0.7 | 0)).scale(sx, sy, sz);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const tube = (pts, r, seg = 12, rad = 6, taper = 0) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const g = new THREE.TubeGeometry(c, seg, r, rad); if (taper) { const p = g.attributes.position; for (let j = 0; j <= seg; j++) { const q = c.getPointAt(j / seg), k = 1 - taper * (j / seg); for (let i = 0; i <= rad; i++) { const n = j * (rad + 1) + i; p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k); } } g.computeVertexNormals(); } return g; };
export const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));

let charMat;
/** Jeden materiál pre všetky postavy: farba, kovovosť, drsnosť a žiara idú cez vertexy. */
export function characterMaterial() {
  if (charMat) return charMat;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, normalMap: surface('cloth', 1, 1.2).normalMap, side: THREE.DoubleSide });
  m.normalScale.set(0.35, 0.35); charMat = m; return m;
}
export function instanceMaterial() {
  const m = characterMaterial().clone(); const u = { uFlash: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: 1 }, uFade: { value: 1 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMR; varying vec3 vMR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=aMR;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR; uniform vec3 uFlash; uniform float uGlow; uniform float uFade;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMR.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.x;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*vMR.z*uGlow + uFlash;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if(uFade<0.999){ float r=pow(1.0-abs(dot(normalize(vViewPosition),normal)),2.0); gl_FragColor=vec4(mix(vec3(0.35,1.0,0.7),gl_FragColor.rgb,uFade),max(uFade,r*0.8)); }');
  };
  m.customProgramCacheKey = () => 'odotia-char'; m.userData.u = u; return m;
}

export class RigBuilder {
  constructor(bones) { this.bones = {}; this.order = []; this.parts = []; for (const [n, parent, x, y, z] of bones) this.bone(n, parent, x, y, z); }
  /** Pozície kostí sú v súradniciach modelu (bind póza). */
  bone(name, parent, x, y, z) { this.bones[name] = { parent, p: new THREE.Vector3(x, y, z), i: this.order.length }; this.order.push(name); return this; }
  /** bone = názov, alebo funkcia (x,y,z) → [kosťA, kosťB, váhaB]. */
  add(g, bone, color, { metal = 0, rough = 0.8, glow = 0, vary = 0.12, colorFn } = {}) {
    g = g.index ? g : mergeGeometries([g]); if (!g.index) { g.setIndex([...Array(g.attributes.position.count).keys()]); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const N = g.attributes.position.count, col = new Float32Array(N * 3), mr = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), base = new THREE.Color(color), c = new THREE.Color(), p = g.attributes.position;
    for (let i = 0; i < N; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); c.copy(base); if (colorFn) colorFn(c, x, y, z);
      const k = 1 - vary + vary * 2 * noise(x * 23 + 50, y * 23 + z * 19 + 50); col.set([c.r * k, c.g * k, c.b * k], i * 3); mr.set([metal, clamp(rough + (k - 1) * 0.8, 0.05, 1), glow], i * 3);
      if (typeof bone === 'string') { si[i * 4] = this.bones[bone].i; sw[i * 4] = 1; }
      else { const [a, b, w] = bone(x, y, z); si[i * 4] = this.bones[a].i; si[i * 4 + 1] = this.bones[b].i; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMR', new THREE.BufferAttribute(mr, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    this.parts.push(g); return this;
  }
  both(fn) { fn(1, 'L'); fn(-1, 'R'); return this; }
  build() { return { geometry: mergeGeometries(this.parts), bones: this.bones, order: this.order }; }
}

/** Živá inštancia modelu so skeletom. */
export class Rig {
  constructor(proto, kind) {
    this.kind = kind; this.b = {}; const list = [];
    for (const n of proto.order) { const d = proto.bones[n], o = new THREE.Bone(); o.name = n; o.position.copy(d.p); if (d.parent) { o.position.sub(proto.bones[d.parent].p); this.b[d.parent].add(o); } o.userData.rest = o.position.clone(); this.b[n] = o; list.push(o); }
    this.material = instanceMaterial(); this.mesh = new THREE.SkinnedMesh(proto.geometry, this.material); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.mesh.add(list[0]); this.mesh.bind(new THREE.Skeleton(list)); this.group = new THREE.Group(); this.group.add(this.mesh);
    this.phase = Math.random() * 6; this.time = Math.random() * 10; this.pose = {}; for (const n of proto.order) this.pose[n] = [0, 0, 0]; this.lift = 0; this.liftNow = 0; this.lean = 0;
  }
  dispose() { this.material.dispose(); this.mesh.skeleton.dispose(); }
  zero() { for (const n in this.pose) { const p = this.pose[n]; p[0] = p[1] = p[2] = 0; } this.lift = 0; }
  addPose(o, w = 1) { for (const n in o) { const p = this.pose[n]; if (!p) continue; const q = o[n]; p[0] += (q[0] ?? 0) * w; p[1] += (q[1] ?? 0) * w; p[2] += (q[2] ?? 0) * w; } }
  fadePose(names, w) { for (const n of names) { const p = this.pose[n]; if (p) { p[0] *= w; p[1] *= w; p[2] *= w; } } }
  commit(dt, k = 18) { const a = 1 - Math.exp(-k * dt); for (const n in this.pose) { const p = this.pose[n], r = this.b[n].rotation; r.x += (p[0] - r.x) * a; r.y += (p[1] - r.y) * a; r.z += (p[2] - r.z) * a; } this.liftNow += (this.lift - this.liftNow) * a; const root = this.b[Object.keys(this.b)[0]]; root.position.y = root.userData.rest.y + this.liftNow; }
}
export { angDiff, fbm };
