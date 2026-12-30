import * as THREE from 'three';
import { Kit, liquid } from './kit.js';
import { FONTANY, ZRKADLA } from './pust.js';
import { RISA } from './paths.js';
import { INDIGO, MED, PIESOK, TYRKYS, stlp, znak } from './zahar.js';
import { rng } from '../core/math.js';

/** Pohyblivé veci púšte: zrkadlá s lúčom, voda, slnečné kotúče, ruiny v dunách, lampa, koberec a piesočná búrka. */
const dummy = { add() {} }, UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), [SX, SZ] = RISA.studna;
/** Skupina postavená zo stavebnice v počiatku; dá sa posúvať a otáčať. */
function kus(scene, seed, fn) { const k = new Kit(dummy, seed); fn(k); return k.finish(scene); }
export const zmaz = (scene, g) => { if (!g) return; scene.remove(g); g.traverse((o) => { o.geometry?.dispose(); }); };

// ---- zrkadlá a studňa -------------------------------------------------------
/** Výška stredu zrkadla; tretie stojí na stožiari, aby lúč prešiel ponad okraj až na dno. */
const VYSKY = [5.1, 5.1, 7.2], STRECHA = 3.1;
export const STREDY = ZRKADLA.map(({ p }, i) => new THREE.Vector3(p[0], VYSKY[i], p[1])), DNO = new THREE.Vector3(SX, -4.05, SZ);
/** Kam má mieriť každé zrkadlo, keď je otočené správne. */
export const CIELE = [STREDY[1], STREDY[2], DNO];
export const smer = (i, n) => Math.atan2(CIELE[i].x - STREDY[i].x, CIELE[i].z - STREDY[i].z) + n * Math.PI / 4;
export function zrkadlo(scene, i) {
  const y = VYSKY[i], [x, z] = ZRKADLA[i].p, zem = kus(scene, 11 + i, (k) => { k.cyl('wood', 0, STRECHA - 0.2, 0, 0.09, 0.075, y - STRECHA - 0.75, '#7a5230', 10); for (let j = 0; j < 3; j++) { const a = j * 2.094; k.add('wood', new THREE.CylinderGeometry(0.045, 0.055, 1.3, 7), Math.sin(a) * 0.32, STRECHA + 0.42, Math.cos(a) * 0.32, Math.cos(a) * -0.55, 0, Math.sin(a) * 0.55, '#6a4426'); } }); zem.position.set(x, 0, z);
  const g = kus(scene, 21 + i, (k) => { k.add('metal', new THREE.TorusGeometry(0.98, 0.055, 8, 40, Math.PI).rotateZ(Math.PI), 0, 0, 0, 0, 0, 0, '#8a5a2c'); k.cyl('metal', 0, -1.12, 0, 0.09, 0.07, 0.18, '#8a5a2c', 10); k.add('metal', new THREE.CylinderGeometry(0.82, 0.86, 0.1, 40).rotateX(Math.PI / 2), 0, 0, 0, 0, 0, 0, '#d8823c', { vary: 0.03 }); k.add('metal', new THREE.TorusGeometry(0.84, 0.06, 8, 44), 0, 0, 0.04, 0, 0, 0, MED); k.add('metal', new THREE.SphereGeometry(0.8, 32, 12, 0, Math.PI * 2, 0, 0.5).rotateX(Math.PI / 2).scale(2.05, 2.05, 0.7), 0, 0, -0.49, 0, 0, 0, '#ffb878', { vary: 0 }); });
  g.position.set(x, y, z); return { g, zem };
}
/** Kľuka pri zemi, ktorou sa zrkadlo na streche otáča. */
export function kluka(scene, map, i) {
  const [x, z] = ZRKADLA[i].kluka, g = kus(scene, 31 + i, (k) => { k.box('sandstone', 0, 0, 0, 0.62, 0.86, 0.5, PIESOK); k.box('flag', 0, 0.72, 0, 0.66, 0.08, 0.54, TYRKYS); znak(k, 0, 0.4, 0.26, 3, 0.17, INDIGO); k.cyl('metal', 0, 0.84, 0, 0.06, 0.05, 0.3, '#8a5a2c', 10); k.add('metal', new THREE.TorusGeometry(0.3, 0.035, 8, 28).rotateX(Math.PI / 2), 0, 1.14, 0, 0, 0, 0, MED); for (let j = 0; j < 4; j++) k.add('metal', new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6).rotateX(Math.PI / 2), 0, 1.14, 0, 0, j * Math.PI / 4, 0, MED); k.add('wood', new THREE.SphereGeometry(0.06, 10, 8), 0.3, 1.2, 0, 0, 0, 0, '#5a3420'); });
  g.position.set(x, map.heightAt(x, z), z); return { g, col: map.add({ x, z, r: 0.45, h: 1.2 }) };
}
const LUC = 'varying vec2 vU; uniform float uT,uA; uniform vec3 uC; void main(){ float e=1.-abs(vU.x*2.-1.); float a=(pow(e,2.2)*.55+pow(e,9.)*.6)*(.86+.14*sin(vU.y*uC.r*60.-uT*3.))*uA; gl_FragColor=vec4(uC*(1.+pow(e,9.)*1.5),a*smoothstep(0.,.02,vU.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
/** Lúč svetla medzi dvoma bodmi: dve skrížené plochy, ktoré žiaria najviac v strede. */
export function luc(scene) {
  const P = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), a = P.clone(), b = P.clone().rotateY(Math.PI / 2), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([...a.attributes.uv.array, ...b.attributes.uv.array], 2)); g.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + 4)]); for (const x of [P, a, b]) x.dispose();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color('#ffd27a') } }, vertexShader: 'varying vec2 vU; void main(){vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: LUC })); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m);
  m.userData.od = (p, q, w = 0.42) => { D.copy(q).sub(p); const L = D.length(); m.position.copy(p); m.scale.set(w, L, w); m.quaternion.setFromUnitVectors(UP, D.divideScalar(L)); m.visible = true; }; return m;
}
/** Čierne zrkadlo na dne: leskne sa, ale nič v ňom nevidno. */
export function cierneZrkadlo(scene) { const g = kus(scene, 41, (k) => { k.box('sandstone', 0, -2.4, 0, 1.6, 0.9, 1.3, '#8a7458'); k.add('metal', new THREE.CylinderGeometry(1.12, 1.12, 0.14, 40).rotateX(Math.PI / 2), 0, -0.4, 0, 0, 0, 0, '#0a0a12', { vary: 0 }); k.add('metal', new THREE.TorusGeometry(1.14, 0.1, 8, 44), 0, -0.4, 0.02, 0, 0, 0, '#3a3040'); for (let i = 0; i < 9; i++) k.add('metal', new THREE.ConeGeometry(0.09, 0.4, 4), Math.sin(i * 0.698) * 1.34, -0.4 + Math.cos(i * 0.698) * 1.34, 0, 0, 0, -i * 0.698, '#2a2432'); }); g.position.set(SX, DNO.y + 0.1, SZ); g.rotation.set(-0.28, Math.PI / 2 - 0.1, 0, 'YXZ'); return g; }
/** Voda v studni a vo fontánach. `u` je 0 suchá až 1 plná. */
export function voda(scene) {
  const g = new THREE.Group(), pad = new THREE.PlaneGeometry(1, 1), w = liquid(new THREE.PlaneGeometry(15.4, 15.4).rotateX(-Math.PI / 2), 'water'); w.position.set(SX, -5.9, SZ); g.add(w); const misky = [];
  const prud = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0.1), new THREE.Vector3(0, 0.42, 0.62), new THREE.Vector3(0, -1.32, 1.12)), 12, 0.035, 6), M = new THREE.MeshStandardMaterial({ color: '#c8f0f4', roughness: 0.1, transparent: true, opacity: 0.62, emissive: '#5ab8c4', emissiveIntensity: 0.35 }); pad.dispose();
  for (const [x, z] of FONTANY) { const d = liquid(new THREE.CircleGeometry(1.48, 8, Math.PI / 8).rotateX(-Math.PI / 2), 'water'); d.position.set(x, 0.56, z); g.add(d); misky.push(d); for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(prud, M); p.position.set(x, 1.86, z); p.rotation.y = i * Math.PI / 3; g.add(p); } }
  scene.add(g); return { g, uroven: (u) => { w.position.y = -5.9 + u * 4.2; } };
}

