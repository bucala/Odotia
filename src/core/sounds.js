import pack from '../assets/zvuk/zvuky.json' with { type: 'json' };

/** Všetky zvuky sú nahrávky z balíka assets/zvuk. Iba labky, roh, píšťalku a pusu si hra vyrobí sama: `s.n` je šum, `s.t` tón, `s.metal` kov. */
/** Zvuky, ktoré hra prehráva z nahrávok. */
export const SAMPLES = pack.zvuky;

export class Synth {
  constructor(ctx, out, noise) { this.c = ctx; this.o = out; this.noise = noise; this.k = 0.92 + Math.random() * 0.16; }
  g(t, a, peak, d, to = this.o) { const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(to); return g; }
  n(t, d, f0, f1, v, type = 'bandpass', q = 1, a = 0.004) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0 * this.k, t); f.frequency.exponentialRampToValueAtTime(f1 * this.k, t + a + d); s.connect(f).connect(this.g(t, a, v, d)); s.start(t, Math.random()); s.stop(t + a + d + 0.02); }
  t(t, d, f0, f1, v, type = 'sine', a = 0.004) { if (Math.max(f0, f1) > 10500) return; const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * this.k, t); o.frequency.exponentialRampToValueAtTime(f1 * this.k, t + a + d); o.connect(this.g(t, a, v, d)); o.start(t); o.stop(t + a + d + 0.02); }
  /** Kov: neharmonické alikvóty s rôznym dozvukom. */
  metal(t, f, d, v, R = [1, 2.76, 5.4, 8.93, 11.3]) { R.forEach((r, i) => this.t(t, d / (1 + i * 0.55), f * r * (0.99 + Math.random() * 0.02), f * r * 0.995, v / (1 + i * 0.8), 'sine', 0.002)); }
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

/** [dĺžka v sekundách, hlasitosť, recept, počet obmien] */
export const SFX = {
  paw: [0.16, 0.35, (s) => { s.n(0, 0.03, 700, 300, 0.7, 'lowpass'); s.n(0.01, 0.02, 3800, 2500, 0.15); }, 3],
  roh: [3.2, 0.9, (s) => { for (const [f, v] of [[110, 0.42], [165, 0.2], [220, 0.16], [330, 0.07]]) { s.t(0, 0.7, f * 0.92, f, v, 'sine', 0.12); s.t(0.6, 2.4, f, f * 1.335, v, 'sine', 0.1); } s.t(0.05, 2.9, 110, 147, 0.06, 'sawtooth', 0.2); s.n(0, 2.6, 300, 420, 0.07, 'bandpass', 2, 0.3); }, 2],
  piskot: [1.5, 0.5, (s) => { for (const [t, d, a, b] of [[0, 0.32, 1180, 1320], [0.36, 0.22, 1560, 1500], [0.62, 0.75, 1320, 1760]]) { s.t(t, d, a, b, 0.4, 'sine', 0.04); s.t(t, d, a * 2, b * 2, 0.05, 'sine', 0.05); s.n(t, d, a, b, 0.12, 'bandpass', 7, 0.03); } }, 2],
  pusa: [0.5, 0.5, (s) => { s.n(0, 0.05, 1800, 3600, 0.5, 'bandpass', 5, 0.02); s.t(0.05, 0.06, 700, 1900, 0.5, 'sine', 0.01); s.metal(0.1, hz(88), 0.35, 0.16, [1, 2.01]); s.metal(0.18, hz(93), 0.4, 0.14, [1, 2.01]); }, 2],
};

/** Skupina zvuku pre posuvníky v nastaveniach; čo tu nie je, patrí medzi ostatné. */
const KINDS = {
  steps: ['step_kamen', 'step_trava', 'step_hlina', 'step_sneh', 'step_blato', 'step_voda', 'step_drevo', 'step_piesok', 'paw', 'stomp', 'clank', 'kopyto', 'skok', 'dopad'],
  amb: ['hammer', 'drip', 'moan', 'bubble', 'crack', 'bell', 'tupyzvon', 'krik', 'hrom'],
  animal: ['dog', 'hen', 'owl', 'pecker', 'howl', 'growl', 'bite', 'meow', 'purr', 'coo', 'flutter', 'somar', 'koza', 'kohut', 'krava', 'prasa', 'rzanie', 'frkanie', 'diviak', 'jelen', 'kvak', 'vrana', 'sykorka', 'drozd', 'pinka', 'cervienka', 'kukucka', 'cajka', 'tava'],
  weapon: ['swing', 'heavy', 'thrust', 'throw', 'hit', 'clang', 'hurt', 'smash', 'boom', 'kick', 'bow', 'fuse', 'volley', 'fire', 'magic', 'zap', 'wind', 'nova', 'buff', 'shieldup', 'crown', 'crystal', 'vanish', 'haste', 'hands', 'raise', 'quake', 'flasa', 'grunt', 'gruntf', 'die', 'roar', 'dodge', 'kridla', 'rozbi', 'crepy', 'roh'],
};
const KIND = Object.fromEntries(Object.entries(KINDS).flatMap(([k, l]) => l.map((n) => [n, k])));
export const groupOf = (name) => KIND[name] ?? 'other';
/** Skupiny zvukov, ktoré má hráč v nastaveniach zvlášť. */
export const GROUPS = ['steps', 'amb', 'animal', 'weapon', 'other'];
/** Predvolené hlasitosti pre novú hru. */
export const LEVELS = { all: 0.8, voice: 1, music: 1, steps: 0.25, amb: 0.1, animal: 0.95, weapon: 1, other: 0.9 };
/** Staré uloženie malo pre všetky zvuky jeden posuvník. */
export const levelsFrom = (p = {}) => { const { sfx, ...rest } = p; return { ...LEVELS, ...(sfx === undefined ? null : Object.fromEntries(GROUPS.map((k) => [k, sfx]))), ...rest }; };
