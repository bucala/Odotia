import * as THREE from 'three';
import { Kit, liquid, wind } from './kit.js';
import { CollisionMap } from './CollisionMap.js';
import { cast } from './komnata.js';
import { ohniska, lavopad, stlp, trhliny, tvar } from './peklo.js';
import { TAU, rng } from '../core/math.js';

const NIKTO = { add() {} };
/** Súhvezdia na kameňoch: body v štvorci −1 až 1 a čiary medzi nimi. */
export const ZNAKY = {
  vlk: [[[-0.8, 0.1], [-0.55, 0.62], [-0.3, 0.25], [0.35, 0.2], [0.85, 0.5], [0.4, -0.65], [-0.3, -0.65]], [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [2, 6], [0, 2]]],
  cln: [[[-0.85, 0], [-0.45, -0.5], [0.45, -0.5], [0.85, 0], [0, -0.1], [0, 0.85], [0.5, 0.15]], [[0, 1], [1, 2], [2, 3], [0, 4], [4, 3], [4, 5], [5, 6]]],
  koruna: [[[-0.8, -0.45], [-0.85, 0.5], [-0.4, 0], [0, 0.75], [0.4, 0], [0.85, 0.5], [0.8, -0.45]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]]],
  had: [[[-0.75, 0.7], [-0.15, 0.75], [0.2, 0.35], [-0.35, 0], [-0.1, -0.4], [0.45, -0.35], [0.8, -0.75]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]],
  jelen: [[[0, -0.8], [0, 0], [-0.4, 0.35], [-0.8, 0.8], [-0.2, 0.85], [0.4, 0.35], [0.8, 0.8], [0.2, 0.85]], [[0, 1], [1, 2], [2, 3], [2, 4], [1, 5], [5, 6], [5, 7]]],
};
const znak = (k, id, mat, s, x, y, z, col, w = 0.035) => { const [P, L] = ZNAKY[id]; for (const [a, b] of L) { const [ax, ay] = P[a], [bx, by] = P[b], d = Math.hypot(bx - ax, by - ay); k.add(mat, new THREE.BoxGeometry(d * s, w * 0.5, 0.02), x + (ax + bx) / 2 * s, y + (ay + by) / 2 * s, z, 0, 0, Math.atan2(by - ay, bx - ax), col, { vary: 0 }); } for (const [a, b] of P) k.add(mat, new THREE.OctahedronGeometry(w * 1.5).scale(1, 1.3, 0.5), x + a * s, y + b * s, z + 0.005, 0, 0, 0, col, { vary: 0 }); };
/** Kameň z hviezdneho kruhu. `svit(true)` rozsvieti súhvezdie. */
function kamen(scene, d) {
  const g = new THREE.Group(), k = new Kit(NIKTO, 11 + d.id.length * 7), l = new Kit(NIKTO, 3), r = rng(d.id.charCodeAt(0) * 9 + d.id.length), q = new THREE.BoxGeometry(1.35, 2.9, 0.62, 5, 9, 3), p = q.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), y = Y / 2.9 + 0.5, f = Z > 0.3 && y > 0.3 && y < 0.95 && Math.abs(X) < 0.6 ? 0 : 1, w = 1 - y * 0.24 - (y > 0.9 ? 0.14 : 0), n = (e) => (Math.abs(Math.sin(X * 12.9 + Y * 78.2 + Z * 37.7 + e * 9.1 + d.id.length) * 43758.5) % 1 - 0.5) * 0.11 * f; p.setXYZ(i, X * w + n(1), Y + n(2), Z * (1 - y * 0.1) + n(3)); } q.computeVertexNormals();
  k.add('rock', q, 0, 1.35, 0, 0, 0, 0, '#b4bccc', { ao: 0.3 }); k.box('snow', 0, 2.74, 0, 0.95, 0.12, 0.6, '#f4f8ff', 0.05); for (let i = 0; i < 5; i++) k.rock((r() - 0.5) * 2, -0.05, (r() - 0.5) * 1.3, 0.16 + r() * 0.16, { solid: false, color: '#c8d0e0' });
  znak(k, d.id, 'metal', 0.42, 0, 1.72, 0.312, '#1c2236', 0.055); znak(l, d.id, 'glow', 0.42, 0, 1.72, 0.325, '#a8c4ff', 0.05); k.finish(g); const lit = l.finish(g); lit.visible = false; scene.add(g); return { group: g, svit: (on) => { lit.visible = on; } };
}
/** Otočná socha na kruhovom podstavci. Šípka na podstavci ukazuje, kam hľadí. */
function socha(scene, d, model) {
  const g = new THREE.Group(), top = new THREE.Group(), k = new Kit(NIKTO, 21), t = new Kit(NIKTO, 22), C = '#93a08c'; k.cyl('rock', 0, -0.3, 0, 1.05, 0.98, 0.62, '#7d8a78', 28); k.add('metal', new THREE.TorusGeometry(0.93, 0.035, 6, 40), 0, 0.33, 0, Math.PI / 2, 0, 0, '#7a8a5a'); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; k.box('stone', Math.sin(a) * 1.02, 0.1, Math.cos(a) * 1.02, 0.12, 0.2, 0.12, '#a8b098', a); } k.finish(g);
  t.cyl('rock', 0, 0.32, 0, 0.82, 0.78, 0.22, C, 28); t.add('metal', new THREE.ConeGeometry(0.13, 0.3, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1), 0, 0.55, 0.62, 0, 0, 0, '#d8c070'); for (const q of cast(model, null)) { t.add('plaster', q.scale(1.15, 1.15, 1.15), 0, 0.54, 0, 0, 0, 0, '#9fb096', { vary: 0.02, ao: 0.35 }); }
  const r = rng(d.id.length * 31); for (let i = 0; i < 9; i++) t.add('flag', new THREE.SphereGeometry(0.1 + r() * 0.1, 8, 6).scale(1.3, 0.35, 1.1), (r() - 0.5) * 1.2, 0.55, (r() - 0.5) * 1.2, 0, r() * 6, 0, '#55703a'); t.finish(top); g.add(top); scene.add(g); return { group: g, top };
}
function tabula(scene) {
  const k = new Kit(NIKTO, 31); k.box('rock', 0, -0.2, 0, 1.5, 0.45, 0.8, '#9a9688'); k.at(0, 0.2, 0, 0, () => k.add('plaster', new THREE.BoxGeometry(1.25, 1.1, 0.2, 3, 3, 1), 0, 0.5, 0, -0.32, 0, 0, '#a8a494', { ao: 0.25 }));
  for (let i = 0; i < 5; i++) k.add('metal', new THREE.BoxGeometry(0.85 - (i * 37 % 5) * 0.07, 0.035, 0.012), ((i * 13) % 3 - 1) * 0.03, 0.98 - i * 0.15, 0.115 + (i - 1.9) * 0.05, -0.32, 0, 0, '#4a463c', { vary: 0 }); return { group: k.finish(scene) };
}
const kladivo = (k, x, y, z, s, mat, c) => { k.add(mat, new THREE.BoxGeometry(0.07 * s, 0.34 * s, 0.05), x, y, z, 0, 0, 0, c, { vary: 0 }); k.add(mat, new THREE.BoxGeometry(0.26 * s, 0.13 * s, 0.06), x, y + 0.17 * s, z, 0, 0, 0, c, { vary: 0 }); };
function znacka(scene, d) { const k = new Kit(NIKTO, 41 + d.n), r = rng(d.n * 17); k.add('rock', new THREE.CylinderGeometry(0.42, 0.52, 1.7, 7, 3).scale(1, 1, 0.55), 0, 0.75, 0, 0, 0, (r() - 0.5) * 0.12, '#d0c8b8', { ao: 0.3 }); for (let i = 0; i < d.n; i++) { const w = Math.min(3, d.n), row = Math.floor(i / 3), inRow = Math.min(3, d.n - row * 3); kladivo(k, (i % 3 - (inRow - 1) / 2) * 0.2 * (w > 2 ? 0.95 : 1), 1.22 - row * 0.34, 0.285, 0.58, 'metal', '#1c1814'); } return { group: k.finish(scene) }; }
/** Nákova na pni, `zar(0..1)` ju rozžeraví. */
function nakova(k, s = 1) {
  k.cyl('wood', 0, 0, 0, 0.46 * s, 0.42 * s, 0.55 * s, '#5a4028', 14); k.add('metal', new THREE.TorusGeometry(0.45 * s, 0.03 * s, 6, 28), 0, 0.42 * s, 0, Math.PI / 2, 0, 0, '#4a4a50'); const M = '#5c6068';
  k.box('metal', 0, 0.55 * s, 0, 0.62 * s, 0.1 * s, 0.36 * s, M); k.box('metal', 0, 0.65 * s, 0, 0.34 * s, 0.18 * s, 0.2 * s, M); k.box('metal', 0, 0.82 * s, 0, 0.8 * s, 0.2 * s, 0.34 * s, '#7c828c'); k.add('metal', new THREE.ConeGeometry(0.15 * s, 0.55 * s, 12).rotateZ(Math.PI / 2).scale(1, 0.8, 1), -0.66 * s, 0.93 * s, 0, 0, 0, 0, '#7c828c');
}
function kovadlina(scene) { const g = new THREE.Group(), k = new Kit(NIKTO, 51), l = new Kit(NIKTO, 52); nakova(k, 1.15); k.at(0.2, 1.17, 0.02, 0.5, () => { k.add('wood', new THREE.CylinderGeometry(0.025, 0.03, 0.7, 8).rotateZ(Math.PI / 2), 0.3, 0.06, 0, 0, 0, 0, '#7a5434'); k.box('metal', -0.08, 0, 0, 0.13, 0.13, 0.26, '#8a8f98'); }); for (let i = 0; i < 6; i++) k.rock(Math.sin(i * 1.05) * 1.1, -0.05, Math.cos(i * 1.05) * 1.1, 0.16 + (i % 3) * 0.05, { solid: false, color: '#6a645c' }); l.box('glow', 0, 1.172, 0, 0.8, 0.012, 0.3, '#ff7a20', 0, { vary: 0 }); k.finish(g); const lit = l.finish(g); lit.visible = false; scene.add(g); return { group: g, svit: (on) => { lit.visible = on; } }; }
/** Predmety hádaniek vonku na mape. */
export function vec(scene, d, cfg) { return d.kind === 'kamen' ? kamen(scene, d) : d.kind === 'socha' ? socha(scene, d, cfg.kaplnka.modely[d.id]) : d.kind === 'tabula' ? tabula(scene) : d.kind === 'znacka' ? znacka(scene, d) : kovadlina(scene); }
/** Koľko miesta predmet zaberie na zemi. */
export const SIRKA = { kamen: 0.75, socha: 1.0, tabula: 0.65, znacka: 0.45, nakova: 0.6 };

