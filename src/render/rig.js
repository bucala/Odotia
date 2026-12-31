import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { angDiff, clamp, fbm, noise } from '../core/math.js';
import { kus, minuty, tvar } from './kusy.js';
import { SURF, detailArray, fineArray } from './textures.js';

/** Eliptické rezy [y, rx, rz, ox, oz] spojené do hladkej plochy. */
function rezy(sections, seg = 16, { capTop = true, capBottom = true, shape } = {}) {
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
export const loft = tvar(rezy);
export const ball = (r, sx = 1, sy = 1, sz = 1, d = 16) => new THREE.SphereGeometry(r, d, Math.max(6, d * 0.7 | 0)).scale(sx, sy, sz);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const tube = tvar((pts, r, seg = 12, rad = 6, taper = 0) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const g = new THREE.TubeGeometry(c, seg, r, rad); if (taper) { const p = g.attributes.position; for (let j = 0; j <= seg; j++) { const q = c.getPointAt(j / seg), k = 1 - taper * (j / seg); for (let i = 0; i <= rad; i++) { const n = j * (rad + 1) + i; p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k); } } g.computeVertexNormals(); } return g; });
export const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));

const VERT = 'attribute vec4 aMR; varying vec4 vMR; varying vec3 vRP,vRN;', FRAG = `varying vec4 vMR; varying vec3 vRP,vRN; uniform vec3 uFlash; uniform float uGlow,uFade,uRana; uniform mediump sampler2DArray uDet;
const float DSC[8]=float[8](9.,5.,3.2,9.,9.,6.,3.,5.); const float DBU[8]=float[8](.0024,.003,.0012,.0026,.0011,.006,.005,.012); vec4 gDet; vec3 gGr;
void tri(float l,float s){ vec3 w=pow(abs(normalize(vRN)),vec3(5.)); w/=w.x+w.y+w.z; vec4 t; float k=0.; gDet=vec4(0.); gGr=vec3(0.);
 if(w.x>.02){t=texture(uDet,vec3(vRP.zy*s,l)); gDet+=w.x*t; k+=w.x; t-=.502; gGr+=w.x*vec3(0.,t.b,t.g);} if(w.y>.02){t=texture(uDet,vec3(vRP.xz*s,l)); gDet+=w.y*t; k+=w.y; t-=.502; gGr+=w.y*vec3(t.g,0.,t.b);} if(w.z>.02){t=texture(uDet,vec3(vRP.xy*s,l)); gDet+=w.z*t; k+=w.z; t-=.502; gGr+=w.z*vec3(t.g,t.b,0.);} gDet/=k; gGr*=256.*s/k; }`;
