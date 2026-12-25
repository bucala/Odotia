import * as THREE from 'three';
import { CollisionMap } from './CollisionMap.js';
import { Kit, liquid, wind } from './kit.js';
import { tube } from '../render/rig.js';
import { TAU, fbm, noise, rng } from '../core/math.js';

const BONE = '#d8c8a8', ASH = '#8a7a78', G = '#b8a4a8', HOT = '#ff5a1c', dark = { vary: 0 };
export function skull(k, x, y, z, s = 1, ry = 0, rx = 0, color = BONE) {
  const A = (g, a, b, c, col = color, o) => { g.scale(s, s, s).translate(a * s, b * s, c * s).rotateX(rx).rotateY(ry); k.add(s > 5 && col === color ? 'basalt' : 'flag', g, x, y, z, 0, 0, 0, col, o); };
  A(new THREE.SphereGeometry(0.13, 16, 12).scale(0.92, 0.95, 1.08), 0, 0.15, 0); A(new THREE.BoxGeometry(0.13, 0.1, 0.1), 0, 0.06, 0.08); A(new THREE.BoxGeometry(0.1, 0.035, 0.09), 0, 0.0, 0.08); for (const e of [1, -1]) { A(new THREE.SphereGeometry(0.036, 10, 8), e * 0.047, 0.14, 0.108, '#0c0608', dark); A(new THREE.SphereGeometry(0.03, 8, 6), e * 0.085, 0.1, 0.085); } A(new THREE.ConeGeometry(0.018, 0.04, 5), 0, 0.095, 0.132, '#0c0608', dark);
}
const bone = (k, x, y, z, L, ry, rz = 0) => k.at(x, y, z, ry, () => { k.add('flag', new THREE.CylinderGeometry(0.028, 0.028, L, 7).rotateZ(Math.PI / 2 + rz), 0, 0, 0, 0, 0, 0, BONE); for (const s of [1, -1]) k.add('flag', new THREE.SphereGeometry(0.045, 8, 6), s * L / 2 * Math.cos(rz), s * L / 2 * Math.sin(rz), 0, 0, 0, 0, BONE); });
/** Hrdina, ktorý neposlúchol: kostra opretá o skalu a jeho zabudnutá výbava. */
function fallen(k, x, z, ry, r) {
  k.at(x, 0, z, ry, () => { skull(k, 0, 0.62, -0.1, 1, 0.3, 0.35); for (let i = 0; i < 5; i++) k.add('flag', new THREE.TorusGeometry(0.15 - i * 0.012, 0.014, 5, 14, Math.PI * 1.5), 0, 0.52 - i * 0.075, -0.06, Math.PI / 2, 0, 2.35, BONE); bone(k, 0.18, 0.06, 0.4, 0.5, 1.2); bone(k, -0.2, 0.06, 0.45, 0.5, 1.8); bone(k, 0.3, 0.05, 0.1, 0.36, 0.4); bone(k, -0.32, 0.05, 0.05, 0.36, 2.6);
    k.add('metal', new THREE.SphereGeometry(0.17, 18, 10, 0, TAU, 0, 1.7), 0.55, 0.03, 0.2, 0.2, 0, 0.3, '#5a5654'); k.add('metal', new THREE.CylinderGeometry(0.36, 0.36, 0.05, 20), -0.62, 0.14, 0.3, 0.3, 0, 0.2, r() < 0.5 ? '#6a2a24' : '#3a4a5a'); k.add('metal', new THREE.BoxGeometry(0.06, 0.95, 0.018), 0.72, 0.42, -0.25, 0.25, 0.4, 0.2, '#8a8480'); k.add('metal', new THREE.BoxGeometry(0.26, 0.05, 0.05), 0.62, 0.9, -0.12, 0.25, 0.4, 0.2, '#8a6a34'); });
}
const pile = (k, x, z, n, R, r) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R, q = 1 - d / R; skull(k, x + Math.cos(a) * d, r() * 0.45 * q * R * 0.6 + 0.02, z + Math.sin(a) * d, 0.85 + r() * 0.45, r() * TAU, (r() - 0.5) * 1.4, r() < 0.3 ? '#a89478' : BONE); } for (let i = 0; i < n * 0.6; i++) bone(k, x + (r() - 0.5) * R * 2, 0.06 + r() * 0.12, z + (r() - 0.5) * R * 2, 0.35 + r() * 0.2, r() * 3); };
const horn = (k, pts, R, color = '#2a1c1a') => k.add('basalt', tube(pts, R, 40, 12, 0.94), 0, 0, 0, 0, 0, 0, color, { vary: 0.05 });
function chainUp(k, x, y, z, n, s = 1) { for (let i = 0; i < n; i++) k.add('metal', new THREE.TorusGeometry(0.2 * s, 0.05 * s, 5, 12).scale(0.75, 1, 1), x, y + i * 0.33 * s, z, 0, i % 2 ? 1.57 : 0, 0, '#4a3632'); }
/** Tabuľa s nápisom: žeravé ryhy namiesto písmen. */
function slab(k, x, z, ry, r) { k.at(x, 0, z, ry, () => { k.add('basalt', new THREE.BoxGeometry(1.15, 1.75, 0.24, 1, 6, 1), 0, 0.82, 0, -0.1, 0, 0.04, '#9a8688'); for (let l = 0; l < 6; l++) { let a = -0.42; while (a < 0.34) { const w = 0.05 + r() * 0.13; k.add('glow', new THREE.BoxGeometry(w, 0.035, 0.02), a + w / 2, 1.42 - l * 0.17, 0.155 + (0.85 - (1.42 - l * 0.17)) * 0.1, -0.1, 0, 0.04, l ? '#c8481c' : '#ff7a30', dark); a += w + 0.05; } } skull(k, 0.05, 1.68, -0.08, 1.15, 0); k.solidBox(0, 0, 0.6, 0.2, 1.4); }); k.light(x + Math.sin(ry) * 0.8, 1.1, z + Math.cos(ry) * 0.8, HOT, 0.7, false); }

