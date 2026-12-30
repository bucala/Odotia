import * as THREE from 'three';
import { makeRig } from './models.js';
import { animateBeast } from './anim.js';
import { Telo } from './celong.js';
import { damp } from '../core/math.js';

const K = 1.5, POKOJ = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null }, LET = { speed: 0, idle: 0 }, A = new THREE.Vector3();
/** Čelong nad mestom: v pokoji krúži nad palácom, v súboji telo nasleduje hlavu bojovníka. */
export class CelongLeti {
  constructor(scene) { this.scene = scene; this.rig = makeRig('celong'); this.rig.group.scale.setScalar(K); scene.add(this.rig.group); this.telo = new Telo(scene, K); this.u = Math.random() * 6; this.y = 24; }
  /** Po súboji vzlietne z miesta, kde sklonil hlavu. */
  zober(c) { this.y = c.pos.y + 2 - 4; this.u = Math.atan2(c.pos.x, c.pos.z + 34); this.r = Math.hypot(c.pos.x, c.pos.z + 34); }
  view(dt, g, boj) {
    const G = this.rig.group; let yaw; if (boj?.view) { G.visible = false; const q = boj.view.group; yaw = q.rotation.y; A.set(0, 1, -0.75).multiplyScalar(K).applyAxisAngle(Y, yaw).add(q.position); }
    else { G.visible = true; this.u += dt * 0.2; this.y = damp(this.y, 19 + Math.sin(this.u * 1.7) * 3.5, 0.35, dt); this.r = damp(this.r ?? 27, 27 + Math.sin(this.u * 2.3) * 5, 0.4, dt); G.position.set(Math.sin(this.u) * this.r, this.y, -34 + Math.cos(this.u) * this.r); yaw = this.u + Math.PI / 2; G.rotation.set(-Math.cos(this.u * 1.7) * 0.12, yaw, -0.16, 'YXZ'); animateBeast(this.rig, POKOJ, dt, LET); A.set(0, 1, -0.75).multiplyScalar(K).applyEuler(G.rotation).add(G.position); }
    this.telo.update(A, yaw, Math.min(dt, 0.05));
  }
  dispose() { this.scene.remove(this.rig.group); this.rig.dispose(); this.telo.dispose(); }
}
const Y = new THREE.Vector3(0, 1, 0);