const DET = { value: null }; let fine;
/** Podrobné tkaniny, koža a oceľ z fotografií pre vysoké detaily; spoločné pre všetky postavy. */
export async function outfit(on, bitmap) { DET.value ??= detailArray(); if (!on) { outfit.on = false; DET.value = detailArray(); return; } outfit.on = true; try { const t = await (fine ??= fineArray(bitmap)); if (outfit.on) DET.value = t; } catch { fine = null; } }
/** Jeden materiál pre výstroj všetkých postáv: farba, kovovosť, drsnosť, žiara a druh povrchu idú cez vertexy, detail je trojplošne premietaný. */
export function instanceMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide }), u = { uFlash: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: 1 }, uFade: { value: 1 }, uRana: { value: 0 }, uDet: (DET.value ??= detailArray(), DET) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=aMR; vRP=position; vRN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float gLay=floor(vMR.w+.5); int li=int(gLay); tri(gLay,DSC[li]); float big=texture(uDet,vec3(vRP.xy*.9+vRP.z*.7,0.)).a; float glowing=step(.3,vMR.z);
 float cav=gLay==3.?mix(.12,1.25,gDet.r):gLay==4.?mix(.58,1.08,smoothstep(.12,.5,gDet.r)):gLay==2.?mix(.82,1.08,gDet.r):mix(.5,1.38,gDet.r); diffuseColor.rgb*=mix(cav*mix(.78,1.16,big),1.,glowing);
 float rana=0.,ryha=0.; if(uRana>.05&&glowing<.5){ float z=big*.7+gDet.r*.3; rana=smoothstep(.86-.42*uRana,.96-.42*uRana,z)*min(1.,uRana*1.4); vec3 rp=vRP*vec3(34.,21.,29.); float l=abs(fract(rp.x+rp.y*.6+sin(rp.z)*.35)-.5); ryha=vMR.x*smoothstep(.035,.0,l)*step(.52,fract(sin(floor(rp.x+rp.y*.6)*91.7)*437.5))*smoothstep(.15,.7,uRana); diffuseColor.rgb=mix(diffuseColor.rgb*(1.-rana*.62),vec3(.62,.60,.57),ryha*.55); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMR.y+(gDet.r-.5)*(vMR.x>.5?-.3:.3)+(big-.5)*.14+rana*.35-ryha*.1,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.x*(gLay==3.?smoothstep(.1,.5,gDet.r):1.);')
      .replace('#include <normal_fragment_maps>', '{ vec3 gg=gGr*DBU[li]*(1.-glowing); vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dot(gg,dFdx(vRP))*r1+dot(gg,dFdy(vRP))*r2); normal=normalize(abs(dt)*normal-gr); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vMR.z*uGlow+uFlash;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n if(uFade<0.999){ float r=pow(1.0-abs(dot(normalize(vViewPosition),normal)),2.0); gl_FragColor=vec4(mix(vec3(0.35,1.0,0.7),gl_FragColor.rgb,uFade),max(uFade,r*0.8)); }');
  };
  m.customProgramCacheKey = () => 'odotia-char'; m.userData.u = u; return m;
}