/** Odbočka v podsvetí: most z kostí, varovné nápisy a brána do ohnivej priepasti. */
export function gateOfDoom(k) {
  const r = rng(313); k.box('basalt', -27, -1.6, 8, 17, 1.585, 7, G, 0, dark);
  // rebrá obra držia most
  for (let i = 0; i < 6; i++) { const x = -20.6 - i * 2.6, h = 5 + Math.sin(i * 0.63) * 0.9; for (const s of [1, -1]) k.add('flag', tube([[x, -1.2, 8 + s * 3.7], [x - 0.15, 1.6, 8 + s * 4.3], [x - 0.1, 3.8, 8 + s * 3.5], [x + 0.1, h, 8 + s * 1.5], [x + 0.2, h + 0.05, 8 + s * 0.3]], 0.24, 26, 9, 0.62), 0, 0, 0, 0, 0, 0, BONE); k.add('flag', new THREE.IcosahedronGeometry(0.42, 1).scale(1.3, 0.8, 0.9), x + 0.1, h + 0.15, 8, 0, 0, 0, BONE); }
  for (const [x, z, q] of [[-22.5, 5.2, 9], [-29, 11, 8], [-33.5, 13.4, 14], [-33.8, 2.6, 14], [-43.4, 3.4, 12], [-43.2, 12.8, 12]]) pile(k, x, z, q, 0.95, r);
  fallen(k, -25.4, 11, Math.PI, r); fallen(k, -31, 5.1, 0.2, r); fallen(k, -40.5, 1.6, 0.5, r); fallen(k, -37, 14.4, 2.9, r);
  for (const [x, z, y] of [[-19.4, 13.2, 1.9], [-27.6, 5.15, 0.1], [-35.2, 13.6, 2.5], [-42.6, 10.9, 1.9]]) slab(k, x, z, y, r);
  // brána: rohy, obria lebka a reťaze
  const X = -45.6; for (const s of [1, -1]) { horn(k, [[X, -0.6, 8 + s * 2.1], [X, 1.8, 8 + s * 2.9], [X, 4, 8 + s * 2.9], [X, 5.8, 8 + s * 2.2], [X + 0.3, 7.6, 8 + s * 2.6], [X + 0.8, 9, 8 + s * 3.7]], 0.55); for (let i = 0; i < 5; i++) k.add('basalt', new THREE.ConeGeometry(0.16, 0.8, 7), X + 0.2, 0.8 + i * 0.95, 8 + s * (3.2 + Math.sin(i * 0.8) * 0.15), 0, 0, 0, '#3a2826'); k.solidBox(X, 8 + s * 2.8, 0.5, 0.7, 5); k.box('stone', X + 1.3, 0, 8 + s * 3.3, 0.7, 0.9, 0.7, '#6a5654'); k.cyl('metal', X + 1.3, 0.9, 8 + s * 3.3, 0.18, 0.42, 0.35, '#3a2a26', 10); k.solid(X + 1.3, 8 + s * 3.3, 0.45, 1.4); k.light(X + 1.3, 1.45, 8 + s * 3.3, HOT, 1.7); chainUp(k, X + 0.5, 6.4, 8 + s * 2.4, 26, 1.1); }
  skull(k, X + 0.2, 4.7, 8, 8.5, Math.PI / 2, 0.12, '#b89c84'); for (const s of [1, -1]) k.add('glow', new THREE.SphereGeometry(0.2, 12, 9), X + 1.16, 5.93, 8 + s * 0.41, 0, 0, 0, '#ff7a24', dark); k.light(X + 1.8, 5.6, 8, HOT, 2, false);
  k.add('glow', new THREE.RingGeometry(2.6, 2.85, 56), -41.6, 0.03, 8, -Math.PI / 2, 0, 0, '#c83a10', dark); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, b = (i + 3) / 7 * TAU, m = [(Math.sin(a) + Math.sin(b)) / 2, (Math.cos(a) + Math.cos(b)) / 2]; k.add('glow', new THREE.PlaneGeometry(0.09, 2 * 2.6 * Math.sin(3 / 7 * Math.PI)), -41.6 + m[0] * 2.6, 0.03, 8 + m[1] * 2.6, -Math.PI / 2, 0, Math.atan2(Math.sin(b) - Math.sin(a), Math.cos(b) - Math.cos(a)), '#a02c0c', dark); }
}