// ---- slnečné hodiny ---------------------------------------------------------
const ZNAKY = [
  (c) => { c.beginPath(); c.ellipse(0, 6, 17, 13, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-10, 2); c.quadraticCurveTo(-34, -6, -28, -26); c.quadraticCurveTo(-18, -14, -4, -4); c.fill(); c.beginPath(); c.arc(16, -14, 9, 0, 7); c.fill(); c.beginPath(); c.moveTo(24, -16); c.lineTo(35, -12); c.lineTo(24, -9); c.fill(); for (const x of [9, 16, 23]) { c.beginPath(); c.arc(x, -26, 4.5, 0, 7); c.fill(); } c.fillRect(-5, 17, 3.5, 15); c.fillRect(5, 17, 3.5, 15); c.beginPath(); c.moveTo(8, -10); c.lineTo(22, -2); c.lineTo(12, 8); c.fill(); },
  (c) => { c.beginPath(); c.ellipse(0, 6, 19, 25, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-18, -8); c.lineTo(-20, -31); c.lineTo(-3, -17); c.lineTo(3, -17); c.lineTo(20, -31); c.lineTo(18, -8); c.fill(); c.globalCompositeOperation = 'destination-out'; for (const s of [-8, 8]) { c.beginPath(); c.arc(s, -6, 6.5, 0, 7); c.fill(); } c.globalCompositeOperation = 'source-over'; for (const s of [-8, 8]) { c.beginPath(); c.arc(s, -6, 3, 0, 7); c.fill(); } },
  (c) => { c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.beginPath(); c.moveTo(-4, -18); c.lineTo(4, -18); c.lineTo(0, i % 2 ? -28 : -34); c.fill(); c.restore(); } },
  (c) => { c.beginPath(); c.arc(0, 0, 28, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(13, -5, 24, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; },
  (c) => { c.beginPath(); c.moveTo(-32, 9); c.quadraticCurveTo(0, 20, 32, 9); c.quadraticCurveTo(22, 29, 0, 29); c.quadraticCurveTo(-22, 29, -32, 9); c.fill(); c.fillRect(-2, -32, 4, 44); c.beginPath(); c.moveTo(5, -30); c.quadraticCurveTo(30, -12, 26, 6); c.lineTo(5, 6); c.fill(); c.beginPath(); c.moveTo(-5, -24); c.lineTo(-22, 6); c.lineTo(-5, 6); c.fill(); },
  (c) => { c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-28, 26); c.bezierCurveTo(24, 36, 30, 8, 0, 4); c.bezierCurveTo(-30, 0, -22, -26, 8, -24); c.stroke(); c.beginPath(); c.ellipse(16, -24, 12, 8, 0.1, 0, 7); c.fill(); c.lineWidth = 2; c.beginPath(); c.moveTo(27, -24); c.lineTo(36, -29); c.moveTo(27, -24); c.lineTo(36, -20); c.stroke(); },
];
function plocha(zvyrazni) {
  const N = 512, e = document.createElement('canvas'); e.width = e.height = N; const c = e.getContext('2d'); c.fillStyle = '#d8b27a'; c.fillRect(0, 0, N, N); const r = rng(9); for (let i = 0; i < 2600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(90,60,30,.10)' : 'rgba(255,236,190,.12)'; c.fillRect(r() * N, r() * N, 1 + r() * 4, 1 + r() * 4); } c.strokeStyle = '#7a5228'; c.lineWidth = 7; for (const q of [246, 112]) { c.beginPath(); c.arc(N / 2, N / 2, q, 0, 7); c.stroke(); } c.lineWidth = 4;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.save(); c.translate(N / 2, N / 2); c.rotate(a + Math.PI / 6); c.beginPath(); c.moveTo(0, -112); c.lineTo(0, -246); c.stroke(); c.restore(); const l = document.createElement('canvas'); l.width = l.height = 140; const q = l.getContext('2d'); q.translate(70, 70); q.scale(1.5, 1.5); q.fillStyle = q.strokeStyle = '#3a2412'; ZNAKY[i](q); c.save(); c.translate(N / 2, N / 2); c.rotate(a); c.drawImage(l, -70, -178 - 70); c.restore(); }
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; zvyrazni?.(c); return t;
}
/** Kde stoja kotúče: ráno na východe, poludnie na juhu a večer na západe, všetky otočené k tomu, kto stojí v strede. */
export const KOTUCE = [[1, 0.35], [0, 1], [-1, 0.35]].map(([a, b]) => { const l = Math.hypot(a, b); return [RISA.stlpy[0] + a / l * 6.4, RISA.stlpy[1] + b / l * 6.4]; });
export function kotuce(scene, map) {
  const T = plocha(), geo = new THREE.CircleGeometry(1.12, 48), M = new THREE.MeshStandardMaterial({ map: T, roughness: 0.85 }), out = KOTUCE.map(([x, z], i) => {
    const y = map.heightAt(x, z), yaw = Math.atan2(RISA.stlpy[0] - x, RISA.stlpy[1] - z), g = kus(scene, 51 + i, (k) => { k.box('sandstone', 0, -0.2, -0.1, 1.5, 0.75, 1.1, PIESOK); k.add('sandstone', new THREE.CylinderGeometry(1.26, 1.3, 0.34, 48).rotateX(Math.PI / 2), 0, 1.35, -0.2, -0.5, 0, 0, '#e2c08a'); k.add('metal', new THREE.TorusGeometry(1.2, 0.05, 8, 52), 0, 1.44, -0.03, -0.5, 0, 0, MED); k.add('metal', new THREE.ConeGeometry(0.13, 0.34, 4), 0, 2.62, -0.62, Math.PI - 0.5, 0, 0, '#ffd060'); }); g.position.set(x, y, z); g.rotation.y = yaw;
    const d = new THREE.Mesh(geo, M), os = new THREE.Group(); os.position.set(0, 1.44, -0.03); os.rotation.x = -0.5; os.add(d); d.receiveShadow = true; g.add(os);
    // tieň stĺpa padá na znak pri ukazovateli
    const tien = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshBasicMaterial({ color: '#2a1a40', transparent: true, opacity: 0.34, depthWrite: false })); tien.position.set(0, 0.8, 0.012); os.add(tien); return { g, d, tien, col: map.add({ x, z, r: 1.05, h: 2 }), x, z };
  }); out.zrus = () => { T.dispose(); M.dispose(); for (const o of out) { o.tien.material.dispose(); map.removeStatic(o.col); zmaz(scene, o.g); } }; return out;
}