/** Odtieň látok, ktorý si hráč odomkol v Knihe činov. Kov, koža ani sivé látky sa nemenia. */
let ODTIEN = null;
export function sOdtienom(h, f) { ODTIEN = h ?? null; try { return f(); } finally { ODTIEN = null; } }
const HSL = {};
const prefarbi = (c, h) => { c.getHSL(HSL); return HSL.s > 0.12 ? c.setHSL(h, Math.min(0.85, HSL.s * 1.05 + 0.04), HSL.l) : c; };
export class RigBuilder {
  constructor(bones) { this.bones = {}; this.order = []; this.parts = []; this.extra = []; for (const [n, parent, x, y, z] of bones) this.bone(n, parent, x, y, z); }
  /** Pozície kostí sú v súradniciach modelu (bind póza). */
  bone(name, parent, x, y, z) { this.bones[name] = { parent, p: new THREE.Vector3(x, y, z), i: this.order.length }; this.order.push(name); return this; }
  /** bone = názov, funkcia (x,y,z) → [kosťA, kosťB, váhaB], alebo null, ak má geometria vlastné váhy. */
  add(g, bone, color, { metal = 0, rough = 0.8, glow = 0, vary = 0.12, colorFn, surf } = {}) {
    const H = ODTIEN; this.parts.push(kus(() => { minuty(g); g = g.index ? g : mergeGeometries([g]); if (!g.index) { g.setIndex([...Array(g.attributes.position.count).keys()]); }
    const lay = SURF[surf ?? (metal > 0.5 ? 'steel' : rough < 0.75 ? 'leather' : 'cloth')], own = bone === null;
    for (const k of Object.keys(g.attributes)) if (!(own ? ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'] : ['position', 'normal', 'uv']).includes(k)) g.deleteAttribute(k);
    const N = g.attributes.position.count, col = new Float32Array(N * 3), mr = new Float32Array(N * 4), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), base = new THREE.Color(color), c = new THREE.Color(), p = g.attributes.position; if (H !== null && metal < 0.3 && (lay === SURF.cloth || lay === SURF.quilt) && bone !== 'head') prefarbi(base, H);
    for (let i = 0; i < N; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); c.copy(base); if (colorFn) colorFn(c, x, y, z);
      const k = 1 - vary + vary * 2 * noise(x * 23 + 50, y * 23 + z * 19 + 50); col.set([c.r * k, c.g * k, c.b * k], i * 3); mr.set([metal, clamp(rough + (k - 1) * 0.8, 0.05, 1), glow, lay], i * 4);
      if (own) continue;
      if (typeof bone === 'string') { si[i * 4] = this.bones[bone].i; sw[i * 4] = 1; }
      else { const [a, b, w] = bone(x, y, z); si[i * 4] = this.bones[a].i; si[i * 4 + 1] = this.bones[b].i; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMR', new THREE.BufferAttribute(mr, 4)); if (!own) g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); if (!own) g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    return g; })); return this;
  }
  /** Veľa drobných dielov (chlpy, korálky) po dávkach, aby výroba po kúskoch neopakovala každý zvlášť, viď kusy.js. */
  davky(pole, fn, po = 45) { for (let i = 0; i < pole.length; i += po) this.parts.push(...kus(() => { const od = this.parts.length; pole.slice(i, i + po).forEach(fn); return this.parts.splice(od); })); return this; }
  both(fn) { fn(1, 'L'); fn(-1, 'R'); return this; }
  /** Samostatný diel výstroja, ktorý sa dá za behu zložiť, napríklad prilba. */
  part(name, fn) { const q = new RigBuilder([]); Object.assign(q, { id: this.id, bones: this.bones, order: this.order }); fn(q); this.extra.push({ geometry: q.build().geometry, material: instanceMaterial, part: name }); return this; }
  /** Vrchol bez normály by v tieňovaní dal neplatné číslo a z neho oslepivú žiaru; dostane smer zvislo nahor. */
  build() {
    const [geometry, soft] = kus(() => {
      for (const g of this.parts) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 1e-3)) n.setXYZ(i, 0, 1, 0); }
      for (const g of this.parts) if (!(g.attributes.skinIndex.array instanceof Uint16Array)) g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(g.attributes.skinIndex.array), 4));
      const m = mergeGeometries(this.parts), s = []; let at = 0; for (const g of this.parts) { const n = g.attributes.position.count; if (g.userData.shade !== undefined) s.push([at, at + n, g.userData.shade]); at += n; } return [m, s];
    });
    for (const f of occlude(geometry, soft)) kus(f); this.parts = []; /* diely sú už v spoločnom tvare; materiály výstroja si držia celú stavebnicu, bez tohto by ostali v pamäti navždy */ return { geometry, bones: this.bones, order: this.order, extra: this.extra };
  }
}

