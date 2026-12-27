/** Meranie plynulosti: koľko trvá snímka a či ju brzdí procesor alebo grafická karta. Beží stále, ukáže sa v pauze a nikam sa neposiela. */
const SIZE = 2400, SPAN = 20000, ENOUGH = 90, EACH = 4;

/** Skutočný čas grafickej karty. Vie ho iba časť prehliadačov (najmä Chrome na počítači), inde ostáva odhad z čakania. */
export class GpuClock {
  constructor(gl) { this.gl = gl; this.ext = gl?.getExtension?.('EXT_disjoint_timer_query_webgl2') ?? null; this.q = null; this.busy = false; this.n = 0; }
  begin() { if (!this.ext || this.q || ++this.n % EACH) return; const q = this.gl.createQuery(); if (!q) return; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.q = q; this.busy = true; }
  end() { if (!this.busy) return; this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.busy = false; }
  /** Hotové meranie v milisekundách, inak -1. Výsledok prichádza o niekoľko snímok neskôr, na kartu sa nečaká. Na zmenu taktu karty sa hra nepýta, lebo tá otázka by ju zdržala; pokazené čísla vyradí stredná hodnota. */
  read() { const g = this.gl, q = this.q; if (!q || this.busy || !g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) return -1; const ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; g.deleteQuery(q); this.q = null; return ms > 0 && ms < 1000 ? ms : -1; }
}

export class Meter {
  constructor(gl) { this.gpu = new GpuClock(gl); this.ms = new Float32Array(SIZE); this.logic = new Float32Array(SIZE); this.draw = new Float32Array(SIZE); this.held = new Uint8Array(SIZE); this.card = new Float32Array(120); this.past = {}; this.clear(); }
  /** Nová oblasť alebo kvalita: staré čísla už neplatia. Prvé snímky (`wait` ms) ešte dobiehajú načítanie. */
  clear(wait = 1500) { this.n = 0; this.cards = 0; this.skip = wait; this.waits = 0; this.prev = false; }
  /** Obraz by sa už mal kresliť, ale grafická karta ešte nedokončila predošlé. */
  blocked() { this.waits = 1; }
  /** Jedna snímka: dĺžka od predošlej, výpočet hry a príprava kreslenia. Počíta sa iba súvislé hranie. */
  frame(ms, logic, draw, playing) {
    const g = this.gpu.read(), held = this.waits, on = playing && this.prev; this.waits = 0; this.prev = playing; if (!on) return; if (this.skip > 0) { this.skip -= ms; return; }
    if (g >= 0) this.card[this.cards++ % this.card.length] = g; const i = this.n++ % SIZE; this.ms[i] = ms; this.logic[i] = logic; this.draw[i] = draw; this.held[i] = held;
  }
  /** Súhrn posledných dvadsiatich sekúnd, alebo `null`, kým je meraní málo. `tempo` určuje, koľko snímok sa čakalo. */
  sum(tempo, enough = ENOUGH) {
    const L = []; let t = 0, a = 0, b = 0, h = 0, jam = 0; for (let k = 1; k <= Math.min(this.n, SIZE) && t < SPAN; k++) { const i = (this.n - k) % SIZE; L.push(this.ms[i]); t += this.ms[i]; a += this.logic[i]; b += this.draw[i]; h += this.held[i]; if (this.ms[i] > 50) jam++; }
    if (L.length < enough) return null; const n = L.length, c = Math.min(this.cards, this.card.length); L.sort((x, y) => x - y); const g = this.card.slice(0, c).sort()[c >> 1];
    // keď si hra tempo sama znížila, porovnáva sa s tým, ktoré chcela mať
    const goal = tempo.hold ? Math.min(tempo.hz, tempo.want === 'auto' ? Math.min(120, tempo.cap) : tempo.want) : tempo.real, r = { fps: (n / t) * 1000, low: 1000 / L[Math.min(n - 1, Math.floor(n * 0.99))], p95: L[Math.min(n - 1, Math.floor(n * 0.95))], goal, logic: a / n, draw: b / n, gpu: c >= 8 ? g : null, held: h / n, jam, sec: t / 1000 };
    r.why = verdict(r); return r;
  }
  /** Zapamätá si súhrn oblasti a kvality, aby hlásenie obsahovalo všetky, ktorými hráč prešiel. */
  store(zone, tempo, info) { const s = zone && this.sum(tempo); if (s) this.past[`${zone} (${info})`] = s; }
  report(info = {}) { return ['Odotia, meranie plynulosti', ...Object.entries(info).map(([k, v]) => `${k}: ${v}`), ...Object.entries(this.past).map(([z, s]) => `${z}: ${s.fps.toFixed(0)}/${s.goal.toFixed(0)} fps, najhoršie ${s.low.toFixed(0)}, hra ${s.logic.toFixed(1)} ms, kreslenie ${s.draw.toFixed(1)} ms, karta ${s.gpu === null ? '?' : `${s.gpu.toFixed(1)} ms`}, čakanie ${(s.held * 100).toFixed(0)} %, zaseknutia ${s.jam} za ${s.sec.toFixed(0)} s, ${s.why}`)].join('\n'); }
}

/** Čo hru brzdí: `ok`, `cpu`, `gpu`, alebo `ine` (šetrenie batérie, iné programy, prehrievanie). */
export function verdict({ fps, goal, logic, draw, gpu, held }) {
  if (fps >= goal * 0.9) return 'ok'; const frame = 1000 / goal, cpu = logic + draw;
  if (gpu !== null && gpu > frame * 0.8 && gpu >= cpu) return 'gpu'; if (held > 0.2 && !(gpu !== null && gpu < cpu)) return 'gpu'; // plný front karty zdrží aj procesor, preto má čakanie prednosť
  return cpu > frame * 0.7 ? 'cpu' : 'ine';
}