// ---- duny, lampa, koberec ---------------------------------------------------
export function ruina(scene, i, x, z, yaw) { const g = kus(scene, 61 + i, (k) => { k.box('sandstone', 0, -1.4, 0, 6.4, 1.52, 4.6, '#d8b888'); if (i === 0) { for (const s of [1, -1]) stlp(k, s * 2, -1, 3.4, 0.62); k.box('sandstone', 0, 3.3, -1, 5, 0.5, 0.8, PIESOK); } else if (i === 1) { stlp(k, -2, -1.2, 3.2, 0.6); k.add('sandstone', new THREE.CylinderGeometry(0.28, 0.32, 3.2, 18), 1.3, 0.42, 0.9, 0, 0.7, Math.PI / 2, '#f0dcb4'); k.box('sandstone', 1.8, 0, -1.6, 2, 1.3, 0.5, PIESOK, 0.1); } else { k.box('sandstone', -1.6, 0, -1.7, 2.6, 2.3, 0.6, PIESOK); k.box('sandstone', 1.9, 0, -1.7, 1.5, 1.2, 0.6, '#d8b888'); k.box('sandstone', -2.7, 0, 0, 0.55, 1.6, 2.8, PIESOK); for (let j = 0; j < 4; j++) znak(k, -2.5 + j * 0.6, 1.4, -1.39, j, 0.2, INDIGO); } }); g.position.set(x, 0, z); g.rotation.y = yaw; return g; }
export const PEVNE = [[[2, -1, 0.45], [-2, -1, 0.45]], [[-2, -1.2, 0.45], [1.8, -1.6, 0.8]], [[-1.6, -1.7, 1.1], [1.9, -1.7, 0.7], [-2.7, 0, 0.9]]];
export function lampaDzina(scene) { return kus(scene, 71, (k) => { k.box('sandstone', 0, -0.4, 0, 1.0, 0.95, 0.8, '#d8b888', 0.2); const M = '#e0a040', L = (p, s, x, y, z, rx = 0, rz = 0) => k.add('metal', p.scale(...s), x, y, z, rx, 0, rz, M); L(new THREE.SphereGeometry(0.2, 24, 14), [1.35, 0.72, 1], 0, 0.78, 0); k.cyl('metal', 0, 0.55, 0, 0.17, 0.08, 0.12, M, 18); k.add('metal', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.2, 0.78, 0), new THREE.Vector3(0.42, 0.74, 0), new THREE.Vector3(0.52, 0.96, 0)), 12, 0.042, 10), 0, 0, 0, 0, 0, 0, M); k.add('metal', new THREE.TorusGeometry(0.12, 0.022, 8, 22), -0.33, 0.82, 0, 0, 0, 0, M); k.cyl('metal', 0, 0.9, 0, 0.11, 0.03, 0.09, '#c88430', 16); k.add('metal', new THREE.SphereGeometry(0.035, 10, 8), 0, 1.02, 0, 0, 0, 0, '#40c8c0'); }); }
/** Babkin koberec o celom svete: more, les, sneh a na okraji štvorica, v ktorej je mačka najväčšia. */
export function babkinKoberec(scene) {
  const W = 512, H = 768, e = document.createElement('canvas'); e.width = W; e.height = H; const c = e.getContext('2d'), F = (f, ...r) => { c.fillStyle = f; c.fillRect(...r); }, O = (f, x, y, a, b = a) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); }, T = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); };
  F('#8a2420', 0, 0, W, H); F('#e0b050', 22, 22, W - 44, H - 44); F('#2a3470', 32, 32, W - 64, H - 64); for (let i = 0; i < 12; i++) for (const y of [11, H - 11]) T(i % 2 ? '#e0b050' : '#efe2c4', [22 + i * 42, y], [32 + i * 42, y - 8], [42 + i * 42, y], [32 + i * 42, y + 8]);
  F('#e2b878', 48, 48, W - 96, H - 96); F('#eef2f4', 48, 48, W - 96, 130); for (let i = 0; i < 5; i++) T('#b8c8dc', [60 + i * 80, 178], [100 + i * 80, 74 + (i % 2) * 26], [140 + i * 80, 178]); for (let i = 0; i < 5; i++) T('#ffffff', [86 + i * 80, 110 + (i % 2) * 26], [100 + i * 80, 74 + (i % 2) * 26], [114 + i * 80, 110 + (i % 2) * 26]);
  F('#3f7a3c', 48, 178, W - 96, 150); for (let i = 0; i < 16; i++) { const x = 70 + (i % 8) * 53, y = 236 + (i > 7 ? 56 : 0); T('#255a2c', [x - 20, y + 20], [x, y - 32], [x + 20, y + 20]); F('#6a4424', x - 3, y + 20, 6, 10); } F('#2c74b0', 48, 328, 150, 250); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { c.strokeStyle = '#a8dcf0'; c.lineWidth = 4; c.beginPath(); c.arc(68 + j * 36, 350 + i * 26, 11, Math.PI, 0); c.stroke(); }
  T('#c8964c', [270, 560], [360, 400], [450, 560]); T('#ffd060', [342, 432], [360, 400], [378, 432]); O('#f0c040', 236, 372, 22); T('#f8f4e8', [84, 520], [120, 440], [128, 520]); F('#7a4a24', 74, 522, 70, 12);
  const clovek = (x, f, h, v) => { T(f, [x - 24, 704], [x - 12, 626], [x + 12, 626], [x + 24, 704]); O('#e8b890', x, 610, 14, 16); c.fillStyle = v; c.beginPath(); c.arc(x, 606, 16, Math.PI, 0); c.fill(); if (h) T(h, [x - 19, 602], [x + 4, 556], [x + 19, 602]); }; clovek(98, '#2c50c0', null, '#c0ccd8'); F('#8ae0f0', 124, 600, 6, 70); clovek(172, '#2f7a3a', '#2f7a3a', '#d8d8d0'); F('#6a4424', 200, 590, 5, 112); clovek(246, '#d85a90', null, '#7a3c1c'); T('#ffd060', [232, 592], [234, 574], [241, 586], [246, 570], [251, 586], [258, 574], [260, 592]);
  O('#e08a30', 372, 660, 58, 46); O('#e08a30', 424, 606, 36, 32); T('#e08a30', [394, 590], [398, 552], [420, 578]); T('#e08a30', [430, 578], [452, 552], [456, 590]); O('#20301c', 412, 602, 5, 7); O('#20301c', 438, 602, 5, 7); c.strokeStyle = '#e08a30'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(322, 680); c.quadraticCurveTo(276, 660, 306, 610); c.stroke(); for (let i = 0; i < 3; i++) F('#b05c18', 344 + i * 22, 618 + i * 2, 8, 34);
  c.globalAlpha = 0.13; for (let y = 0; y < H; y += 4) F(y % 8 ? '#000' : '#fff', 0, y, W, 2); for (let x = 0; x < W; x += 4) F(x % 8 ? '#000' : '#fff', x, 0, 1, H); c.globalAlpha = 1; const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const g = kus(scene, 81, (k) => { for (const s of [1, -1]) { k.cyl('wood', s * 1.35, 0, 0, 0.07, 0.06, 3.5, '#7a5230', 9); k.add('metal', new THREE.SphereGeometry(0.1, 12, 8), s * 1.35, 3.55, 0, 0, 0, 0, MED); } k.box('wood', 0, 3.34, 0, 2.9, 0.09, 0.09, '#7a5230'); for (let i = 0; i < 24; i++) k.box('flag', -0.98 + i * 0.085, 0.3, 0.02, 0.02, 0.16, 0.02, '#efe2c4'); });
  const p = new THREE.Mesh(new THREE.BoxGeometry(2, 2.95, 0.03), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); p.position.y = 1.9; p.castShadow = p.receiveShadow = true; g.add(p); g.userData.zrus = () => { t.dispose(); p.material.dispose(); }; return g;
}
/** Piesočná búrka na okraji stepi: stena víriaceho piesku, cez ktorú sa ešte nedá prejsť. */
export function burka(scene, x, y, z, r = 13) {
  const g = new THREE.CylinderGeometry(r * 1.15, r, 17, 48, 1, true).translate(0, 7, 0), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color('#d8a868') }, uS: { value: 1 } }, vertexShader: 'varying vec2 vU; varying vec3 vN,vV; void main(){vU=uv; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec2 vU; varying vec3 vN,vV; uniform float uT,uS; uniform vec3 uC; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float w=24.;return mix(mix(h(vec2(mod(i.x,w),i.y)),h(vec2(mod(i.x+1.,w),i.y)),f.x),mix(h(vec2(mod(i.x,w),i.y+1.)),h(vec2(mod(i.x+1.,w),i.y+1.)),f.x),f.y);}
void main(){ vec2 p=vec2(vU.x*24.-uT*1.1,vU.y*5.+uT*.12); float a=n(p+n(p*2.+uT*.3)*.8)*.6+n(vec2(p.x*2.-uT*1.4,p.y*2.2))*.0+n(vec2(vU.x*48.-uT*3.,vU.y*9.))*.4; float e=pow(abs(dot(normalize(vN),normalize(vV))),.8); a=smoothstep(.18,.75,a)*smoothstep(1.,.35,vU.y)*e; gl_FragColor=vec4(uC*(.55+a*.6)*uS,min(.92,a*1.25));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.position.set(x, y, z); m.renderOrder = 7; scene.add(m); return m;
}