/** Zatienenie v záhyboch a pod dielmi zbroje: hustota geometrie nad povrchom → tmavšia farba vertexu. `soft` = časti [od, do, sila], kde by zatienenie prehnalo (vnútro ucha). */
function occlude(g, soft, C = 0.028) {
  const N = g.attributes.position.count, K = [], po = 2500; K.push(() => { g.userData.tiene = tiene(g, soft, C); }); for (let i = 0; i < N; i += po) K.push(() => { g.userData.tiene?.(i, Math.min(N, i + po)); if (i + po >= N) delete g.userData.tiene; }); return K;
}
function tiene(g, soft, C) {
  if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (b.max.y > 3) return null;
  // mriežka obsadených políčok ako jedno pole: Set by pri státisícoch bodov zdržal niekoľko snímok
  const F = (v) => (v / C + 400) | 0, x0 = F(b.min.x), y0 = F(b.min.y), z0 = F(b.min.z), nx = F(b.max.x) - x0 + 1, ny = F(b.max.y) - y0 + 1, nz = F(b.max.z) - z0 + 1, cells = new Uint8Array(nx * ny * nz), P = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, m = g.attributes.aMR.array, ix = g.index.array;
  const je = (x, y, z) => { const i = F(x) - x0, j = F(y) - y0, k = F(z) - z0; return i >= 0 && j >= 0 && k >= 0 && i < nx && j < ny && k < nz ? cells[i + nx * (j + ny * k)] : 0; }, U = [0.33, 0, 1, 0, 0.5, 0.5, 0], V = [0.33, 0, 0, 1, 0.5, 0, 0.5];
  for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 3, d = ix[i + 1] * 3, e = ix[i + 2] * 3; for (let q = 0; q < 7; q++) { const u = U[q], v = V[q], w = 1 - u - v, X = F(P[a] * w + P[d] * u + P[e] * v) - x0, Y = F(P[a + 1] * w + P[d + 1] * u + P[e + 1] * v) - y0, Z = F(P[a + 2] * w + P[d + 2] * u + P[e + 2] * v) - z0; if (X >= 0 && Y >= 0 && Z >= 0 && X < nx && Y < ny && Z < nz) cells[X + nx * (Y + ny * Z)] = 1; } }
  const D = [0, 0, 0, 0.7, 0.3, 0, -0.7, 0.3, 0, 0, 0.3, 0.7, 0, 0.3, -0.7, 0, 0.8, 0], T = 12;
  return (od, po) => { for (let i = od; i < po; i++) { if (m[i * 4 + 2] > 0.3) continue; const a = i * 3; let o = 0; for (let d = 0; d < 18; d += 3) { const x = n[a] * 1.1 + D[d] * 0.8, y = n[a + 1] * 1.1 + D[d + 1] * 0.8, z = n[a + 2] * 1.1 + D[d + 2] * 0.8; if (je(P[a] + x * 0.05, P[a + 1] + y * 0.05, P[a + 2] + z * 0.05)) o += 1.2; if (je(P[a] + x * 0.09, P[a + 1] + y * 0.09, P[a + 2] + z * 0.09)) o += 0.8; } let q = 0.72; for (const s of soft) if (i >= s[0] && i < s[1]) q *= s[2]; const k = 1 - (o / T) * q; c[a] *= k; c[a + 1] *= k; c[a + 2] *= k; } };
}

