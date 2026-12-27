import { dist2 } from '../core/math.js';
import { Kit } from '../world/kit.js';

/** Žobrák Ištvan: tacká sa pred krčmou a na zemi má klobúk, do ktorého sa dá hodiť minca. Nič za ňu nesľubuje. */
export class Beggar {
  constructor(game) { this.g = game; }
  get cfg() { return this.g.data.life.zobrak; }
  enter(zone) {
    this.clear(); if (zone !== 'mesto') return; const g = this.g, [x, z] = this.cfg.klobuk, k = new Kit({ add() {} }, 2); k.cyl('flag', 0, 0.015, 0, 0.25, 0.25, 0.02, '#5a4a38', 20); k.cyl('flag', 0, 0.02, 0, 0.125, 0.15, 0.13, '#6a5842', 18); k.cyl('flag', 0, 0.146, 0, 0.125, 0.125, 0.006, '#2a2018', 18); for (let i = 0; i < 3; i++) k.cyl('metal', Math.sin(i * 2.1) * 0.05, 0.15, Math.cos(i * 2.1) * 0.05, 0.026, 0.026, 0.008, '#d8a840', 10);
    this.hat = k.finish(g.scene); this.hat.position.set(x, g.zoneMap.heightAt(x, z), z);
  }
  clear() { if (this.hat) { this.g.scene.remove(this.hat); this.hat.traverse((o) => o.geometry?.dispose?.()); this.hat = null; } }
  near(t) { const g = this.g; if (!this.hat || g.fighting || g.thief.night || g.homes.now) return; const [x, z] = this.cfg.klobuk, d = dist2(g.hero.pos, { x, z }); if (d < 1.9) t(d * 0.6, { label: 'Dať mincu do klobúka', go: () => this.give() }); }
  give() {
    const g = this.g; if (g.bag.coins < 1) { g.hud.toast('Vrecko je prázdne', 'Nemáš ani mincu'); return; } g.bag.coins--; const L = this.cfg.minca, n = g.life.minca ?? 0; g.life.minca = n + 1; g.audio.play('coin', this.hat.position, 0.8); g.bus.emit('bark', { ...L[n % L.length] }); g.save();
  }
}