/** Ohnivá priepasť: aréna z chladnúcej lávy na dne sveta, odkiaľ sa nedá odísť. */
export function priepast(def) {
  const map = new CollisionMap({ bounds: { walk: def.bounds.walk } }), k = new Kit(map, 91), r = rng(1313), [arena, bridge] = def.bounds.walk, R = arena.r;
  { const g = new THREE.CylinderGeometry(R + 1.3, R * 0.55, 11, 84, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.hypot(x, z); if (q > R * 0.5 && y < 5.4) { const v = 0.84 + fbm(x * 0.3 + 50, z * 0.3 + y * 0.3 + 50, 4) * 0.36; p.setX(i, x * v); p.setZ(i, z * v); } } g.computeVertexNormals(); k.add('basalt', g, 0, -5.5, 0, 0, 0, 0, G, dark); }
  const [x0, z0, x1, z1] = bridge.rect; k.box('basalt', 0, -1.6, (z0 + z1) / 2, x1 - x0 + 0.8, 1.585, z1 - z0, G, 0, dark); for (let i = 0; i < 7; i++) { const z = z0 + 3 + i * 2.7; for (const s of [1, -1]) k.add('flag', tube([[s * 3.4, -1.4, z], [s * 4.3, 1.4, z + 0.1], [s * 3.6, 3.6, z], [s * 1.7, 4.9, z - 0.2]], 0.24, 22, 8, 0.75), 0, 0, 0, 0, 0, 0, '#c8b090'); if (i % 3 === 1) k.light(0, 3.4, z, HOT, 1.1, false); }
  k.box('basalt', 0, -1, z1 + 1.6, 9, 9, 3, '#6a5658'); for (let i = 0; i < 9; i++) k.rock((i - 4) * 1.15, 0.2 + (i % 3) * 1.4, z1 + 0.3, 1.1 + r() * 0.5, { mat: 'basalt', solid: false, color: '#7a6466' });
  // žeravé trhliny, ktoré sa zbiehajú k trónu
  const seam = (x, z, a, L, w) => { let X = x, Z = z, A = a; for (let i = 0; i < L; i++) { const l = 1.1 + r() * 0.8, nx = X + Math.sin(A) * l, nz = Z + Math.cos(A) * l; if (Math.hypot(nx, nz) > R - 0.8) return; k.add('glow', new THREE.PlaneGeometry(w * (1 - i / L * 0.7), l * 1.08), (X + nx) / 2, 0.022, (Z + nz) / 2, -Math.PI / 2, 0, A, r() < 0.4 ? '#ff8a30' : '#e0480f', dark); if (i > 1 && r() < 0.22) seam(nx, nz, A + (r() < 0.5 ? 0.9 : -0.9), L * 0.5, w * 0.6); X = nx; Z = nz; A += (r() - 0.5) * 0.9; } };
  for (let i = 0; i < 15; i++) seam(Math.sin(i / 15 * TAU) * 3.4, Math.cos(i / 15 * TAU) * 3.4, i / 15 * TAU, 15, 0.26); for (const [q, w] of [[3.2, 0.2], [R - 1.2, 0.3]]) k.add('glow', new THREE.RingGeometry(q, q + w, 96), 0, 0.024, 0, -Math.PI / 2, 0, 0, '#ff5a1a', dark);
  // zuby arény, kopy lebiek a padlí hrdinovia
  for (let i = 0; i < 26; i++) { const a = (i + 0.5) / 26 * TAU, x = Math.sin(a) * (R - 0.2), z = Math.cos(a) * (R - 0.2); if (z > 0 && Math.abs(x) < 5) continue; const h = 4 + noise(i * 3.1, 7) * 7; horn(k, [[x, -1, z], [x * 1.03, h * 0.4, z * 1.03], [x * 0.98, h * 0.75, z * 0.98], [x * 0.88, h, z * 0.88]], 0.75 + r() * 0.35, '#3a2a2a'); k.solid(x, z, 0.8, 5); if (i % 4 === 1) k.light(x * 0.93, 1.6, z * 0.93, HOT, 1.8); }
  for (let i = 0; i < 13; i++) { const a = 0.5 + i / 13 * (TAU - 1), q = R - 3.2 - r() * 1.6; pile(k, Math.sin(a) * q, Math.cos(a) * q, 9 + Math.floor(r() * 9), 1.1 + r() * 0.5, r); } for (let i = 0; i < 9; i++) { const a = 0.7 + i / 9 * (TAU - 1.4), q = R - 5 - r() * 3; fallen(k, Math.sin(a) * q, Math.cos(a) * q, a + Math.PI + (r() - 0.5), r); }
  // trón z lebky draka
  k.at(0, 0, -R + 2.2, 0, () => { k.box('basalt', 0, 0, 0, 9, 1.1, 4.4, '#5a484a'); k.box('basalt', 0, 1.1, -0.6, 6.4, 0.9, 3, '#5a484a'); skull(k, 0, 3.4, -0.8, 20, 0, 0.1, '#8a7060'); for (const s of [1, -1]) { k.add('glow', new THREE.SphereGeometry(0.62, 14, 10), s * 0.94, 6.3, 1.2, 0, 0, 0, '#ff6a1c', dark); horn(k, [[s * 1.9, 6.6, -0.8], [s * 4.4, 7.6, -0.8], [s * 6.2, 10.4, 0.2], [s * 5.6, 13.4, 1.6]], 0.62, '#2a1c1a'); chainUp(k, s * 5.2, 9, -1, 40, 1.8); } k.solidBox(0, 0, 4.6, 2.3, 5); k.light(0, 4.6, 3.6, HOT, 3, false); });
  for (let i = 0; i < 10; i++) { const a = r() * TAU, q = R * (0.75 + r() * 0.5); chainUp(k, Math.sin(a) * q, 7 + r() * 5, Math.cos(a) * q, 70, 1.4); }
  // jaskyňa a lávopády
  const dome = new THREE.SphereGeometry(1, 80, 40, 0, TAU, 0, 1.8), p = dome.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.76 + fbm(x * 3.4 + 70, z * 3.4 + y * 3 + 70, 5) * 0.55; p.setXYZ(i, x * 76 * q, y * 54 * q - 6, z * 84 * q); } dome.computeVertexNormals(); { const n = dome.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); dome.index.array.reverse(); } k.add('basalt', dome, 0, 0, 0, 0, 0, 0, '#a07c78', dark);
  for (let i = 0; i < 60; i++) { const a = r() * TAU, d = 38 + r() * 16, up = r() < 0.45, h = 8 + r() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 0 && Math.abs(x) < 9) continue; const g = new THREE.ConeGeometry(1.2 + r() * 2.8, h, 9, 5), P = g.attributes.position; for (let j = 0; j < P.count; j++) P.setX(j, P.getX(j) + (noise(P.getY(j) + i * 7, j) - 0.5) * 0.8); g.computeVertexNormals(); k.add('basalt', g, x, up ? h / 2 - 7 : 34 - h / 2, z, up ? 0 : Math.PI, 0, 0, ASH); }
  const lava = liquid(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), 'lava'); lava.position.y = -4.6;
  const falls = []; for (const [a, w] of [[2.2, 5], [-2.3, 6.5], [1.1, 4], [-1.2, 4.5], [3.0, 7]]) { const f = lavafall(w, 46); f.position.set(Math.sin(a) * 50, 16, Math.cos(a) * 50); f.rotation.y = a + Math.PI; falls.push(f); }
  return { map, kit: k, meshes: [lava, ...falls], embers: '#ff6a20' };
}
/** Prúd lávy padajúci po stene; textúra tečie podľa rovnakého času ako hladina. */
function lavafall(w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uT: wind }, vertexShader: 'varying vec2 vU; void main(){vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vU; uniform float uT; float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){ float q=n(vec2(vU.x*9.,vU.y*7.+uT*1.6))*.6+n(vec2(vU.x*22.,vU.y*15.+uT*2.6))*.4; float e=smoothstep(.0,.22,vU.x+q*.12-.06)*smoothstep(.0,.22,1.-vU.x+q*.12-.06); vec3 c=mix(vec3(.55,.08,.01),vec3(1.9,.75,.14),smoothstep(.3,.75,q)); gl_FragColor=vec4(c,e); }` }));
}
