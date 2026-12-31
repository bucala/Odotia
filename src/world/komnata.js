import * as THREE from 'three';
import { Kit } from './kit.js';
import { CollisionMap } from './CollisionMap.js';
import { makeRig } from '../render/models.js';
import { animateHuman } from '../render/anim.js';

const TAU = Math.PI * 2, GOLD = '#d8a850', STONE = '#d6d0dc', STILL = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null };

/** Body kože v póze kostí. Matice kostí sa zložia iba raz, preto je to mnohonásobne rýchlejšie než `getVertexPosition` pre každý bod. */
function ohni(m, p, out) {
  const S = m.skeleton, B = S.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(m.matrixWorld, m.bindMatrixInverse).multiply(b.matrixWorld).multiply(S.boneInverses[i]).multiply(m.bindMatrix).elements), P = p.array, I = m.geometry.attributes.skinIndex.array, { array: W, normalized } = m.geometry.attributes.skinWeight, w1 = normalized ? 1 / (W.BYTES_PER_ELEMENT > 1 ? 65535 : 255) : 1;
  for (let i = 0; i < p.count; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let j = 0; j < 4; j++) { const w = W[i * 4 + j] * w1; if (!w) continue; const e = B[I[i * 4 + j]]; X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } out[i * 3] = X; out[i * 3 + 1] = Y; out[i * 3 + 2] = Z; }
}
/** Odliatok postavy do pevnej geometrie: z rytiera sa stane socha. */
export function cast(model, look) {
  const rig = makeRig(model, look); animateHuman(rig, STILL, 1, { speed: 0, guard: false, idle: 0 }); rig.group.updateMatrixWorld(true); const out = [], v = new THREE.Vector3();
  rig.group.traverse((m) => { if (!m.isMesh) return; const g = new THREE.BufferGeometry(), p = m.geometry.attributes.position, a = new Float32Array(p.count * 3); if (m.isSkinnedMesh && !m.morphTargetInfluences?.some(Boolean)) ohni(m, p, a); else for (let i = 0; i < p.count; i++) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(p, i); v.applyMatrix4(m.matrixWorld); v.toArray(a, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); if (m.geometry.index) g.setIndex(m.geometry.index.clone()); g.computeVertexNormals(); out.push(g); }); rig.dispose(); return out;
}

/** Okno z farebného skla: rytier s mečom nad horami. */
function glass() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'), cell = (col, pts) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); x.stroke(); }; x.strokeStyle = '#0a0a12'; x.lineWidth = 6; const sky = ['#2a5fd0', '#3f86e8', '#6cb8ff', '#8a7ae0', '#e8b860', '#c84a50'];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const q = (a, b) => [a * 32 + ((b * 13 + a * 7) % 11) - 5, b * 38 + ((a * 17 + b * 5) % 13) - 6], d = Math.hypot(i - 3.5, j - 5); cell(d < 2.2 ? '#ffe7a0' : d < 3.4 ? '#ffb850' : sky[(i * 3 + j * 5) % (j > 9 ? 6 : 4)], [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]); }
  cell('#2c3a78', [[0, 512], [0, 400], [60, 340], [110, 390], [160, 330], [256, 410], [256, 512]]); cell('#dfe6f2', [[122, 70], [134, 70], [138, 300], [118, 300]]); cell('#e8b040', [[86, 300], [170, 300], [170, 316], [86, 316]]); cell('#7a2a30', [[120, 316], [136, 316], [136, 372], [120, 372]]); cell('#58b8ff', [[128, 370], [142, 386], [128, 402], [114, 386]]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const pointed = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * 0.68); s.quadraticCurveTo(w / 2, h * 0.88, 0, h); s.quadraticCurveTo(-w / 2, h * 0.88, -w / 2, h * 0.68); return s; };
const kite = (k) => { const s = new THREE.Shape(); s.moveTo(0, -0.62 * k); s.quadraticCurveTo(-0.44 * k, -0.1 * k, -0.4 * k, 0.42 * k); s.quadraticCurveTo(0, 0.58 * k, 0.4 * k, 0.42 * k); s.quadraticCurveTo(0.44 * k, -0.1 * k, 0, -0.62 * k); return s; };