// ---- tajné miesta ---------------------------------------------------------
const naruby = (g) => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); g.index.array.reverse(); return g; };
const luc = (z, col, r = 1.7, h = 9) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, r, h, 32, 1, true).translate(0, h / 2, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) } }, vertexShader: 'varying vec3 vN,vV; varying float vY; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vY=uv.y; vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; varying vec3 vN,vV; varying float vY; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),2.2); gl_FragColor=vec4(c*f*(.1+.22*vY)*smoothstep(1.,.55,vY),1.); }' })); m.position.set(0, 0.1, z); return m; };
/** Podstavec s darom. */
const podstavec = (k, z, stone, gold, glow) => { for (const [r, y] of [[2.6, 0.05], [1.9, 0.18]]) k.add('stone', new THREE.CylinderGeometry(r, r, 0.14, 40), 0, y, z, 0, 0, 0, stone); k.add('glow', new THREE.RingGeometry(2.3, 2.37, 48), 0, 0.13, z, -Math.PI / 2, 0, 0, glow, { vary: 0 }); k.cyl('stone', 0, 0.25, z, 0.5, 0.38, 0.75, stone, 8); k.cyl('metal', 0, 0.98, z, 0.42, 0.5, 0.1, gold, 8); k.solid(0, z, 0.6, 1.1); k.light(0, 2.6, z + 0.6, glow, 2, false); };

