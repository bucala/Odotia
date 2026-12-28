import * as THREE from 'three';
import { dist2, yawTo } from '../core/math.js';
import { roomAt } from '../world/route.js';

/** Šašo Rolnička: raz za čas sa v hrade zjaví pri hrdinovi, žongluje, rozpráva vtipy a zase zmizne. */
export class Jester {
  constructor(game) { this.g = game; this.t = 240 + Math.random() * 240; this.n = null; }
  get cfg() { return this.g.data.life.jester; }
  clear() { this.n = null; if (this.balls) { this.g.scene.remove(this.balls); this.balls = null; } this.t = Math.max(this.t, 150 + Math.random() * 180); }
  /** Vyberie hlášku náhodne, ale nikdy nie jednu z tých, čo zazneli naposledy. Pamätá si to aj uložená hra. */
  ina(key, list) { const L = (this.g.life[key] ??= []), free = list.map((_, i) => i).filter((i) => !L.includes(i)), i = free[Math.floor(Math.random() * free.length)] ?? 0; L.push(i); while (L.length > Math.floor(list.length * 0.7)) L.shift(); return list[i]; }
  tick(dt) {
    const g = this.g, C = this.cfg; if (g.zone.id !== C.zone) return; if (this.n) return this.show(dt); if (g.fighting || g.boss || g.homes.now || g.flags.final) return; if ((this.t -= dt) > 0) return;
    const R = g.zone.def.rooms, h = g.hero.pos, here = roomAt(R, h), at = C.spots.map(([x, z]) => ({ x, z })).filter((p) => roomAt(R, p) === here && dist2(p, h) > 4).sort((a, b) => dist2(a, h) - dist2(b, h))[0]; if (!at || dist2(at, h) > 34) { this.t = 12; return; } this.enter(at);
  }
  enter(at) {
    const g = this.g, C = this.cfg, def = { id: 'sasko', name: 'Šašo Rolnička', model: 'sasko', pos: [at.x, at.z, 0], pose: 'juggle' }; g.zoneMap.resolve(at, 0.5); const n = (this.n = g.addNpc(def, at)); n.yaw = n.yaw0 = yawTo(n.pos, g.hero.pos); n.go = () => this.joke(); this.left = C.stay; this.told = 0; const p = n.pos.clone(); g.fx.vanish(p, '#ffd040'); g.audio.play('rolnicky', p);
    g.life.jokes ??= 0; g.bus.emit('bark', this.ina('ahoj', C.hello)); if (!g.life.cat) { g.life.cat = true; g.bus.emit('bark', C.cat); }
    this.balls = new THREE.Group(); for (const c of ['#e03040', '#f0c030', '#4080e0']) this.balls.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }))); g.scene.add(this.balls);
  }
  joke() { const g = this.g, C = this.cfg, j = this.ina('vtipy', C.jokes), n = this.n; n.talking = true; this.left = Math.max(this.left, 14); g.dialogue.play('vtip', () => { n.talking = false; g.audio.play('rolnicky', n.pos); this.told++; g.save(); }, j); }
  show(dt) {
    const g = this.g, n = this.n; n.pose = this.told % 2 ? 'dance' : 'juggle'; const B = this.balls, s = Math.sin(n.yaw), c = Math.cos(n.yaw); B.visible = n.pose === 'juggle' && n.rig.group.visible;
    // tri loptičky v kaskáde: každá letí oblúkom z ruky do ruky
    this.k = (this.k ?? 0) + dt * 1.45; B.children.forEach((b, i) => { const q = this.k + i * 0.667, u = q % 1, side = Math.floor(q) % 2 ? 1 : -1, x = side * (0.24 - u * 0.48), y = 1.12 + Math.sin(u * Math.PI) * 1.05, z = 0.42; b.position.set(n.pos.x + c * x + s * z, n.pos.y + y, n.pos.z - s * x + c * z); });
    if (dist2(n.pos, g.hero.pos) > 12) this.left -= dt; if ((this.left -= dt) > 0 && !g.boss) return; const C = this.cfg; g.bus.emit('bark', this.ina('zbohom', C.bye)); g.fx.vanish(n.pos.clone(), '#ffd040'); g.audio.play('rolnicky', n.pos); g.dropNpc(n); g.scene.remove(B); this.balls = null; this.n = null; this.t = C.every[0] + Math.random() * (C.every[1] - C.every[0]);
  }
}
