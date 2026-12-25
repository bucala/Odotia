/** Tempo snímok: zistí frekvenciu displeja, udrží cieľ 60, 90 alebo 120 snímok za sekundu a posúdi, či ho zariadenie stíha. */
const RATES = [60, 72, 75, 90, 100, 120, 144, 165, 240];
export const FPS = [60, 90, 120];
export const PROBE = 10, SKIP = 3;
const snap = (ms) => { const f = 1000 / ms; return f < 55 ? 60 : RATES.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a)); };
const median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

export class Tempo {
  constructor(want = 'auto', cap = 120) { this.hz = 60; this.want = want; this.cap = cap; this.raws = []; this.clear(); }
  /** Cieľ: automaticky to, čo zvládne displej aj zariadenie, inak voľba hráča. Viac než displej nikto nevidí. */
  get goal() { return Math.min(this.hz, this.want === 'auto' ? Math.min(120, this.cap) : this.want); }
  /** Každý koľký obraz displeja sa kreslí. Pomer je celé číslo, aby mala každá snímka rovnakú dĺžku. */
  get every() { return Math.max(1, Math.floor(this.hz / this.goal + 0.1)); }
  get real() { return Math.round(this.hz / this.every); }
  /** Rozhoduje čas, nie počítadlo: keď systém displej sám spomalí, hra nespadne na polovicu. */
  due(since) { return since >= (this.every - 0.5) * (1000 / this.hz); }
  /** Surový interval obrazu. Rýchlejší displej sa spozná hneď, pomalší iba meraním bez kreslenia. */
  raw(ms) { const r = this.raws; if (ms > 0 && ms < 100) r.push(ms); if (r.length < 24) return; const f = snap(median(r)); r.length = 0; if (f > this.hz) { this.hz = f; this.clear(); } }
  /** Výsledok merania s prázdnou grafickou kartou; prvé intervaly ešte dobiehajú prácu. */
  probed(list) { const l = list.slice(SKIP); if (l.length) this.hz = snap(median(l)); this.raws.length = 0; }
  clear(wait = 0) { this.win = { t: -wait, n: 0, s: 0 }; this.bad = 0; }
  slow(avg) { return avg > (1000 / this.goal) * 1.25; }
  /** Vráti priemer snímky, keď zariadenie cieľ dlhšie nestíha, inak 0. Ojedinelé zaseknutie úsudok neskreslí. */
  judge(ms) {
    const w = this.win, b = 1000 / this.goal; w.t += ms; if (w.t <= 0) return 0; w.n++; w.s += Math.min(ms, b * 4); if (w.t < 2500) return 0;
    const avg = w.s / w.n, bad = this.slow(avg) ? this.bad + (avg > b * 1.9 ? 2 : 1) : 0; this.clear(); this.bad = bad; if (bad < 2) return 0; this.bad = 0; return avg;
  }
}
