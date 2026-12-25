import * as THREE from 'three';

const DRESS = { key: 'svadba', weapon: undefined, outfit: { style: 'roba', main: '#e6ddd2', under: '#efe8de', trim: '#e6c46a', flowers: 1 } };
/** Svadba: Belle v bielych šatách, lupene nad uličkou a záverečná oslava, po ktorej príde koniec príbehu. */
export class Wedding {
  constructor(game) { this.g = game; this.clear(); }
  clear() { this.on = false; this.left = 0; this.rain = 0; }
  get here() { return this.g.zone?.id === 'svadba'; }
  /** Vzhľad postavy na svadbe, inak nič. */
  look(c) { return this.here && c.id === 'belle' ? DRESS : undefined; }
  enter() {
    const g = this.g; if (this.here) for (const c of g.party) if (c.view.b.shield) c.view.b.shield.scale.setScalar(0.001); const b = g.party.find((c) => c.id === 'belle'), white = b.view.white; if (white === this.here || (!white && !this.here) || b.form) return;
    g.scene.remove(b.view.group); b.view.dispose(); g.view(b, b.def.model).white = this.here;
  }
  /** Kým traja tancujú, dvojica stojí pri oltári. */
  pose(c) { const p = this.g.romance.other; return c === p || c === this.g.hero ? undefined : 'dance'; }
  /** Oslava: hostia tancujú, zvonia zvony a prší kvetmi. */
  party() { const g = this.g; this.on = true; this.left = 15; this.bell = 0; this.kiss = 5; g.input.setEnabled(false); g.hud.show(false); for (const [i, n] of g.npcs.entries()) if (n.id !== 'smilenus' && n.id !== 'elina') n.pose = i % 3 ? 'dance' : 'clap'; g.audio.play('levelup'); g.hud.toast('Nech žijú!', 'Kráľovská svadba'); g.bus.emit('bark', { who: 'pirri', text: 'A teraz sa tancuje! A ja idem strážiť tortu. Zblízka.' }); }
  tick(dt) {
    if (!this.here) return; const g = this.g, h = g.hero.pos, R = Math.random, P = (n, r) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r; g.fx.particle(h.x + Math.cos(a) * d, h.y + 5 + R() * 2.5, h.z + Math.sin(a) * d, (R() - 0.5) * 0.9, -0.95 - R() * 0.4, (R() - 0.5) * 0.9, ['#ff7a98', '#ffd8e0', '#ffffff', '#ffc860'][Math.floor(R() * 4)], 0.075 + R() * 0.05, 6, 0, 0.02, 0, 0.8); } };
    if ((this.rain -= dt) <= 0) { this.rain = this.on ? 0.06 : 0.22; P(this.on ? 4 : 2, 10); } if (!this.on) return;
    g.camYaw += dt * 0.22; g.zoom = 6; if ((this.bell -= dt) <= 0) { this.bell = 1.7; g.audio.play('bell', null, 0.7); const a = R() * 6.28, p = new THREE.Vector3(h.x + Math.cos(a) * 7, h.y + 6 + R() * 2, h.z + Math.sin(a) * 7); g.fx.burst(p, ['#ffd060', '#ff7a98', '#8ac8ff'][Math.floor(R() * 3)], 46, { up: 3, speed: 5 }); }
    if ((this.kiss -= dt) <= 0) { this.kiss = 6; g.romance.kiss(); } if ((this.left -= dt) <= 0) { this.on = false; g.finish({ won: true, path: 'svadba' }); }
  }
}