/** Všetky postavy, ktoré sú práve v nejakej scéne, aj tie, čo patria k príhodám a nie k boju ani dedinčanom. */
export const RIGS = new Set();
const up = THREE.Object3D.prototype.updateMatrixWorld;
/** Živá inštancia modelu so skeletom. */
export class Rig {
  constructor(proto, kind) {
    this.kind = kind; this.proto = proto; proto.zive = (proto.zive ?? 0) + 1; this.b = {}; const list = [];
    for (const n of proto.order) { const d = proto.bones[n], o = new THREE.Bone(); o.name = n; o.position.copy(d.p); if (d.parent) { o.position.sub(proto.bones[d.parent].p); this.b[d.parent].add(o); } o.userData.rest = o.position.clone(); this.b[n] = o; list.push(o); }
    this.material = instanceMaterial(); this.mesh = new THREE.SkinnedMesh(proto.geometry, this.material); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.mesh.add(list[0]); list[0].visible = false; /* kosti sa nekreslia, netreba ich každú snímku prechádzať */ this.mesh.bind(new THREE.Skeleton(list)); let moved = true; const bones = this.mesh.skeleton, pack = bones.update; bones.update = function () { if (!moved) return; moved = false; pack.call(this); }; /* kartu netreba kŕmiť rovnakými kosťami */ this.group = new THREE.Group(); this.group.add(this.mesh); this.face = [];
    for (const e of proto.extra ?? []) { const mat = e.material(); Object.assign(mat.userData.u, { uFlash: this.material.userData.u.uFlash, uGlow: this.material.userData.u.uGlow, uFade: this.material.userData.u.uFade, uRana: this.material.userData.u.uRana }); const m = new THREE.SkinnedMesh(e.geometry, mat); m.castShadow = !e.geometry.userData.noShadow; m.receiveShadow = true; m.frustumCulled = false; m.bind(this.mesh.skeleton, this.mesh.bindMatrix); this.group.add(m); if (e.part) (this.parts ??= {})[e.part] = [...(this.parts?.[e.part] ?? []), m]; if (m.morphTargetInfluences) this.face.push(m); }
    this.materials = this.group.children.map((m) => m.material); this.expr = { blink: 0, open: 0, smile: 0, angry: 0, brow: 0 }; this.blinkT = 1 + Math.random() * 3;
    this.phase = Math.random() * 6; this.time = Math.random() * 10; this.pose = {}; for (const n of proto.order) this.pose[n] = [0, 0, 0]; this.lift = 0; this.liftNow = 0; this.lean = 0;
    // Kosti sa hýbu, preto má obal rezervu. Všetky časti majú spoločný, hlava ležiaceho je ďaleko od svojho miesta v pokoji.
    if (!proto.geometry.boundingSphere) proto.geometry.computeBoundingSphere(); const S = proto.geometry.boundingSphere, ball = new THREE.Sphere(S.center.clone(), S.radius * 1.5 + 1); for (const m of this.group.children) { m.boundingSphere = ball; m.frustumCulled = true; }
    this.off = false; this.own = false; this.big = Math.max(1, S.radius / 1.5); const rig = this, g = this.group; let stale = true; const last = new THREE.Matrix4(); g.addEventListener('added', () => RIGS.add(rig)); g.addEventListener('removed', () => RIGS.delete(rig));
    /* skrytej postave stačí poloha, desiatky kostí sa dopočítajú, až keď ju bude vidno */ g.updateMatrixWorld = function (force) { if (rig.off || !this.visible) { this.updateWorldMatrix(false, false); stale = true; return; } /* medzi pózami stojí: kosti sa prepočítajú, iba ak sa pohla celá postava */ if (rig.rests && !stale) { this.updateMatrix(); if (last.equals(this.matrix) && !force) return; } last.copy(this.matrix); up.call(this, force || stale); moved = true; last.copy(this.matrix); stale = false; };
  }
  /** Prilba na hlave zakryje tvár aj vlasy, dole ich odkryje. Vráti true, keď sa niečo zmenilo. */
  mask(on) { if (!this.parts?.helm || this.masked === on) return false; this.masked = on; for (const m of this.parts.helm) m.visible = on; for (const m of this.parts.head ?? []) m.visible = !on; return true; }
  ghost(on) { if (this.material.transparent === on) return; for (const m of this.materials) { m.transparent = on; m.needsUpdate = true; } }
  /** Vynechá postavu z kreslenia aj z animácie. `visible` ostáva príhodám, ktoré ním postavy samy skrývajú. */
  hide(on) { if (this.off === on) return; this.off = on; this.group.traverse((o) => { if (on) o.layers.disable(0); else o.layers.enable(0); }); }
  dispose() { RIGS.delete(this); const p = this.proto; if (p) { this.proto = null; if (!--p.zive) p.von?.(); } for (const m of this.materials) m.dispose(); this.mesh.skeleton.dispose(); }
  zero() { for (const n in this.pose) { const p = this.pose[n]; p[0] = p[1] = p[2] = 0; } this.lift = 0; }
  addPose(o, w = 1) { for (const n in o) { const p = this.pose[n]; if (!p) continue; const q = o[n]; p[0] += (q[0] ?? 0) * w; p[1] += (q[1] ?? 0) * w; p[2] += (q[2] ?? 0) * w; } }
  fadePose(names, w) { for (const n of names) { const p = this.pose[n]; if (p) { p[0] *= w; p[1] *= w; p[2] *= w; } } }
  commit(dt, k = 18) { const a = 1 - Math.exp(-k * dt); for (const n in this.pose) { const p = this.pose[n], r = this.b[n].rotation; r.x += (p[0] - r.x) * a; r.y += (p[1] - r.y) * a; r.z += (p[2] - r.z) * a; } this.liftNow += (this.lift - this.liftNow) * a; const root = this.b[Object.keys(this.b)[0]]; root.position.y = root.userData.rest.y + this.liftNow; }
}
export { angDiff, fbm };
