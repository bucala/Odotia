import * as THREE from 'three';
import { clamp, fbm, lerp, noise, rng, smooth } from '../core/math.js';
import { odKraja } from './svet.js';
import { vyskaSveta } from './krajina.js';

/** Skalný veniec: súvislá stena hôr na západe, severozápade a celom severe sveta. Päta ide po čiare, popri mraze a púšti presne po okraji kraja, kde sa dá stáť. */
const LUK = (cx, cz, R, a, b, n) => Array.from({ length: n }, (_, i) => { const u = lerp(a, b, i / (n - 1)) * Math.PI / 180; return [cx + Math.cos(u) * R, cz + Math.sin(u) * R]; });
export const PATA = [[-392, 250], [-352, 206], [-322, 160], [-300, 112], [-283, 62], ...LUK(-214, -26, 83.5, 128, 212, 11), [-299, -118], ...LUK(-220, -215, 81.5, 143, 312, 19), [-136, -290], [-98, -302], [-60, -302], [12, -306], [84, -302], [112, -306], [160, -318], ...LUK(290, -280, 80.5, 202, 363, 19), [384, -232], [398, -194], [422, -168], [486, -150], [540, -120]];
/** Dĺžka po päte pri každom bode, aby sa dalo hľadať podľa metrov. */
const DLZKY = PATA.reduce((L, p, i) => { L.push(i ? L[i - 1] + Math.hypot(p[0] - PATA[i - 1][0], p[1] - PATA[i - 1][1]) : 0); return L; }, []); export const DLZKA = DLZKY.at(-1);
/** Bod päty a smer von zo sveta. */
export function pata(s, o = {}) { let i = 1; while (i < PATA.length - 1 && DLZKY[i] < s) i++; const a = PATA[i - 1], b = PATA[i], t = (s - DLZKY[i - 1]) / (DLZKY[i] - DLZKY[i - 1]), x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); o.x = x; o.z = z; o.i = i; return o; }
/** Smer von sa mieša medzi úsekmi, v zákrute by sa inak pás prekrížil. */
const SMERY = PATA.map((_, i) => { let x = 0, z = 0; for (const j of [i, i + 1]) if (j > 0 && j < PATA.length) { const a = PATA[j - 1], b = PATA[j], d = Math.hypot(b[0] - a[0], b[1] - a[1]); x += (b[1] - a[1]) / d; z -= (b[0] - a[0]) / d; } const d = Math.hypot(x, z); return [x / d, z / d]; });
function von(s, o) { pata(s, o); const i = o.i, t = clamp((s - DLZKY[i - 1]) / (DLZKY[i] - DLZKY[i - 1]), 0, 1), x = lerp(SMERY[i - 1][0], SMERY[i][0], t), z = lerp(SMERY[i - 1][1], SMERY[i][1], t), d = Math.hypot(x, z); o.nx = x / d; o.nz = z / d; return o; }
/** Najbližšia vzdialenosť bodu od päty. */
export function odVenca(X, Z) { let d = 1e9; for (let i = 1; i < PATA.length; i++) { const a = PATA[i - 1], b = PATA[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(X - a[0] - dx * t, Z - a[1] - dz * t)); } return d; }
const hrebenVyska = (X, Z) => { const ps = smooth(170, 240, X), sz = smooth(170, 60, Math.hypot(X + 235, Z + 200)), juh = smooth(60, 230, Z); return lerp(lerp(78, 112, sz), 46 + smooth(-190, -290, Z) * 26, ps) * (1 - juh * 0.35) * smooth(545, 470, X); };
const O = {}, SIRKA = 150;
/** Bod steny: `s` metre po päte, `t` 0 pri päte, 1 na zadnej strane. Skala stúpa po schodoch, preto sú v nej vodorovné vrstvy. */
function bod(s, t, q) {
  von(s, O); const w = t * SIRKA, X0 = O.x + O.nx * w, Z0 = O.z + O.nz * w, H = hrebenVyska(O.x, O.z), n = fbm(X0 * 0.021 + 70, Z0 * 0.021 + 70, 4), rebro = 1 - Math.abs(fbm(s * 0.017 + 9, 3.7 + w * 0.006, 3) * 2 - 1);
  let v = smooth(0, 0.2, t) * 0.5 + smooth(0.12, 0.5, t) * 0.5; v *= 0.62 + rebro * 0.3 + (n - 0.5) * 0.75; v *= 1 - smooth(0.62, 1, t) * 0.55; let h = v * H; const V = 6.2, u = h / V, f = u - Math.floor(u); h = lerp(h, (Math.floor(u) + smooth(0.45, 0.95, f)) * V, 0.72 * smooth(0, 0.04, t));
  const zlab = (noise(s * 0.23, h * 0.11 + 5) - 0.5) * 7 * smooth(0, 0.05, t), x = X0 + O.nx * zlab, z = Z0 + O.nz * zlab; q[0] = x; q[1] = h - 1.4 * smooth(0.02, 0, t); q[2] = z; q[3] = H; return q;
}
const SIVA = new THREE.Color('#77746f'), TMAVA = new THREE.Color('#4c4646'), PIESKOVEC = new THREE.Color('#a4542f'), SNEH = new THREE.Color('#dfe8f4'), C = new THREE.Color();
function farba(X, y, Z, ny, H) {
  const ps = smooth(170, 235, X), hr = smooth(110, 40, Math.hypot(X - 12, Z + 290) * 0.8), mr = smooth(170, 95, Math.hypot(X + 214, Z + 26)), pas = noise(y * 0.42 + 40 + fbm(X * 0.02 + 40, Z * 0.02 + 40, 2) * 3, 2.5); C.copy(SIVA).lerp(TMAVA, hr * (1 - ps)).lerp(PIESKOVEC, ps); C.multiplyScalar(0.62 + pas * 0.62);
  // sneh leží na policiach: pri mraze od päty, inde iba pod vrcholmi
  const s = smooth(0.55, 0.8, ny + (noise(X * 0.2, Z * 0.2) - 0.5) * 0.3) * (1 - ps) * Math.max(mr, smooth(H * 0.5, H * 0.8, y)); return C.lerp(SNEH, s);
}
/** Plochy trojuholníkov majú vlastnú normálu, aby skala mala hrany. */
function kus(s0, s1, ds, nt, mat) {
  const ns = Math.max(2, Math.round((s1 - s0) / ds)), P = new Float32Array((ns + 1) * (nt + 1) * 4), q = [0, 0, 0, 0]; for (let i = 0; i <= ns; i++) for (let j = 0; j <= nt; j++) { bod(lerp(s0, s1, i / ns), (j / nt) ** 1.55, q); const k = (i * (nt + 1) + j) * 4; let y = q[1]; if (j < nt * 0.3) y += vyskaSveta(q[0], q[2]) * (1 - (j / nt) / 0.3); P[k] = q[0]; P[k + 1] = y; P[k + 2] = q[2]; P[k + 3] = q[3]; }
  const n = ns * nt * 6, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), nor = new Float32Array(n * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(); let v = 0;
  const troj = (a, b, c) => { const L = [a, b, c]; A.set(P[b * 4] - P[a * 4], P[b * 4 + 1] - P[a * 4 + 1], P[b * 4 + 2] - P[a * 4 + 2]); B.set(P[c * 4] - P[a * 4], P[c * 4 + 1] - P[a * 4 + 1], P[c * 4 + 2] - P[a * 4 + 2]); N.crossVectors(A, B).normalize(); const mx = (P[a * 4] + P[b * 4] + P[c * 4]) / 3, my = (P[a * 4 + 1] + P[b * 4 + 1] + P[c * 4 + 1]) / 3, mz = (P[a * 4 + 2] + P[b * 4 + 2] + P[c * 4 + 2]) / 3; farba(mx, my, mz, N.y, P[a * 4 + 3]); for (const p of L) { pos.set([P[p * 4], P[p * 4 + 1], P[p * 4 + 2]], v * 3); nor.set([N.x, N.y, N.z], v * 3); col.set([C.r, C.g, C.b], v * 3); v++; } };
  for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, b = a + nt + 1; if ((i + j) % 2) { troj(a, a + 1, b); troj(b, a + 1, b + 1); } else { troj(a, b + 1, b); troj(a, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return new THREE.Mesh(g, mat);
}
const ZRNO = 'float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}';
/** Zblízka pridá zrno, praskliny a drobné vrstvy, z diaľky ostane silueta v opare. */
export function skalnyMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, envMapIntensity: 0.6, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'odotia-veniec'; m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWq; varying vec3 vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWq=position; vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform mat4 modelMatrix; varying vec3 vWq; varying vec3 vWn; ${ZRNO} float sk(vec3 p){ vec2 a=abs(vWn.x)>abs(vWn.z)?p.zy:p.xy; if(abs(vWn.y)>.8) a=p.xz; return nn(a*vec2(.55,1.5))*.5+nn(a*vec2(1.7,3.4)+5.)*.3+nn(a*vec2(5.,7.)+9.)*.2; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n vec2 v0=abs(vWn.x)>abs(vWn.z)?vWq.zy:vWq.xy; float r0=nn(v0*vec2(.11,.3))*.55+nn(v0*vec2(.34,.8)+7.)*.45; diffuseColor.rgb*=.62+r0*.76; diffuseColor.rgb*=1.-.3*smoothstep(.07,.0,abs(nn(v0*vec2(.19,.07)+31.)-.5)); float bl=1.-smoothstep(45.,150.,vFogDepth); if(bl>0.){ float g=sk(vWq); diffuseColor.rgb*=mix(1.,.55+g*.9,bl); vec2 a=abs(vWn.x)>abs(vWn.z)?vWq.zy:vWq.xy; diffuseColor.rgb*=1.-.45*bl*smoothstep(.06,.0,abs(nn(a*vec2(.7,.22)+20.)-.5)); }')
      .replace('#include <normal_fragment_maps>', '{ vec2 v0=abs(vWn.x)>abs(vWn.z)?vWq.zy:vWq.xy; float e0=.8,a0=nn(v0*vec2(.16,.42)); vec2 g0=vec2(nn((v0+vec2(e0,0.))*vec2(.16,.42))-a0,nn((v0+vec2(0.,e0))*vec2(.16,.42))-a0)/e0; vec3 w0=normalize(normalize(vWn)-(abs(vWn.x)>abs(vWn.z)?vec3(0.,g0.y,g0.x):vec3(g0.x,g0.y,0.))*1.5); normal=normalize((viewMatrix*modelMatrix*vec4(w0,0.)).xyz)*faceDirection; float bl=1.-smoothstep(20.,70.,vFogDepth); if(bl>0.){ float e=.09,a=sk(vWq); vec3 g=vec3(sk(vWq+vec3(e,0.,0.))-a,sk(vWq+vec3(0.,e,0.))-a,sk(vWq+vec3(0.,0.,e))-a)/e; vec3 w=normalize(w0-g*.32*bl); normal=normalize((viewMatrix*modelMatrix*vec4(w,0.)).xyz)*faceDirection; } }')
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\n float fogFactor=clamp(1.-exp(-vFogDepth*fogDensity*.17),0.,.74); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,fogFactor);\n#endif');
  }; return m;
}
const KUS = 84;
/** Celý veniec: každý úsek má hrubú sieť do diaľky a podrobnú, ktorá sa zapne do 60 metrov. Pri päte leží suť. */
export function veniec() {
  const G = new THREE.Group(), mat = skalnyMaterial(), n = Math.round(DLZKA / KUS), L = DLZKA / n, kusy = [], r = rng(77), T = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < n; i++) { const daleko = kus(i * L - (i ? 1.5 : 0), (i + 1) * L + 1.5, 4, 20, mat), s = pata((i + 0.5) * L), g = new THREE.Group(); daleko.receiveShadow = false; g.add(daleko); G.add(g); kusy.push({ g, daleko, blizko: null, a: i * L - 0.8, b: (i + 1) * L + 0.8, x: s.x, z: s.z }); }
  // balvany a suť pri päte
  const balvan = new THREE.IcosahedronGeometry(1, 1), p = balvan.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + noise(x * 2.3 + 7, z * 2.3 + y * 3 + 7) * 0.6; p.setXYZ(i, x * k, y * k * 0.8, z * k); } balvan.computeVertexNormals(); balvan.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  for (let i = 0; i < 1500; i++) { const s = r() * DLZKA, o = von(s, {}), v = r() ** 3, d = -1.6 + v * -3.2 + r() * 3, x = o.x + o.nx * d, z = o.z + o.nz * d, q = 0.25 + r() ** 3 * 2.6; if (odVenca(x, z) > 7 || Math.min(odKraja('mraz', x, z), odKraja('pust', x, z), odKraja('gladiotia', x, z), odKraja('bezmena', x, z)) < 0.6 + q * 0.5) continue; T.push([x, z, q]); }
  const B = new THREE.InstancedMesh(balvan, mat, T.length); T.forEach(([x, z, q], i) => { M.compose(new THREE.Vector3(x, vyskaSveta(x, z) + q * 0.1, z), Q.setFromEuler(E.set(r() * 3, r() * 6, r() * 3)), new THREE.Vector3(q * (0.8 + r() * 0.5), q, q)); B.setMatrixAt(i, M); farba(x, 3 + r() * 20, z, r() < 0.3 ? 0.9 : 0.2, 90); B.setColorAt(i, C); }); B.receiveShadow = true; B.computeBoundingSphere(); G.add(B);
  return { group: G, kusy,
    /** Zapne podrobný úsek tam, kde je hrdina blízko; stavia najviac jeden za snímku. */
    blizko(X, Z, kvalita) { let staval = false; for (const k of kusy) { const d = Math.hypot(k.x - X, k.z - Z) - KUS / 2, ma = kvalita && d < 60; if (ma && !k.blizko && !staval && (k.praca ??= postupne(k.a, k.b, mat))) { staval = true; const q = k.praca.next(); if (q.done) { k.blizko = q.value; k.praca = null; k.g.add(q.value); } } if (k.blizko) { k.blizko.visible = !!ma; k.daleko.visible = !ma; } } },
  };
}
/** Podrobný úsek po štvrtinách, aby stavba nezdržala snímku. */
function* postupne(a, b, mat) { const g = new THREE.Group(), n = 8; for (let i = 0; i < n; i++) { const m = kus(lerp(a, b, i / n), lerp(a, b, (i + 1) / n) + 0.02, 2.1, 30, mat); m.receiveShadow = true; g.add(m); yield; } return g; }
