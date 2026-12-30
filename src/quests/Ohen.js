import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { dist2, yawTo } from '../core/math.js';
import { Z, pokoj, vyber } from './pokoj.js';

const O = Z.ohen;
/** Ohnisko pri ceste v každom kraji. Oddych vylieči družinu a raz za kus príbehu sa pri ňom porozpráva. */
export class Ohen {
  constructor(game) { this.g = game; }
  get bolo() { return (this.g.life.ohne ??= []); }
  enter(id) {
    const at = O.miesta[id]; if (!at) return; const g = this.g, [x, z] = at, k = new Kit(g.zoneMap, 88), y = g.zoneMap.heightAt(x, z);
    k.at(x, 0, z, 0, () => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.rock(Math.sin(a) * 0.72, 0.02, Math.cos(a) * 0.72, 0.2, { solid: false, color: '#8a8480' }); } for (let i = 0; i < 4; i++) k.add('wood', new THREE.CylinderGeometry(0.07, 0.08, 0.95, 7), Math.sin(i * 1.57) * 0.14, 0.24, Math.cos(i * 1.57) * 0.14, 0.95, i * 1.57, 0, '#4a3222'); k.add('glow', new THREE.SphereGeometry(0.2, 12, 8).scale(1, 0.5, 1), 0, 0.12, 0, 0, 0, 0, '#ff7a2c'); for (const a of [0.5, 2.6, 4.7]) k.at(Math.sin(a) * 1.9, 0, Math.cos(a) * 1.9, a, () => k.add('wood', new THREE.CylinderGeometry(0.2, 0.22, 1.5, 10).rotateZ(Math.PI / 2), 0, 0.18, 0, 0, 0, 0, '#6a4c32')); k.solid(0, 0, 0.6, 0.6); });
    this.k = k.finish(g.scene); this.k.position.y = y; this.at = { x, z, y }; this.svetlo = { pos: new THREE.Vector3(x, y + 0.9, z), color: '#ff9040', power: 1.5, intensity: 1.5 }; const L = k.lights[0]; if (L) this.svetlo = L; this.ohen = new THREE.Vector3(x, y + 0.15, z); this.p = 0;
  }
  clear() { if (this.k) { this.g.scene.remove(this.k); this.k.traverse((o) => o.geometry?.dispose()); } this.k = this.at = null; }
  near(t) { const h = this.g.hero.pos; if (!this.at || this.g.fighting) return; const d = dist2(h, this.at); if (d < 3) t(d * 0.6, { label: O.label, go: () => this.sadni() }); }
  view(dt) { if (this.at && dist2(this.g.hero.pos, this.at) < 45 && (this.p += dt) > 0.09) { this.p = 0; this.g.fx.fire(this.ohen, 0.22, 2, '#ff8a3c', { up: 1.3, speed: 0.3, size: 0.5, life: 0.55 }); } }
  sadni() {
    const g = this.g; if (!pokoj(g)) return; const s = vyber(O.rozhovory, g.quests.step, g.flags, this.bolo).at(-1); g.party.forEach((c, i) => { const a = i * 1.571 + 0.5; if (c !== g.hero) { c.pos.set(this.at.x + Math.sin(a) * 1.9, 0, this.at.z + Math.cos(a) * 1.9); g.zoneMap.resolve(c.pos, c.radius); g.zoneMap.ground(c.pos); } c.yaw = c.vy = yawTo(c.pos, this.at); if (c.id !== 'pirri') { c.pose2 = 'turecky'; c.poseT2 = s ? 60 : 4; } }); g.audio.play('ignite', this.ohen, 0.8);
    const koniec = () => { for (const c of g.party) { if (c.active) { c.hp = c.maxHp; c.mana = c.maxMana; } c.poseT2 = Math.min(c.poseT2 ?? 0, 0.6); } g.hero.addBuff('ohen', O.sila.mods, O.sila.time, '#ff9a4a'); g.fx.healing(g.hero.pos.clone(), '#ffb060'); g.hud.toast(O.titul[1], O.titul[0]); g.save(); }; if (!s) { koniec(); return; }
    this.bolo.push(s.id); g.dialogue.play('ohen', koniec, s.slova);
  }
}
