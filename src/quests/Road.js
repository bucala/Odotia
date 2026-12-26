/** Rozhovory na ceste po Alwinovej hrobke. Podľa voľby hráča Belle občas prizná neistotu, alebo jej sebavedomie rastie. */
export class Road {
  constructor(game) { this.g = game; this.t = null; }
  get set() { const C = this.g.data.life.cesta, F = this.g.flags; return F.belle_tvrda ? C.belle_tvrda : F.belle_verime ? C.belle_verime : null; }
  get free() { const g = this.g; return !g.fighting && !g.boss && !g.hud.speaking && !g.yeti.angry && !g.wedding.here && !g.thief?.night && !['priepast', 'ticho'].includes(g.zone.id); }
  /** Čas beží iba v pokoji, takže rozhovor nikdy neskočí do boja ani do reči iného. */
  tick(dt) {
    const L = this.set, C = this.g.data.life.cesta; if (!L || !this.free) { this.calm = 0; return; } this.t ??= C.prvy; this.calm = (this.calm ?? 0) + dt; if ((this.t -= dt) > 0 || this.calm < 5) return;
    const g = this.g, n = g.life.cesta ?? 0; g.life.cesta = n + 1; this.t = C.dalsi[0] + Math.random() * (C.dalsi[1] - C.dalsi[0]); for (const l of L[n % L.length]) g.bus.emit('bark', { ...l });
  }
}
