import * as THREE from 'three';
import { Kit } from './kit.js';
import { makeRig } from '../render/models.js';

const dummy = { add() {} };
/** Interaktívne predmety. `use()` prehrá vizuálnu zmenu po použití. */
const MAKE = {
  crate: (k) => { k.crate(0, 0, 0.75); k.box('flag', 0, 0.75, 0, 0.5, 0.18, 0.4, '#c8a868', 0.4); k.box('metal', 0, 0.3, 0.4, 0.2, 0.2, 0.05, '#d8b050'); },
  herb: (k) => { for (let i = 0; i < 9; i++) { const a = i * 0.7; k.add('flag', new THREE.ConeGeometry(0.05, 0.55, 4), Math.sin(a) * 0.12, 0.25, Math.cos(a) * 0.12, Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4, '#4a8a3a'); if (i % 2) k.add('glow', new THREE.IcosahedronGeometry(0.06, 1), Math.sin(a) * 0.24, 0.52, Math.cos(a) * 0.24, 0, 0, 0, '#ff7a9a'); } },
  moonstone: (k) => { k.rock(0, 0, 0, 0.6, { solid: false, flat: 0.5 }); k.add('glow', new THREE.OctahedronGeometry(0.26).scale(0.8, 1.7, 0.8), 0, 0.95, 0, 0, 0, 0, '#a8e8ff'); for (let i = 0; i < 3; i++) k.add('glow', new THREE.OctahedronGeometry(0.09).scale(0.8, 1.8, 0.8), Math.sin(i * 2.1) * 0.4, 0.4, Math.cos(i * 2.1) * 0.4, 0.3, 0, 0.2, '#6ab8e8'); },
  brazier: (k) => { k.box('stone', 0, 0, 0, 1.3, 0.5, 1.3, '#d8d0cc'); k.cyl('metal', 0, 0.5, 0, 0.16, 0.7, 0.8, '#3c3634', 12); for (let i = 0; i < 5; i++) k.add('wood', new THREE.CylinderGeometry(0.06, 0.07, 0.9, 6), 0, 1.35, 0, 1.2, i * 1.25, 0, '#5a3a24'); },
  seal: (k) => { k.cyl('stone', 0, 0, 0, 0.4, 0.32, 0.95, '#d8d0cc', 10); k.add('glow', new THREE.CylinderGeometry(0.24, 0.24, 0.07, 18, 1, false, 0, 2.1), 0, 1.25, 0, 1.2, 0, 0, '#ffc050'); },
  raven: (k) => { k.box('wood', 0, 0, 0, 0.12, 1.4, 0.12, '#6a4c30'); k.box('wood', 0, 1.4, 0, 0.7, 0.05, 0.7, '#6a4c30'); for (let i = 0; i < 10; i++) { const a = i * 0.628; k.box('metal', Math.sin(a) * 0.3, 1.4, Math.cos(a) * 0.3, 0.025, 0.7, 0.025, '#8a8478'); } k.cyl('metal', 0, 2.1, 0, 0.32, 0.03, 0.25, '#8a8478', 10); },
  cage: (k) => { k.box('wood', 0, 0, 0, 2.2, 0.16, 2.2, '#6a4c30'); k.box('wood', 0, 2.4, 0, 2.3, 0.16, 2.3, '#6a4c30'); for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const t = -1 + i / 3; k.box('metal', t, 0.1, s, 0.06, 2.3, 0.06, '#6a6460'); k.box('metal', s, 0.1, t, 0.06, 2.3, 0.06, '#6a6460'); } },
};
function bird() { const m = new THREE.MeshStandardMaterial({ color: '#14141c', roughness: 0.5, side: THREE.DoubleSide }), g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8).scale(0.8, 0.8, 1.7), m)); const h = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), m); h.position.set(0, 0.07, 0.2); g.add(h); g.w = [1, -1].map((s) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2).translate(s * 0.21, 0, 0).rotateX(-Math.PI / 2), m); g.add(q); return q; }); return g; }