/** Hviezdna komora: kruhová sála pod oblohou, ktorá je celá vytesaná v skale. */
export function hviezdy(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 301), r = rng(77), R = 14.2, meshes = [], S = '#6f7899', G = '#d8b868';
  k.add('cobble', new THREE.CircleGeometry(R + 1, 64), 0, 0, 0, -Math.PI / 2, 0, 0, '#565e80'); for (const [a, b, c] of [[11.6, 11.75, G], [8.4, 8.5, '#8fb0ff'], [4.6, 4.75, G]]) k.add(c === G ? 'metal' : 'glow', new THREE.RingGeometry(a, b, 72), 0, 0.012, 0, -Math.PI / 2, 0, 0, c, { vary: 0 });
  k.add('stone', naruby(new THREE.CylinderGeometry(R, R, 5, 48, 3, true)), 0, 2.5, 0, 0, 0, 0, S, { ao: 0.45 }); k.add('metal', new THREE.TorusGeometry(R - 0.1, 0.14, 8, 72), 0, 5, 0, Math.PI / 2, 0, 0, G);
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU; k.at(Math.sin(a) * 12.9, 0, Math.cos(a) * 12.9, a + Math.PI, () => { k.box('stone', 0, 0, 0, 1.2, 0.5, 1.2, '#7e88aa'); k.cyl('stone', 0, 0.5, 0, 0.42, 0.36, 4.1, '#8a94b8', 12, { ao: 0.3 }); k.box('metal', 0, 4.5, 0, 1.1, 0.14, 1.1, G); k.box('stone', 0, 4.6, 0, 1.2, 0.5, 1.2, '#7e88aa'); if (i % 2) k.light(0, 2.6, 1.1, '#9ab8ff', 0.9, false); }); }
  Object.keys(ZNAKY).forEach((id, i) => { const a = (i + 1) / 6 * TAU * 0.94 + 0.2 + Math.PI / 2 - 0.35; k.at(Math.sin(a) * 9.9, 0.02, Math.cos(a) * 9.9, a, () => { const [P, L] = ZNAKY[id]; for (const [p, q] of L) { const [ax, ay] = P[p], [bx, by] = P[q], d = Math.hypot(bx - ax, by - ay); k.add('glow', new THREE.BoxGeometry(d * 1.1, 0.01, 0.03), (ax + bx) * 0.55, 0, -(ay + by) * 0.55, 0, Math.atan2(by - ay, bx - ax), 0, '#5a7ad0', { vary: 0 }); } for (const [x, y] of P) k.add('glow', new THREE.CircleGeometry(0.075, 10), x * 1.1, 0.012, -y * 1.1, -Math.PI / 2, 0, 0, '#dfe8ff', { vary: 0 }); }); });
  // obloha: hviezdy a mliečna dráha sa pomaly otáčajú
  const sky = new THREE.Mesh(new THREE.SphereGeometry(R + 0.4, 48, 20, 0, TAU, 0, Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: wind }, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float t; varying vec3 p; float h(vec3 q){ return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453); } float n(vec3 q){ vec3 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){ float a=t*.012; vec3 q=vec3(p.x*cos(a)-p.z*sin(a),p.y,p.x*sin(a)+p.z*cos(a)); vec3 c=mix(vec3(.035,.045,.13),vec3(.008,.01,.045),p.y); float m=exp(-pow(dot(q,normalize(vec3(.6,.35,.7)))*3.2,2.)); float v=n(q*5.)*.6+n(q*11.)*.4; c+=m*v*vec3(.16,.17,.42)+m*pow(v,3.)*vec3(.5,.34,.5);
    for(int i=0;i<2;i++){ float s=i==0?26.:48.; vec3 g=q*s,id=floor(g),f=fract(g)-.5; float r=h(id); vec3 o=vec3(h(id+3.),h(id+7.),h(id+11.))-.5; float d=length(f-o*.6); float b=step(i==0?.9:.84,r)*smoothstep(i==0?.17:.13,0.,d); c+=b*(.75+.25*sin(t*2.+r*90.))*mix(vec3(.7,.8,1.4),vec3(1.4,1.1,.8),h(id+5.))*(i==0?1.7:.9); } gl_FragColor=vec4(c,1.); }` })); sky.position.y = 4.9; meshes.push(sky);
  // hvezdársky stroj nad stredom
  for (const [i, [q, w, col]] of [[2.3, 0.05, '#e8c878'], [1.8, 0.045, '#c8d4ff'], [1.3, 0.04, '#e8c878']].entries()) { const m = new THREE.Mesh(new THREE.TorusGeometry(q, w, 8, 72), new THREE.MeshStandardMaterial({ color: col, metalness: 1, roughness: 0.25, emissive: col, emissiveIntensity: 0.12 })); m.position.set(0, 6.2, 0); m.onBeforeRender = () => { m.rotation.set(wind.value * 0.21 * (i + 1) + i, wind.value * 0.13 * (i % 2 ? -1 : 1), i); }; meshes.push(m); }
  const slnko = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.25, 0.6) })); slnko.position.set(0, 6.2, 0); meshes.push(slnko); k.light(0, 5.4, 0, '#ffe0a0', 2.4, false);
  for (let i = 0; i < 6; i++) { const a = 1.2 + i * 0.75; k.at(Math.sin(a) * 11.3, 0, Math.cos(a) * 11.3, a + Math.PI, () => { k.box('wood', 0, 0, 0, 1.7, 0.8, 0.7, '#4a3a34'); for (let j = 0; j < 5; j++) k.box('flag', -0.6 + j * 0.28, 0.8, (r() - 0.5) * 0.2, 0.22, 0.08 + r() * 0.16, 0.3, ['#7a2a34', '#2c4a80', '#3a6a4a', '#8a6a30'][j % 4], r() * 0.6); k.solidBox(0, 0, 0.85, 0.35, 0.8); }); }
  podstavec(k, -8, '#8a94b8', G, '#a8c4ff'); meshes.push(luc(-8, '#a8c4ff')); return { map, kit: k, meshes, fireflies: '#c8d8ff' };
}

/** Utopená kaplnka: po členky vo vode, zelené svetlo a rady lavíc, ktoré si nechalo jazero. */
export function kaplnka(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 302), r = rng(78), W = 8.4, L = 15.6, H = 7.6, S = '#7c9a94', meshes = [];
  k.box('cobble', 0, -0.45, 0, W * 2 + 2, 0.4, L * 2 + 2, '#5c7670'); for (const s of [1, -1]) { k.box('stone', s * (W + 0.5), -0.5, 0, 1, H, L * 2 + 2, S, 0, { ao: 0.4 }); k.box('stone', 0, -0.5, s * (L + 0.5), W * 2 + 2, H + 4, 1, S, 0, { ao: 0.35 }); }
  { const g = naruby(new THREE.CylinderGeometry(W + 0.4, W + 0.4, L * 2 + 2, 26, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.5, 1)); g.computeBoundingBox(); if (g.boundingBox.max.y < 0.5) g.rotateZ(Math.PI); k.add('stone', g, 0, H - 0.9, 0, 0, 0, 0, '#5a746e'); }
  for (const z of [9, 3, -3, -9]) for (const s of [1, -1]) { k.at(s * 5.7, 0, z, 0, () => { k.box('stone', 0, -0.1, 0, 1.2, 0.6, 1.2, '#8aa8a0'); k.cyl('stone', 0, 0.5, 0, 0.42, 0.38, 4.6, '#8aa8a0', 12, { ao: 0.45 }); k.box('stone', 0, 5.1, 0, 1.15, 0.4, 1.15, '#9ab4ac'); for (let i = 0; i < 6; i++) { const a = r() * TAU, h = 0.6 + r() * 1.6; k.add('flag', new THREE.ConeGeometry(0.07, h, 4).scale(1, 1, 0.3), Math.sin(a) * 0.44, 1 + r() * 3.6, Math.cos(a) * 0.44, Math.PI, a, 0, i % 2 ? '#2f6a50' : '#4a8a5a'); } k.solid(0, 0, 0.72, 5); });
    k.add('stone', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(s * 5.7 * (1 - i / 8), 5.4 + Math.sin(i / 16 * Math.PI) * 4.4, z))), 12, 0.2, 7), 0, 0, 0, 0, 0, 0, '#8aa8a0'); }
  // vysoké okná, za ktorými je voda
  const okno = new THREE.ShaderMaterial({ uniforms: { t: wind }, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t; varying vec3 w; void main(){ vec2 p=w.xy; float c=0.; for(int i=0;i<3;i++){ float f=float(i); p+=vec2(sin(p.y*2.1+t*.7+f),cos(p.x*2.4-t*.5+f*2.))*.35; c+=abs(sin(p.x*2.2+f)*cos(p.y*1.9-f)); } c=pow(c/3.,2.2); float g=min(abs(fract(w.x*1.25+.5)-.5),abs(fract(w.y*.8)-.5)); vec3 k=mix(vec3(.02,.16,.17),vec3(.35,1.05,.85),c)*(.5+.13*w.y); k*=smoothstep(.02,.05,g); gl_FragColor=vec4(k,1.); }' });
  const luk = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * 0.68); s.quadraticCurveTo(w / 2, h * 0.88, 0, h); s.quadraticCurveTo(-w / 2, h * 0.88, -w / 2, h * 0.68); return s; };
  const ram = (x, y, z, ry, w, h) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(luk(w, h), 12), okno); m.position.set(x, y, z); m.rotation.y = ry; meshes.push(m); k.at(x, y, z, ry, () => k.add('stone', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(luk(w + 0.15, h + 0.1).getSpacedPoints(30).map((q) => new THREE.Vector3(q.x, q.y, 0))), 44, 0.13, 7), 0, 0, 0, 0, 0, 0, '#a4bcb4')); };
  for (const z of [6, 0, -6]) for (const s of [1, -1]) { ram(s * (W - 0.03), 1.7, z, -s * Math.PI / 2, 1.6, 3.8); k.light(s * (W - 1), 3.2, z, '#5fe8cc', 0.9, false); } ram(0, 2, -L + 0.03, 0, 3.2, 5.6); k.light(0, 4.5, -L + 1.6, '#7ff0d8', 1.8, false);
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) { if ((i * 2 + (s > 0)) % 5 === 1) continue; const t = (r() - 0.5) * 0.35, x = s * 3.1, z = 7.4 - i * 2.4; k.at(x, -0.06, z, t, () => { k.box('wood', 0, 0.38, 0, 2.7, 0.09, 0.42, '#4c5a48'); k.box('wood', 0, 0.45, 0.24, 2.7, 0.5, 0.07, '#43503f'); for (const q of [1, -1]) k.box('wood', q * 1.25, 0, 0, 0.1, 0.42, 0.42, '#3a463a'); k.solidBox(0, 0, 1.35, 0.3, 0.9); }); }
  for (let i = 0; i < 40; i++) { const s = r() < 0.5 ? 1 : -1, x = s * (6.4 + r() * 1.7), z = (r() - 0.5) * 28, h = 0.5 + r() * 1.4; k.add('flag', new THREE.ConeGeometry(0.08, h, 4).scale(1, 1, 0.35), x, h / 2 - 0.1, z, (r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4, ['#2f6a50', '#4a8a5a', '#7a5a7a'][i % 3]); if (i % 4 === 0) k.add('plaster', new THREE.SphereGeometry(0.13, 10, 6).scale(1, 0.5, 1.2), x - s * 0.5, 0.02, z + 0.4, 0, r() * 6, 0, '#e8d8c8'); if (i % 5 === 0) k.rock(x, -0.1, z, 0.35 + r() * 0.4, { solid: false, color: '#6a8a80' }); }
  for (const s of [1, -1]) for (const z of [-10.5, -7.6]) k.at(s * 3.1, 0, z, 0, () => { k.cyl('metal', 0, 0, 0, 0.2, 0.08, 1.15, '#9a8450', 10); k.cyl('plaster', 0, 1.15, 0, 0.06, 0.05, 0.3, '#e0f0e0', 8); k.add('glow', new THREE.SphereGeometry(0.06, 8, 6).scale(1, 1.8, 1), 0, 1.55, 0, 0, 0, 0, '#9affe0', { vary: 0 }); });
  const voda = liquid(new THREE.PlaneGeometry(W * 2, L * 2).rotateX(-Math.PI / 2), 'water'); voda.position.y = 0.1; voda.material.color.set('#0f3c3c'); voda.material.emissive.set('#06302c'); voda.material.emissiveIntensity = 0.3; voda.material.roughness = 0.12; voda.receiveShadow = true; meshes.push(voda);
  podstavec(k, -10.5, '#9ab4ac', '#d8c070', '#7ff0d8'); meshes.push(luc(-10.5, '#7ff0d8', 1.7, 7)); return { map, kit: k, meshes, fireflies: '#9affe0' };
}

/** Vyhňa prvého kráľa: obria tvár v stene, z úst jej tečie žeravý kov do žľabov. */
export function vyhna(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 303), r = rng(79), W = 11.2, L = 14.6, H = 9, S = '#7a6a62', fire = [], meshes = [];
  k.box('basalt', 0, -0.6, 0, W * 2 + 2, 0.4, L * 2 + 2, '#5a4e4a'); const zem = trhliny(new THREE.PlaneGeometry(W * 2, L * 2).rotateX(-Math.PI / 2), { c: [0, -9], R: 9, k: 0.6 }); zem.position.y = 0.0; meshes.push(zem);
  for (const s of [1, -1]) { k.box('stone', s * (W + 0.5), -0.5, 0, 1, H, L * 2 + 2, S, 0, { ao: 0.4 }); k.box('stone', 0, -0.5, s * (L + 0.5), W * 2 + 2, H + 1, 1, S, 0, { ao: 0.35 }); } k.box('stone', 0, H - 0.6, 0, W * 2 + 2, 0.6, L * 2 + 2, '#4a403c');
  for (const z of [9, 2.5, -4]) for (const s of [1, -1]) stlp(k, s * 8.2, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, 5, fire, r);
  for (const z of [5.7, -0.8]) for (const s of [1, -1]) k.at(s * 10.9, 0, z, -s * Math.PI / 2, () => { k.box('wood', 0, 1.6, 0.1, 2.6, 0.16, 0.12, '#5a4030'); for (let i = 0; i < 6; i++) { const x = -1.05 + i * 0.42; k.box('metal', x, 0.75, 0.22, 0.06, 0.95, 0.06, i % 2 ? '#8a8f98' : '#6a6e78'); if (i % 2) k.box('metal', x, 0.62, 0.22, 0.26, 0.16, 0.14, '#8a8f98'); else k.box('metal', x, 0.68, 0.22, 0.26, 0.05, 0.05, '#b08a40'); } k.banner(0, 6.4, 0.2, 0, '#8a2a18'); });
  k.at(0, 1.9, -L + 0.4, 0, () => tvar(k, 3.2, { col: '#c0a898' })); const tok = lavopad(1.5, 3.2); tok.position.set(0, 1.2, -L + 1.7); meshes.push(tok); k.light(0, 5.4, -L + 4.6, '#ffb070', 3.4, false); k.light(0, 1.6, -L + 3.4, '#ff7a28', 2.6); for (const s of [1, -1]) k.light(s * 5, 1.4, -11, '#ff8a3a', 1.6);
  const lava = liquid(new THREE.CircleGeometry(2.3, 40).rotateX(-Math.PI / 2), 'lava'); lava.position.set(0, 0.06, -L + 1.9); meshes.push(lava); k.add('stone', new THREE.TorusGeometry(2.35, 0.24, 8, 40), 0, 0.08, -L + 1.9, Math.PI / 2, 0, 0, '#6a5a52'); k.solid(0, -L + 1.9, 2.4, 1);
  for (const [x, z, y] of [[-5, 4, 0.5], [5, 4, -0.5], [-5.2, -7.5, 1.1], [5.2, -7.5, -1.1]]) k.at(x, 0, z, y, () => { nakova(k, 1.3); k.solid(0, 0, 0.75, 1.3); });
  for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; k.rock(s * (9.4 + r()), -0.1, -13 + r() * 25, 0.3 + r() * 0.35, { solid: false, mat: 'basalt', color: '#4a4240' }); }
  meshes.push(ohniska(fire)); podstavec(k, -9, '#8a7a70', '#d89a40', '#ff9a40'); meshes.push(luc(-9, '#ff9a40', 1.7, 8)); return { map, kit: k, meshes };
}
