import * as THREE from 'three';
import { angDiff, dist2, yawTo } from '../core/math.js';
import { Kit } from '../world/kit.js';
import { dvere, kotuc, socha, vec, zavoj, znak } from '../world/ostrovne.js';
import { animateHuman } from './anim.js';
import { makeRig } from './models.js';

const nic = { add() {} }, DALEKO = 46;
/** Opica mimo boja: chodí, hľadí na hrdinu a dá sa schovať. */
class Opicka {
  constructor(g, model, [x, z], yaw) { this.g = g; this.rig = makeRig(model); this.pos = new THREE.Vector3(x, 0, z); this.yaw = this.yaw0 = yaw; this.v = 0; this.stoji = 0; this.faza = 0; this.je = true; this.rig.group.scale.setScalar(0.72); g.scene.add(this.rig.group); g.zoneMap.ground(this.pos); this.telo = { id: 'opica', name: 'Opica', pos: this.pos, scale: 0.72, def: { model }, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null, uid: -20 - x, yaw }; this.o = { speed: 0, idle: 0, guard: false, pose: undefined, talk: false }; }
  get videt() { return this.rig.group.visible; }
  zrus() { this.g.scene.remove(this.rig.group); this.rig.dispose(); }
  skry() { this.je = false; this.v = 0; }
  ukaz(x, z) { this.je = true; this.pos.set(x, 0, z); this.g.zoneMap.ground(this.pos); }
  chod(kam, v, dt) { const p = this.pos, x = p.x, z = p.z; this.yaw += angDiff(this.yaw, yawTo(p, kam)) * (1 - Math.exp(-9 * dt)); p.x += Math.sin(this.yaw) * v * dt; p.z += Math.cos(this.yaw) * v * dt; this.g.zoneMap.resolve(p, 0.3); this.g.zoneMap.ground(p); this.v = Math.hypot(p.x - x, p.z - z) / Math.max(dt, 1e-3); this.stoji = this.v < v * 0.35 ? this.stoji + dt : 0; }
  /** Pohol ju niekto iný: dopočíta otočenie a rýchlosť. */
  krok(x, z, dt) { const p = this.pos, dx = p.x - x, dz = p.z - z; this.v = Math.hypot(dx, dz) / Math.max(dt, 1e-3); if (this.v > 0.3) this.yaw += angDiff(this.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-9 * dt)); this.g.zoneMap.ground(p); }
  domov(x, z, dt) { const p = this.pos, d = Math.hypot(p.x - x, p.z - z); if (d < 0.3) { this.v = 0; return; } const a = p.x, b = p.z, k = Math.min(1, 5 * dt / d); p.x += (x - p.x) * k; p.z += (z - p.z) * k; this.krok(a, b, dt); }
  view(dt, g) {
    const G = this.rig.group, h = g.hero.pos, d = dist2(this.pos, h); G.visible = this.je && d < DALEKO; if (!G.visible) return; if (this.v < 0.2) this.yaw += angDiff(this.yaw, d < 7 ? yawTo(this.pos, h) : this.yaw0) * (1 - Math.exp(-4 * dt)); G.position.copy(this.pos); if (this.tanec) G.position.y += Math.abs(Math.sin(g.time * 4.2 + this.faza)) * 0.16; G.rotation.y = this.yaw + (this.tanec ? Math.sin(g.time * 2.1 + this.faza) * 0.35 : 0); this.telo.yaw = this.yaw; this.o.speed = g.dialogue.active ? 0 : this.v; this.o.idle = this.v > 0.2 ? 0 : 6; animateHuman(this.rig, this.telo, dt, this.o);
  }
}
/** Čo Opičí ostrov kreslí; pravidlá sú v `src/quests/Ostrov.js`. */
export const OPICKY = {
  socha, znak, zavoj, dvere, kotuc, vec, opica: (g, m, p, y) => new Opicka(g, m, p, y),
  obruc(s, i) { const o = new THREE.Mesh(new THREE.TorusGeometry(1.75, i ? 0.06 : 0.11, 10, 48), new THREE.MeshBasicMaterial({ color: i ? '#8ad8e8' : '#ffd84a', transparent: true, opacity: i ? 0.45 : 0.9 })); o.visible = false; s.add(o); return o; },
  podstavec(s) { const k = new Kit(nic, 751); k.cyl('rock', 0, 0, 0, 1.5, 1.35, 0.5, '#9a9480', 28); k.cyl('rock', 0, 0.5, 0, 1.2, 1.1, 0.42, '#b0a890', 28); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.box('rock', Math.sin(a) * 1.4, 0.14, Math.cos(a) * 1.4, 0.24, 0.24, 0.12, '#5e594c', a); } return k.finish(s); },
  plast(s) { const k = new Kit(nic, 752); for (let i = 0; i < 4; i++) k.add('flag', new THREE.SphereGeometry(0.42 - i * 0.035, 26, 12).scale(1.25, 0.16, 0.85), Math.sin(i * 2) * 0.03, 0.06 + i * 0.1, 0, 0.05, i * 0.12, 0, i % 2 ? '#14161c' : '#0a0b0f'); k.add('metal', new THREE.TorusGeometry(0.07, 0.018, 8, 20), 0.1, 0.45, 0.16, 1.3, 0, 0, '#d8c48a'); return k.finish(s); },
};
