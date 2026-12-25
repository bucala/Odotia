/** Tempo snímok: sleduje frekvenciu displeja, drží cieľ 60, 90 alebo 120 snímok za sekundu a posúdi, či ho zariadenie stíha. */
const RATES = [60, 72, 75, 90, 100, 120, 144, 165, 240];
export const FPS = [60, 90, 120];
export const PROBE = 10, SKIP = 3;
const snap = (ms) => { const f = 1000 / ms; return f < 55 ? 60 : RATES.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a)); };
const at = (l, k) => [...l].sort((a, b) => a - b)[Math.floor(l.length * k)];

export class Tempo {
  constructor(want = 'auto', cap = 120) { this.hz = 60; this.want = want; this.cap = cap; this.hold = 0; this.raws = []; this.low = 0; this.err = 0; this.clear(); }
  /** Cieľ: automaticky to, čo zvládne displej aj zariadenie, inak voľba hráča. `hold` je najvyššie rovnomerné tempo, ktoré preťažené zariadenie udrží. */
  get goal() { const g = Math.min(this.hz, this.want === 'auto' ? Math.min(120, this.cap) : this.want); return this.hold ? Math.min(g, this.hold) : g; }
  /** Každý koľký obraz displeja sa kreslí. Pomer je celé číslo, aby mala každá snímka rovnakú dĺžku. */
  get every() { return Math.max(1, Math.floor(this.hz / this.goal + 0.1)); }
  get real() { return Math.round(this.hz / this.every); }
  /** Rozhoduje čas, nie počítadlo: keď systém displej sám spomalí, hra nespadne na polovicu. */
  due(since) { return since >= (this.every - 0.5) * (1000 / this.hz); }
  /** Surový interval obrazu. Front grafického čipu je krátky, preto aj v preťaženej hre časť intervalov ukazuje skutočný displej. Spomalenie sa uzná až po štyroch meraniach za sebou. */
  raw(ms) { const r = this.raws; if (ms > 0 && ms < 100) r.push(ms); if (r.length < 24) return; const f = snap(at(r, 0.3)); r.length = 0; this.low = f < this.hz ? this.low + 1 : 0; if (f > this.hz || this.low > 3) { this.hz = f; this.low = 0; this.clear(); } }
  /** Výsledok merania pred načítaním hry; prvé intervaly ešte dobiehajú prácu. */
  probed(list) { const l = list.slice(SKIP); if (l.length) this.hz = snap(at(l, 0.5)); this.raws.length = 0; }
  /** Dĺžka kroku hry. Obraz sa mení iba v taktoch displeja, preto je krok ich celým násobkom a odchýlka časovačov sa len prenáša ďalej. */
  pace(ms) { const p = 1000 / this.hz, k = Math.max(1, Math.round((ms + this.err) / p)), dt = Math.min(100, k * p); this.err = Math.max(-p, Math.min(p, this.err + ms - dt)); return dt; }
  clear(wait = 0) { this.win = { t: -wait, n: 0, s: 0 }; this.bad = 0; }
  slow(avg) { return avg > (1000 / this.goal) * 1.18; }
  /** Vráti priemer snímky, keď zariadenie cieľ dlhšie nestíha, inak 0. Ojedinelé zaseknutie úsudok neskreslí. */
  judge(ms) {
    const w = this.win, b = 1000 / this.goal; w.t += ms; if (w.t <= 0) return 0; w.n++; w.s += Math.min(ms, b * 4); if (w.t < 1200) return 0;
    const avg = w.s / w.n, bad = this.slow(avg) ? this.bad + (avg > b * 1.6 ? 2 : 1) : 0; this.clear(); this.bad = bad; if (bad < 2) return 0; this.bad = 0; return avg;
  }
  /** Radšej rovnomerných 40 alebo 30 než striedanie krátkych a dlhých snímok. */
  settle(avg) { const p = 1000 / this.hz, k = Math.max(this.every + 1, Math.ceil(avg / p - 0.2)); if (this.hz / k < 24) return false; this.hold = this.hz / k; this.clear(600); return true; }
}

/** Zábrana pred zahltením grafického čipu: dokým nedokončil predposlednú snímku, ďalšia sa nezačne. Bez nej prehliadač nazbiera niekoľko snímok a potom celý zastane. */
export class Gate {
  constructor(gl, depth = 2) { this.gl = gl; this.depth = depth; this.q = []; }
  mark() { const g = this.gl, s = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (s) { g.flush(); this.q.push({ s, t: performance.now() }); } }
  open() { const g = this.gl, q = this.q; while (q.length && (g.getSyncParameter(q[0].s, g.SYNC_STATUS) === g.SIGNALED || performance.now() - q[0].t > 400)) g.deleteSync(q.shift().s); return q.length < this.depth; }
}
