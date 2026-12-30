import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { SVET } from '../world/svet.js';
import { razcestnikScreen } from '../ui/Razcestnik.js';

const hluche = { add: (c) => c, heightAt: () => 0 };
/** Rázcestníky: v každom kraji otvoreného sveta jeden. Kto k nemu raz došiel, vie sa k nemu od iného rázcestníka vrátiť. Uložené v `life.svet.znacky`. */
export class Razcestnik {
  constructor(game) { this.g = game; this.kde = null; }
  get zname() { const s = (this.g.life.svet ??= {}); return (s.znacky ??= {}); }
  clear() { if (this.mesh) { this.g.scene.remove(this.mesh); this.mesh.traverse((o) => o.geometry?.dispose()); this.mesh = null; } this.kde = null; }
  enter(id) {
    const g = this.g, R = SVET.razcestniky[id]; if (!R) return; const [x, z, yaw] = R, y = g.zoneMap.heightAt(x, z), k = new Kit(hluche, 8), M = new THREE.Group(); k.cyl('wood', 0, -0.3, 0, 0.13, 0.1, 3.4, '#6a4e34', 8); k.cyl('stone', 0, -0.2, 0, 0.62, 0.42, 0.45, '#a8a298', 9); k.add('wood', new THREE.ConeGeometry(0.17, 0.22, 8), 0, 3.2, 0, 0, 0, 0, '#5a4028');
    for (const [h, a, c] of [[2.7, 0.3, '#9a7650'], [2.3, 2.5, '#8a6844'], [1.9, 4.4, '#a88058']]) k.at(0, h, 0, a, () => { const t = new THREE.Shape([[0, -0.14], [1, -0.14], [1.24, 0], [1, 0.14], [0, 0.14]].map(([p, q]) => new THREE.Vector2(p, q))); k.add('wood', new THREE.ExtrudeGeometry(t, { depth: 0.07, bevelEnabled: false }), 0.05, 0, 0.06, 0, 0, 0, c); for (let i = 0; i < 4; i++) k.box('wood', 0.3 + i * 0.17, -0.05, 0.135, 0.09, 0.08, 0.012, '#3a2818'); });
    k.finish(M); M.position.set(x, y, z); M.rotation.y = yaw * Math.PI / 180; g.scene.add(M); g.scene.dispatchEvent({ type: 'pribudlo', root: M }); this.mesh = M; g.zoneMap.add({ x, z, r: 0.45, h: 3 }); this.kde = { x, z, id };
  }
  tick() { const g = this.g, k = this.kde; if (!k || this.zname[k.id] || !g.hero) return; const p = g.hero.pos; if (Math.hypot(p.x - k.x, p.z - k.z) > 5) return; this.zname[k.id] = 1; g.audio.play('pickup'); g.hud.toast('Od každého rázcestníka sa sem odteraz vieš vrátiť.', 'Objavený rázcestník'); g.save(); }
  near(t) { const g = this.g, k = this.kde; if (!k) return; const p = g.hero.pos; t(Math.hypot(p.x - k.x, p.z - k.z) + 0.6, { ride: true, label: 'Rázcestník', go: () => this.otvor() }); }
  get ciele() { return Object.keys(SVET.razcestniky).filter((id) => this.zname[id]); }
  otvor() { const g = this.g; if (this.brani()) return; g.ext.otvor((d) => razcestnikScreen(g, d)); }
  brani() { const g = this.g; if (g.fighting || g.combat.chars.some((c) => c.team === 'enemy' && c.active && c.ai.awake)) { g.hud.toast('Najprv dokonči boj.', 'Teraz nie'); return true; } if (g.thief.night) { g.hud.toast('V noci necestujeme.', 'Teraz nie'); return true; } return false; }
  chod(id) { const g = this.g, [x, z, yaw] = SVET.razcestniky[id], a = yaw * Math.PI / 180; if (!this.zname[id] || this.brani()) return; g.travel(id, [x + Math.sin(a) * 2.2, z + Math.cos(a) * 2.2, yaw]); }
}
