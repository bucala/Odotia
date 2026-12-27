import * as THREE from 'three';
import { emptyChair } from './Church.js';

const DRESS = { key: 'svadba', weapon: undefined, outfit: { style: 'roba', main: '#e6ddd2', under: '#efe8de', trim: '#e6c46a', flowers: 1 } };
/** Svadba: Belle v bielych šatách, lupene nad uličkou a záverečná oslava, po ktorej príde koniec príbehu. */
export class Wedding {
  constructor(game) { this.g = game; this.clear(); }
  clear() { this.eye = this.gone = null; this.said = false; this.on = false; this.left = 0; this.rain = 0; if (this.chair) { this.g.scene.remove(this.chair); this.chair.traverse((o) => o.geometry?.dispose?.()); } this.chair = null; this.sad = false; }
  get here() { return this.g.zone?.id === 'svadba'; }
  /** Vzhľad postavy na svadbe, inak nič. */
  look(c) { return this.here && c.id === 'belle' ? DRESS : undefined; }
  enter() {
    const g = this.g; if (this.here && g.flags.vargo_mrtvy) { this.chair = emptyChair(g.scene); this.chair.position.set(4.2, g.zoneMap.heightAt(4.2, -1.5), -1.5); this.chair.rotation.y = -Math.PI / 2; } if (this.here) for (const c of g.party) if (c.view.b.shield) c.view.b.shield.scale.setScalar(0.001); const b = g.party.find((c) => c.id === 'belle'), white = b.view.white; if (white === this.here || (!white && !this.here) || b.form) return;
    g.scene.remove(b.view.group); b.view.dispose(); g.view(b, b.def.model).white = this.here;
  }
  /** Kým traja tancujú, dvojica stojí pri oltári. */
  pose(c) { const p = this.g.romance.other; return c === p || c === this.g.hero ? undefined : 'dance'; }
  /** Oslava: hostia tancujú, zvonia zvony a prší kvetmi. */
  party() { const g = this.g; this.on = true; this.left = 15; this.bell = 0; this.kiss = 5; g.input.setEnabled(false); g.hud.show(false); for (const [i, n] of g.npcs.entries()) if (n.id !== 'smilenus' && n.id !== 'elina' && !g.band.cfg.clenovia[n.id]) n.pose = i % 3 ? 'dance' : 'clap'; g.audio.play('levelup'); g.hud.toast('Nech žijú!', 'Kráľovská svadba'); g.bus.emit('bark', { who: 'pirri', text: 'A teraz sa tancuje! A ja idem strážiť tortu. Zblízka.' }); }
  tick(dt) {
    if (!this.here) return; if (this.chair && !this.sad && !this.g.hud.speaking && Math.hypot(this.g.hero.pos.x - 4.2, this.g.hero.pos.z + 1.5) < 5) { this.sad = true; this.g.bus.emit('bark', { ...this.g.data.life.svadba.stolicka }); } const g = this.g, h = g.hero.pos, R = Math.random, P = (n, r) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r; g.fx.particle(h.x + Math.cos(a) * d, h.y + 5 + R() * 2.5, h.z + Math.sin(a) * d, (R() - 0.5) * 0.9, -0.95 - R() * 0.4, (R() - 0.5) * 0.9, ['#ff7a98', '#ffd8e0', '#ffffff', '#ffc860'][Math.floor(R() * 4)], 0.075 + R() * 0.05, 6, 0, 0.02, 0, 0.8); } };
    if ((this.rain -= dt) <= 0) { this.rain = this.on ? 0.06 : 0.22; P(this.on ? 4 : 2, 10); } if (!this.on) return;
    if (this.gone !== null) return this.leave(dt); g.camYaw += dt * 0.22; g.zoom = 6; if ((this.bell -= dt) <= 0) { this.bell = 1.7; g.audio.play('bell', null, 0.7); const a = R() * 6.28, p = new THREE.Vector3(h.x + Math.cos(a) * 7, h.y + 6 + R() * 2, h.z + Math.sin(a) * 7); g.fx.burst(p, ['#ffd060', '#ff7a98', '#8ac8ff'][Math.floor(R() * 3)], 46, { up: 3, speed: 5 }); }
    if ((this.kiss -= dt) <= 0) { this.kiss = 6; g.romance.kiss(); } if ((this.left -= dt) <= 0) this.gone = 0;
  }
  /** Zvony stíchli: Smilenus sa otočí a odíde. Nikto ho nezastaví, hostia tancujú ďalej. */
  leave(dt) {
    const g = this.g, n = g.npcs.find((x) => x.id === 'smilenus'), t = (this.gone += dt); if (!n || g.hud.barks.length > 1) { if (!n) this.end(); return; }
    if (!this.eye) { this.eye = { pos: new THREE.Vector3(n.pos.x + 3.1, n.pos.y + 1.9, n.pos.z - 4.6), look: new THREE.Vector3() }; g.snapCam = true; } this.eye.look.set(n.pos.x, n.pos.y + 1.35, n.pos.z);
    if (t > 2 && !n.path) { n.path = [[n.pos.x + 1.6, n.pos.z + 60]]; n.speed = 1.15; } if (t > 4.6 && !this.said) { this.said = true; for (const l of g.data.life.odchod) g.bus.emit('bark', { ...l }); }
    if (this.said && t > 7 && ((!g.hud.voice && !g.hud.barks.length) || t > 18)) this.end();
  }
  end() { this.on = false; this.g.finish({ won: true, path: 'svadba' }); }
}
