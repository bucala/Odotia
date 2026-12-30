/** Rozhovory na ceste po Alwinovej hrobke. Podľa voľby hráča Belle občas prizná neistotu, alebo jej sebavedomie rastie. Mussuh sa popri tom od začiatku rozpráva s Pirri o svojom pôvode. */
export class Road {
  constructor(game) { this.g = game; this.t = null; this.m = null; }
  get set() { const C = this.g.data.life.cesta, F = this.g.flags; return F.belle_tvrda ? C.belle_tvrda : F.belle_verime ? C.belle_verime : null; }
  get free() { const g = this.g; return !g.fighting && !g.boss && !g.hud.speaking && !g.yeti.angry && !g.wedding.here && !g.thief?.night && !['priepast', 'ticho', 'hviezdy', 'kaplnka', 'vyhna', 'arena', 'pristav', 'hrbol', 'rad', 'pyramida', 'chodba', 'tunel', 'ostrov', 'jaskyna'].includes(g.zone.id); }
  /** Témy pribúdajú s každou splnenou úlohou o pôvode. */
  get roots() { const C = this.g.data.life.cesta.mussuh, S = this.g.quests?.side ?? {}; return [...C.start, ...['x_koliska', 'x_stoly', 'x_mlyn'].flatMap((q) => (S[q]?.state === 'done' ? C[q] : []))]; }
  /** Vypovie prvý rozhovor, ktorý ešte nezaznel; keď zazneli všetky, idú dokola. */
  mine(dt) {
    const g = this.g, C = g.data.life.cesta.mussuh; if (g.hero?.id !== 'mussuh') return; this.m ??= C.prvy; if ((this.m -= dt) > 0 || this.calm < 5 || (this.t ?? 99) < 8) return; const L = this.roots, said = (g.life.cesta_m ??= []); let l = L.find((x) => !said.includes(x[0].text)); if (!l) { said.length = 0; l = L[0]; }
    said.push(l[0].text); this.m = C.dalsi[0] + Math.random() * (C.dalsi[1] - C.dalsi[0]); this.t = Math.max(this.t ?? 0, 25); for (const q of l) g.bus.emit('bark', { ...q });
  }
  /** Čas beží iba v pokoji, takže rozhovor nikdy neskočí do boja ani do reči iného. */
  tick(dt) {
    const L = this.set, C = this.g.data.life.cesta; if (!this.free) { this.calm = 0; return; } this.calm = (this.calm ?? 0) + dt; this.mine(dt); if (!L) return; this.t ??= C.prvy; if ((this.t -= dt) > 0 || this.calm < 5) return;
    const g = this.g, n = g.life.cesta ?? 0; g.life.cesta = n + 1; this.t = C.dalsi[0] + Math.random() * (C.dalsi[1] - C.dalsi[0]); for (const l of L[n % L.length]) g.bus.emit('bark', { ...l });
  }
}