export function makeProp(def, map, scene, lights) {
  const k = new Kit(dummy, def.pos[0] * 13 + 7); MAKE[def.kind](k); const g = k.finish(scene), y = map.heightAt(...def.pos); g.position.set(def.pos[0], y, def.pos[1]); const prop = { ...def, group: g, used: false, x: def.pos[0], z: def.pos[1], h: def.kind === 'cage' ? 3.2 : 2 };
  if (def.kind === 'cage') { prop.col = map.add({ x: prop.x, z: prop.z, hx: 1.1, hz: 1.1, rot: 0, h: 2.5 }); prop.rig = makeRig(def.pos[1] > 4 ? 'mestanka' : 'mestan'); prop.rig.group.rotation.y = -Math.PI / 2; g.add(prop.rig.group); prop.rig.group.position.y = 0.16; }
  if (def.kind === 'brazier') prop.col = map.add({ x: prop.x, z: prop.z, r: 0.8, h: 1.2 }); if (def.kind === 'raven') { prop.bird = bird(); prop.bird.position.y = 1.62; g.add(prop.bird); }
  prop.use = (instant) => { prop.used = true; if (['crate', 'herb', 'moonstone', 'seal'].includes(def.kind)) g.visible = false; if (def.kind === 'cage') { map.removeStatic(prop.col); if (instant) g.visible = false; else prop.t = 0; } if (def.kind === 'brazier') lights.push({ pos: new THREE.Vector3(prop.x, y + 1.7, prop.z), color: '#ff7a30', power: 3, flame: true, big: 3 }); if (def.kind === 'raven') { if (instant) prop.bird.visible = false; else prop.t = 0; } };
  prop.update = (dt, time) => { if (def.kind === 'moonstone' || def.kind === 'seal') g.rotation.y += dt * 0.6; if (prop.t !== undefined) { prop.t += dt; if (prop.bird) { prop.bird.position.set(Math.sin(prop.t * 1.4) * prop.t * 1.5, 1.6 + prop.t * 2.6, prop.t * 2.5); prop.bird.w.forEach((w, i) => { w.rotation.z = Math.sin(time * 22) * 0.9 * (i ? -1 : 1); }); if (prop.t > 8) prop.bird.visible = false; } else if (prop.rig) { prop.rig.group.position.x = -Math.min(prop.t * 1.6, 60); if (prop.t > 14) prop.rig.group.visible = false; } } };
  prop.remove = () => { scene.remove(g); g.traverse((o) => o.geometry?.dispose?.()); }; return prop;
}
export function makeBarrier(def, map, scene) {
  const y = map.heightAt(def.pos[0], def.pos[1]), g = new THREE.Group(); g.position.set(def.pos[0], y, def.pos[1]);
  if (def.kind === 'gate') { const k = new Kit(dummy, 4); k.box('wood', 0, 0, 0, def.hx * 2, 5.6, 0.3, '#6a4a30'); for (let i = 0; i < 4; i++) for (const s of [1, -1]) k.box('metal', 0, 0.6 + i * 1.4, s * 0.17, def.hx * 2, 0.22, 0.05, '#4a4442'); for (const s of [1, -1]) k.add('metal', new THREE.TorusGeometry(0.2, 0.04, 6, 16), s * 0.5, 2.2, 0.22, 0, 0, 0, '#c8a050'); g.add(k.finish(scene)); }
  else { const m = new THREE.Mesh(new THREE.PlaneGeometry(def.hx * 2, 7, 1, 1).translate(0, 3, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 vP; void main(){vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vP; uniform float uT; void main(){ vec2 p=vP*1.1; float w=sin(p.x*1.7+sin(p.y*1.3+uT)*1.6+uT*.6)*sin(p.y*1.9-uT*1.1+sin(p.x*1.1)*1.4); float l=pow(1.-abs(w),7.); float f=smoothstep(6.5,1.,vP.y); gl_FragColor=vec4(vec3(.62,.2,1.)*(l*.75+.1)*f,1.); }' })); g.add(m); g.pulse = m; }
  scene.add(g); const col = map.add({ x: def.pos[0], z: def.pos[1], hx: def.hx, hz: 0.35, rot: 0, h: 7 }); return { ...def, group: g, open() { map.removeStatic(col); this.opening = 0; }, remove() { scene.remove(g); } };
}
