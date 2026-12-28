import * as THREE from 'three';
import { yawTo } from '../core/math.js';

const P = new THREE.Vector3(), L = new THREE.Vector3(), DLZKA = 3.4;
/** Krátky filmový záber na bossa, keď sa s ním začne boj. Hra na chvíľu zastane, záber sa dá preskočiť a každý boss ho má v jednej hre raz. */
export class Film {
  constructor(game) { this.g = game; this.on = null; this.eye = { pos: P, look: L }; this.el = document.createElement('div'); this.el.id = 'film'; this.el.hidden = true; this.el.innerHTML = '<i></i><div><strong></strong><span></span></div><i></i>'; document.body.append(this.el); this.el.addEventListener('pointerdown', () => this.koniec()); game.input.on('key', (k) => { if (this.on && this.on.t > 0.4 && ['Space', 'Enter', 'Escape', 'KeyE', 'KeyP'].includes(k)) setTimeout(() => this.koniec()); }); }
  bind(b) { b.on('boss:engaged', ({ char }) => this.zacni(char)); }
  zacni(c) {
    const g = this.g, V = (g.life.film ??= {}); if (this.on || V[c.id] || g.state !== 'play' || !c.active || g.bench || g.look.shake === 0 || g.dialogue.active) return; V[c.id] = 1; const yaw = yawTo(c.pos, g.hero.pos), s = c.scale ?? 1, a = g.freeAngle(c, yaw, 3.4 * s); this.on = { c, t: 0, yaw: yaw + a, s }; g.hud.show(false); this.el.querySelector('strong').textContent = c.def.name ?? g.nameOf(c.id); this.el.querySelector('span').textContent = c.def.title ?? ''; this.el.hidden = false; document.body.classList.add('film'); g.snapCam = true; g.audio.play('roar', c.pos, 0.7); if (!c.anim) c.anim = { name: 'raise', t: 0, dur: 1.8, windup: 0.4 }; c.vy = c.yaw = yaw; 
  }
  koniec() { const g = this.g; if (!this.on) return; this.on = null; this.el.hidden = true; document.body.classList.remove('film'); document.body.classList.remove('film'); g.hud.show(true); g.snapCam = true; }
  clear() { if (this.on) { this.on = null; this.el.hidden = true; document.body.classList.remove('film'); } }
  /** Beží namiesto kroku hry: kamera krúži okolo bossa, ostatné stojí. */
  obraz(dt) {
    const g = this.g, F = this.on; if (!F) return false; if (!F.c.active || g.dialogue.active) { this.koniec(); return false; } F.t += dt; const k = F.t / DLZKA, u = 1 - (1 - Math.min(1, k)) ** 2, c = F.c, s = F.s, a = F.yaw - 0.55 + u * 0.5, r = (4.6 - u * 1.9) * s, y = c.pos.y + (c.def.lift ?? 0); P.set(c.pos.x + Math.sin(a) * r, y + (0.5 + u * 0.75) * s, c.pos.z + Math.cos(a) * r); P.y = Math.max(P.y, g.zoneMap.heightAt(P.x, P.z) + 0.3); L.set(c.pos.x, y + 1.35 * s, c.pos.z); if (c.anim) c.anim.t = Math.min(c.anim.dur * 0.98, c.anim.t + dt); g.time += dt; if (k >= 1) this.koniec(); return true;
  }
}
