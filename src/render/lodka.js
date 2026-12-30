import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { lodka } from '../world/ostrov.js';
import { animateHuman } from './anim.js';
import { makeRig } from './models.js';

/** Kvakova loďka s dvoma veslami; na ostrove v nej sedí aj sám prievozník. */
export function kvakovaLodka(scene, kvak) {
  const g = new THREE.Group(), k = new Kit({ add() {} }, 815); k.solidBox = () => {}; lodka(k, 0, 0, 0, 0, '#8ab070'); for (const s of [1, -1]) k.box('wood', 0, 0.52, s * 2.27, 0.26, 0.62, 0.14, '#7a9a60'); k.box('wood', 0, 0.2, 0, 1, 0.05, 2.3, '#b89a70'); k.box('wood', 0, 0.56, 1.5, 1.1, 0.06, 0.3, '#8a7256'); k.cyl('wood', 0, 0.5, 2.05, 0.03, 0.03, 1.5, '#6a5038', 6); k.add('glow', new THREE.SphereGeometry(0.11, 10, 8), 0, 2.02, 2.05, 0, 0, 0, '#ffd080'); g.add(k.finish(scene));
  const vesla = [1, -1].map((s) => { const v = new THREE.Group(), q = new Kit({ add() {} }, 816); q.add('wood', new THREE.CylinderGeometry(0.03, 0.035, 2.5, 7).rotateZ(Math.PI / 2), s * 0.85, 0, 0, 0, 0, 0, '#a88a60'); q.box('wood', s * 2.2, -0.03, 0, 0.62, 0.05, 0.2, '#a88a60'); v.add(q.finish(scene)); v.position.set(s * 0.55, 0.92, -1.05); v.rotation.z = -s * 0.32; g.add(v); return [v, s]; });
  let rig = null, telo, o = { speed: 0, idle: 0, pose: 'sit' }; if (kvak) { rig = makeRig('kvak'); rig.group.scale.setScalar(0.62); rig.group.position.set(0, 0.5, -1.55); telo = { id: 'kvak', pos: g.position, scale: 0.62, def: { model: 'kvak' }, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null, uid: -77, yaw: 0 }; g.add(rig.group); }
  scene.add(g); let f = 0;
  return { g, vesluj(v, dt) { f += dt * 2.6 * v; for (const [w, s] of vesla) { w.rotation.y = s * Math.sin(f) * 0.5; w.rotation.z = -s * (0.3 + Math.cos(f) * 0.13 * (v || 0.2)); } if (rig) { animateHuman(rig, telo, dt, o); rig.group.updateWorldMatrix(true, false); } /* poloha loďky musí platiť skôr, než sa rozhoduje, koho kresliť */ }, zrus() { scene.remove(g); rig?.dispose(); g.traverse((m) => m.geometry?.dispose()); } };
}