/** Rytierska sieň pod hrobkou: sochy prísažných rytierov, erby, farebné okno a kameň s mečom. */
export function komnata(def) {
  const map = new CollisionMap({ bounds: def.bounds }), k = new Kit(map, 77), W = 9, L = 17, H = 9.5, meshes = [];
  k.box('cobble', 0, -0.4, 0, W * 2 + 2, 0.4, L * 2 + 2, '#8f8a98'); for (const s of [1, -1]) { k.box('stone', s * (W + 0.5), 0, 0, 1, H, L * 2 + 2, STONE, 0, { ao: 0.35 }); k.box('stone', 0, 0, s * (L + 0.5), W * 2 + 2, H + 3, 1, STONE, 0, { ao: 0.3 }); }
  k.box('flag', 0, 0.005, 1.5, 2.9, 0.02, 26, '#1f3f8a', 0, { vary: 0.03 }); for (const s of [1, -1]) k.box('flag', s * 1.5, 0.01, 1.5, 0.16, 0.022, 26, GOLD, 0, { vary: 0.03 }); for (let i = 0; i < 7; i++) k.add('flag', new THREE.PlaneGeometry(0.7, 0.7), 0, 0.034, 12 - i * 3.4, -Math.PI / 2, 0, Math.PI / 4, GOLD, { vary: 0 });
  // stĺpy, rebrá klenby a výklenky so sochami
  const statue = cast('gadin', null), Z = [10, 4, -2, -8];
  for (const z of Z) for (const s of [1, -1]) k.at(s * 6.1, 0, z + 3, 0, () => { k.box('stone', 0, 0, 0, 1.3, 0.5, 1.3, STONE); k.cyl('stone', 0, 0.5, 0, 0.44, 0.4, 5, STONE, 14, { ao: 0.3 }); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.785; k.cyl('stone', Math.sin(a) * 0.44, 0.5, Math.cos(a) * 0.44, 0.13, 0.12, 5, '#e8e0e8', 8); } k.box('stone', 0, 5.5, 0, 1.25, 0.4, 1.25, '#e8dcc8'); k.box('metal', 0, 5.42, 0, 1.3, 0.09, 1.3, GOLD); k.solid(0, 0, 0.75, 6); });
  for (const z of [...Z.map((q) => q + 3), -11]) for (const s of [1, -1]) { const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return new THREE.Vector3(s * 6.1 * (1 - t), 5.9 + Math.sin(t * Math.PI / 2) * 3.8, z); }); k.add('stone', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.24, 7), 0, 0, 0, 0, 0, 0, '#e4dce4'); k.add('stone', new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(s * 6.1, 5.9, z), new THREE.Vector3(s * 9, 7.6, z)), 3, 0.2, 7), 0, 0, 0, 0, 0, 0, '#e4dce4'); }
  { const g = new THREE.CylinderGeometry(9.6, 9.6, L * 2 + 2, 26, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.45, 1), n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); g.index.array.reverse(); g.computeBoundingBox(); const up = g.boundingBox.max.y < 0.5; if (up) g.rotateZ(Math.PI); k.add('stone', g, 0, 5.9, 0, 0, 0, 0, '#8f8898'); }
  for (const z of Z) for (const s of [1, -1]) k.at(s * 7.7, 0, z, -s * Math.PI / 2, () => {
    k.box('stone', 0, 0, 0, 1.5, 0.9, 1.5, STONE); k.box('metal', 0, 0.82, 0, 1.56, 0.07, 1.56, GOLD); k.box('metal', 0, 0.34, 0.76, 0.8, 0.28, 0.03, GOLD); k.solidBox(0, 0, 0.78, 0.78, 3);
    for (const g of statue) k.add('stone', g.clone().scale(1.5, 1.5, 1.5), 0, 0.9, 0, 0, 0, 0, '#ffffff', { vary: 0.02, ao: 0.2 });
    k.add('stone', new THREE.ExtrudeGeometry(pointed(2.7, 5), { depth: 0.12, bevelEnabled: false, curveSegments: 10 }), 0, 0.4, -1.25, 0, 0, 0, '#6a6478'); k.light(0, 3.6, 1.7, '#a8d0ff', 1.1, false);
  });
  statue.forEach((g) => g.dispose());
  // erby, zástavy, fakle
  const CREST = ['#b03038', '#2c5ab8', '#3f7a48', '#c89a38', '#6a4aa0', '#d8dce6'];
  for (const [i, z] of [13, 7, 1, -5].entries()) for (const s of [1, -1]) k.at(s * 8.92, 0, z, -s * Math.PI / 2, () => {
    k.banner(0, 7.9, 0.12, 0, i % 2 ? '#1f3f8a' : '#8a1c26'); k.at(0, 3.5, 0.1, 0, () => { const col = CREST[(i * 2 + (s > 0)) % 6]; k.add('metal', new THREE.ExtrudeGeometry(kite(1.12), { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), 0, 0, 0, 0, 0, 0, GOLD); k.add('flag', new THREE.ShapeGeometry(kite(1)), 0, 0, 0.115, 0, 0, 0, col, { vary: 0 }); k.box('metal', 0, -0.5, 0.12, 0.09, 0.95, 0.03, '#e8ecf4'); k.box('metal', 0, 0.06, 0.12, 0.5, 0.09, 0.03, '#e8ecf4'); for (const e of [1, -1]) { k.add('metal', new THREE.BoxGeometry(0.07, 2, 0.03), 0, 0, 0.02, 0, 0, e * 0.8, '#b8c0cc'); k.add('metal', new THREE.BoxGeometry(0.34, 0.06, 0.06), e * 0.55, -0.53, 0.03, 0, 0, e * 0.8, GOLD); } });
    k.torch(0, 2, 0.3);
  });
  // brnenia na stojanoch pri vchode a stôl s prilbami
  for (const s of [1, -1]) { k.at(s * 3.4, 0, 14.4, Math.PI, () => { k.box('stone', 0, 0, 0, 1.2, 0.35, 1.2, STONE); k.solid(0, 0, 0.7, 2.4); }); }
  // stupne, kameň a svetlo zhora
  for (const [r, y, c] of [[4.3, 0.06, '#d8d0dc'], [3.3, 0.18, '#f0e8ec']]) k.add('stone', new THREE.CylinderGeometry(r, r, 0.12, 48), 0, y, -9.5, 0, 0, 0, c); for (const [r, c] of [[4.05, GOLD], [3.05, '#58b8ff']]) k.add('glow', new THREE.RingGeometry(r, r + 0.07, 60), 0, r > 4 ? 0.125 : 0.245, -9.5, -Math.PI / 2, 0, 0, c, { vary: 0 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add('glow', new THREE.PlaneGeometry(0.05, 0.42), Math.sin(a) * 3.55, 0.13, -9.5 + Math.cos(a) * 3.55, -Math.PI / 2, 0, a, i % 3 ? '#5a90d0' : '#ffd070', { vary: 0 }); }
  k.rock(0, 0.05, -9.5, 0.95, { color: '#b8b4c4', flat: 0.72 }); k.rock(0.55, 0.05, -9.1, 0.5, { solid: false, color: '#a8a4b4' }); k.rock(-0.6, 0.05, -9.85, 0.55, { solid: false, color: '#a8a4b4' }); for (let i = 0; i < 5; i++) k.add('glow', new THREE.BoxGeometry(0.02, 0.3 - i * 0.03, 0.02), Math.sin(i * 1.26) * 0.2, 0.82 - (i % 2) * 0.05, -9.5 + Math.cos(i * 1.26) * 0.2, Math.cos(i * 1.26) * 1.1, 0, -Math.sin(i * 1.26) * 1.1, '#ffd98a', { vary: 0 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, r = 3.7 + (i % 3) * 0.2; if (Math.abs(Math.sin(a) * r) < 1.6 && Math.cos(a) > 0) continue; const h = 0.12 + (i * 7 % 5) * 0.05; k.cyl('plaster', Math.sin(a) * r, 0.12, -9.5 + Math.cos(a) * r, 0.05, 0.045, h, '#f4ead0', 8); k.add('glow', new THREE.SphereGeometry(0.03, 6, 6).scale(1, 1.9, 1), Math.sin(a) * r, 0.18 + h, -9.5 + Math.cos(a) * r, 0, 0, 0, '#ffc860', { vary: 0 }); }
  for (const s of [1, -1]) k.light(s * 3.6, 0.9, -9.5, '#ffb45a', 1.1);
  k.light(0, 4, -8.4, '#cfe4ff', 2.6, false);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.7, 10, 32, 1, true).translate(0, 5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN,vV; varying float vY; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vY=position.y/10.; vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 vN,vV; varying float vY; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),2.2); gl_FragColor=vec4(vec3(.8,.9,1.)*f*(.1+.22*vY)*smoothstep(1.,.55,vY),1.); }' })); beam.position.set(0, 0.1, -9.5); meshes.push(beam);
  const win = new THREE.Mesh(new THREE.ShapeGeometry(pointed(3.4, 6.4), 16), new THREE.MeshBasicMaterial({ map: glass(), toneMapped: true })); { const u = win.geometry.attributes.uv, p = win.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 3.4 + 0.5, p.getY(i) / 6.4); } win.position.set(0, 2.1, -L + 0.06); meshes.push(win); k.add('stone', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pointed(3.6, 6.5).getSpacedPoints(40).map((q) => new THREE.Vector3(q.x, q.y, 0))), 60, 0.2, 8, false), 0, 2.05, -L + 0.1, 0, 0, 0, '#e8dcc8');
  for (const s of [1, -1]) k.at(s * 4.6, 0, -13.4, 0, () => { k.box('stone', 0, 0, 0, 1.5, 0.95, 3, STONE); k.box('stone', 0, 0.95, 0, 1.7, 0.16, 3.2, '#e4dce0'); k.box('metal', 0, 1.11, 0.1, 0.09, 0.05, 1.8, '#c8d0dc'); k.box('metal', 0, 1.11, -0.5, 0.6, 0.06, 0.1, GOLD); k.solidBox(0, 0, 0.85, 1.6, 1.4); k.light(0, 2.2, 0, '#7ab8ff', 0.6, false); });
  return { map, kit: k, meshes, fireflies: '#ffe6b0' };
}
