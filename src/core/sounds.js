/**
 * Recepty zvukových efektov. Každý sa pri štarte vopred vyrenderuje do krátkej nahrávky v niekoľkých obmenách,
 * takže v boji telefón iba prehráva hotové vzorky. `s.n` je šum, `s.t` tón, `s.v` hlas (hrdlo + samohláska).
 */
const VOWEL = { a: [750, 1200, 2500], o: [480, 850, 2400], u: [330, 700, 2300], e: [520, 1750, 2500], r: [420, 1050, 1900], i: [310, 2200, 2950] };

export class Synth {
  constructor(ctx, out, noise) { this.c = ctx; this.o = out; this.noise = noise; this.k = 0.92 + Math.random() * 0.16; }
  g(t, a, peak, d, to = this.o) { const g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(to); return g; }
  n(t, d, f0, f1, v, type = 'bandpass', q = 1, a = 0.004) { const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0 * this.k, t); f.frequency.exponentialRampToValueAtTime(f1 * this.k, t + a + d); s.connect(f).connect(this.g(t, a, v, d)); s.start(t, Math.random()); s.stop(t + a + d + 0.02); }
  t(t, d, f0, f1, v, type = 'sine', a = 0.004) { if (Math.max(f0, f1) > 10500) return; const o = this.c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0 * this.k, t); o.frequency.exponentialRampToValueAtTime(f1 * this.k, t + a + d); o.connect(this.g(t, a, v, d)); o.start(t); o.stop(t + a + d + 0.02); }
  /** Kov: neharmonické alikvóty s rôznym dozvukom. */
  metal(t, f, d, v, R = [1, 2.76, 5.4, 8.93, 11.3]) { R.forEach((r, i) => this.t(t, d / (1 + i * 0.55), f * r * (0.99 + Math.random() * 0.02), f * r * 0.995, v / (1 + i * 0.8), 'sine', 0.002)); }
  v(t, d, f0, f1, vowel, v, rough = 0) {
    const o = this.c.createOscillator(), g = this.g(t, Math.min(0.05, d * 0.25), v, d), F = VOWEL[vowel]; o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * this.k, t); o.frequency.exponentialRampToValueAtTime(f1 * this.k, t + d); if (rough) { const m = this.c.createOscillator(), mg = this.c.createGain(); m.type = 'square'; m.frequency.value = 27 + rough * 14; mg.gain.value = f0 * 0.22 * rough; m.connect(mg).connect(o.frequency); m.start(t); m.stop(t + d + 0.1); }
    F.forEach((f, i) => { const b = this.c.createBiquadFilter(), bg = this.c.createGain(); b.type = 'bandpass'; b.frequency.value = f * (0.96 + Math.random() * 0.08); b.Q.value = 5 + i * 3; bg.gain.value = [1.6, 1, 0.45][i]; o.connect(b).connect(bg).connect(g); }); this.n(t, d * 0.8, F[1], F[0], v * 0.25, 'bandpass', 0.8, 0.02); o.start(t); o.stop(t + d + 0.1);
  }
  seq(n, dt, fn) { for (let i = 0; i < n; i++) fn(i * dt, i); }
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12), R = Math.random;

/** [dĺžka v sekundách, hlasitosť, recept, počet obmien] */
export const SFX = {
  // zbrane a zásahy
  swing: [0.35, 0.7, (s) => { s.n(0, 0.2, 700, 2800, 0.5, 'bandpass', 1.6, 0.05); s.n(0.03, 0.15, 3500, 6500, 0.12, 'bandpass', 2, 0.04); }, 3],
  heavy: [0.6, 0.8, (s) => { s.n(0, 0.38, 260, 1500, 0.7, 'bandpass', 1.4, 0.16); s.metal(0.02, 620, 0.35, 0.05); }, 2],
  thrust: [0.3, 0.7, (s) => { s.n(0, 0.12, 1800, 5200, 0.45, 'bandpass', 2.2, 0.03); s.metal(0.01, 1900, 0.2, 0.045); }, 3],
  throw: [0.8, 0.7, (s) => s.seq(5, 0.13, (t, i) => { s.n(t, 0.08, 1500, 3000, 0.4 - i * 0.05, 'bandpass', 2, 0.03); s.metal(t, 1500, 0.08, 0.03); }), 2],
  hit: [0.4, 0.85, (s) => { s.n(0, 0.05, 3200, 900, 0.7); s.t(0, 0.13, 170, 62, 0.9); s.n(0.005, 0.12, 700, 220, 0.55, 'lowpass'); s.metal(0.004, 1300 + R() * 700, 0.16, 0.05); }, 4],
  clang: [0.9, 0.7, (s) => { s.metal(0, 880 + R() * 260, 0.7, 0.24); s.metal(0.004, 1330 + R() * 300, 0.5, 0.14); s.n(0, 0.04, 5200, 2500, 0.6); s.t(0, 0.09, 240, 110, 0.4); }, 4],
  hurt: [0.45, 0.9, (s) => { s.t(0, 0.2, 140, 48, 0.95, 'triangle'); s.n(0, 0.1, 600, 200, 0.6, 'lowpass'); }, 2],
  smash: [1.2, 1, (s) => { s.t(0, 0.55, 105, 28, 1); s.n(0, 0.5, 900, 70, 1, 'lowpass'); s.seq(8, 0.055, (t) => s.n(0.12 + t + R() * 0.05, 0.05, 1200 + R() * 1500, 500, 0.22, 'bandpass', 2)); }, 3],
  boom: [1.7, 1, (s) => { s.t(0, 0.8, 120, 24, 1); s.n(0, 0.06, 5000, 1500, 0.8, 'highpass'); s.n(0, 1.1, 1700, 60, 1, 'lowpass'); s.seq(9, 0.09, (t) => s.n(0.25 + t + R() * 0.07, 0.06, 2500 * (0.5 + R()), 900, 0.1)); }, 3],
  kick: [0.4, 0.9, (s) => { s.n(0, 0.12, 500, 1700, 0.4, 'bandpass', 1.5, 0.04); s.t(0.1, 0.14, 150, 55, 1); s.n(0.1, 0.06, 1400, 500, 0.6); }, 2],
  bow: [0.55, 0.85, (s) => { s.n(0, 0.03, 2600, 1200, 0.7); s.t(0.005, 0.18, 210, 120, 0.55, 'triangle'); s.t(0.005, 0.1, 640, 420, 0.2, 'sawtooth'); s.n(0.03, 0.25, 4200, 1600, 0.25, 'bandpass', 2.5, 0.03); }, 3],
  fuse: [0.9, 0.5, (s) => { s.n(0, 0.75, 5200, 7500, 0.35, 'highpass', 1, 0.05); s.seq(10, 0.075, (t) => s.n(t + R() * 0.03, 0.015, 3000, 2500, 0.4)); }, 2],
  volley: [1.4, 0.85, (s) => s.seq(9, 0.1, (t) => { const d = R() * 0.06; s.n(t + d, 0.02, 2400, 1200, 0.35); s.t(t + d, 0.12, 230 + R() * 60, 130, 0.22, 'triangle'); s.n(t + d + 0.03, 0.35, 4800, 1500, 0.13, 'bandpass', 3, 0.05); }), 2],
  // mágia
  fire: [1.0, 0.85, (s) => { s.n(0, 0.65, 260, 1300, 0.9, 'bandpass', 0.6, 0.05); s.n(0, 0.8, 180, 90, 0.7, 'lowpass', 1, 0.03); s.seq(9, 0.07, (t) => s.n(t + R() * 0.05, 0.02, 2600 + R() * 2500, 1500, 0.28, 'bandpass', 3)); }, 3],
  magic: [1.0, 0.6, (s) => { [0, 7, 12, 16].forEach((n, i) => s.t(i * 0.045, 0.6, hz(74 + n), hz(74 + n) * 1.02, 0.16, 'sine', 0.02)); s.n(0, 0.45, 900, 5200, 0.2, 'bandpass', 4, 0.08); }, 2],
  zap: [0.5, 0.75, (s) => { s.n(0, 0.03, 7000, 4000, 0.9, 'highpass'); s.seq(7, 0.035, (t) => { s.n(t + R() * 0.02, 0.018, 3500 + R() * 4000, 1500, 0.6, 'bandpass', 1.5); s.t(t, 0.03, 900 + R() * 1500, 180, 0.2, 'sawtooth'); }); }, 4],
  wind: [2.6, 0.8, (s) => { s.n(0, 1.9, 240, 850, 0.9, 'bandpass', 2.6, 0.45); s.n(0.1, 1.7, 600, 1900, 0.35, 'bandpass', 5, 0.6); s.t(0, 1.8, 70, 110, 0.3, 'triangle', 0.4); }, 2],
  nova: [1.6, 0.9, (s) => { s.n(0, 0.35, 300, 5000, 0.35, 'bandpass', 2, 0.25); s.t(0.05, 1.0, 88, 30, 0.95); [0, 4, 7, 12, 19].forEach((n) => s.t(0.06, 1.2, hz(69 + n), hz(69 + n), 0.12)); s.n(0.08, 0.9, 4000, 300, 0.35); }, 2],
  buff: [1.2, 0.55, (s) => [0, 4, 7, 12, 16].forEach((n, i) => { s.t(i * 0.06, 0.8, hz(69 + n), hz(69 + n), 0.2, 'triangle', 0.02); s.t(i * 0.06, 0.5, hz(81 + n), hz(81 + n), 0.06); }), 1],
  shieldup: [1.0, 0.7, (s) => { s.metal(0, 420, 0.8, 0.22); s.n(0, 0.08, 1800, 700, 0.5); s.t(0, 0.2, 130, 80, 0.6); }, 2],
  crown: [1.4, 0.55, (s) => { [0, 5, 9, 12, 17, 21].forEach((n, i) => s.metal(i * 0.055, hz(76 + n), 0.8, 0.11, [1, 2.01, 3.02])); s.n(0, 0.8, 3000, 8000, 0.08, 'bandpass', 3, 0.2); }, 1],
  crystal: [1.3, 0.7, (s) => { s.seq(7, 0.05, (t) => s.metal(t, 1300 + R() * 2200, 0.5, 0.1, [1, 2.4, 4.1])); s.t(0, 0.4, 95, 50, 0.7); s.n(0, 0.4, 700, 2600, 0.35); }, 2],
  vanish: [1.1, 0.6, (s) => { s.n(0, 0.8, 5200, 350, 0.45, 'bandpass', 3, 0.12); s.t(0, 0.8, 1100, 160, 0.18, 'sine', 0.05); s.t(0.05, 0.8, 1660, 240, 0.1, 'sine', 0.05); }, 2],
  haste: [0.9, 0.6, (s) => { s.n(0, 0.5, 500, 7000, 0.4, 'bandpass', 2.4, 0.2); s.seq(6, 0.06, (t, i) => s.t(t, 0.12, hz(64 + i * 3), hz(66 + i * 3), 0.16, 'triangle')); }, 1],
  portal: [1.9, 0.8, (s) => { s.t(0, 1.4, 65, 210, 0.5, 'sawtooth', 0.3); s.t(0.02, 1.4, 66.5, 216, 0.4, 'sawtooth', 0.3); s.n(0, 1.4, 260, 3200, 0.5, 'bandpass', 4, 0.5); s.n(0.7, 0.9, 5200, 500, 0.2, 'bandpass', 3, 0.1); }, 2],
  hands: [1.4, 0.85, (s) => { s.v(0, 1.0, 70, 48, 'o', 0.7, 1); s.n(0, 1.0, 420, 100, 0.7, 'lowpass', 1, 0.1); s.seq(8, 0.09, (t) => s.n(t + R() * 0.05, 0.03, 900 + R() * 900, 400, 0.4)); }, 2],
  raise: [2.2, 0.85, (s) => { s.v(0, 1.8, 58, 92, 'u', 0.6, 0.7); s.v(0.2, 1.6, 88, 138, 'a', 0.3, 0.7); s.n(0, 1.8, 90, 500, 0.7, 'lowpass', 1, 0.8); s.seq(10, 0.15, (t) => s.n(t + R() * 0.1, 0.025, 1500 + R() * 1200, 800, 0.35, 'bandpass', 4)); }, 1],
  quake: [2.6, 1, (s) => { s.t(0, 2.0, 58, 22, 1, 'sine', 0.05); s.n(0, 2.2, 320, 45, 1, 'lowpass', 1, 0.06); s.seq(16, 0.12, (t) => s.n(0.1 + t + R() * 0.08, 0.07, 900 + R() * 900, 250, 0.35)); }, 2],
  // hlasy
  grunt: [0.45, 0.6, (s) => s.v(0, 0.2 + R() * 0.12, 150, 95, R() < 0.5 ? 'a' : 'e', 0.8, 0.2), 4],
  gruntf: [0.4, 0.5, (s) => s.v(0, 0.17 + R() * 0.1, 290, 215, R() < 0.5 ? 'a' : 'e', 0.7), 3],
  die: [1.1, 0.7, (s) => { s.v(0, 0.75, 165, 62, 'a', 0.85, 0.35); s.t(0.6, 0.18, 120, 45, 0.6); s.n(0.6, 0.12, 700, 250, 0.4, 'lowpass'); }, 3],
  roar: [2.0, 0.95, (s) => { s.v(0, 1.5, 92, 46, 'a', 1, 1.2); s.v(0.03, 1.4, 61, 34, 'o', 0.9, 1); s.n(0, 1.4, 900, 180, 0.6, 'bandpass', 0.7, 0.12); }, 3],
  growl: [1.1, 0.75, (s) => { s.v(0, 0.8, 88, 66, 'r', 0.9, 1.4); s.n(0, 0.7, 800, 350, 0.3, 'bandpass', 1, 0.08); }, 3],
  bite: [0.45, 0.8, (s) => { s.v(0, 0.2, 190, 85, 'r', 0.9, 1); s.n(0.12, 0.03, 2600, 1200, 0.8); }, 3],
  howl: [2.8, 0.55, (s) => { s.v(0, 0.7, 250, 430, 'u', 0.5); s.v(0.55, 1.9, 430, 290, 'u', 0.6); }, 2],
  meow: [0.8, 0.45, (s) => { s.v(0, 0.24, 520, 780, 'e', 0.7); s.v(0.18, 0.42, 780, 430, 'a', 0.8); }, 3],
  purr: [1.4, 0.7, (s) => s.seq(24, 0.052, (t, i) => s.n(t, 0.028, 190, 110, i % 12 < 7 ? 0.8 : 0.5, 'lowpass', 2)), 1],
  // pohyb a svet
  step_kamen: [0.2, 0.42, (s) => { s.n(0, 0.028, 1900, 800, 0.7); s.t(0, 0.05, 130, 70, 0.55); s.n(0.03, 0.05, 3200, 1800, 0.12); }, 5],
  step_trava: [0.26, 0.36, (s) => { s.n(0, 0.09, 2600, 1100, 0.45, 'bandpass', 0.8, 0.015); s.n(0.02, 0.06, 420, 200, 0.6, 'lowpass'); }, 5],
  step_sneh: [0.3, 0.42, (s) => s.seq(6, 0.02, (t) => s.n(t + R() * 0.008, 0.025, 1500 + R() * 900, 900, 0.5, 'bandpass', 1.6)), 5],
  paw: [0.16, 0.35, (s) => { s.n(0, 0.03, 700, 300, 0.7, 'lowpass'); s.n(0.01, 0.02, 3800, 2500, 0.15); }, 3],
  stomp: [0.6, 0.8, (s) => { s.t(0, 0.3, 82, 32, 1); s.n(0, 0.2, 500, 120, 0.8, 'lowpass'); }, 2],
  clank: [0.25, 0.22, (s) => { s.metal(0, 1700 + R() * 900, 0.1, 0.2); s.metal(0.035, 2300 + R() * 900, 0.07, 0.12); }, 5],
  dodge: [0.45, 0.7, (s) => { s.n(0, 0.25, 420, 1500, 0.6, 'bandpass', 1.1, 0.07); s.n(0.18, 0.1, 1500, 600, 0.3); }, 2],
  gate: [2.8, 0.9, (s) => { s.n(0, 2.3, 200, 130, 0.7, 'lowpass', 1, 0.2); s.seq(14, 0.16, (t) => { s.metal(t + R() * 0.03, 520 + R() * 260, 0.14, 0.16); s.n(t, 0.05, 1300, 700, 0.3); }); s.t(2.3, 0.3, 90, 38, 1); }, 1],
  break: [0.9, 0.8, (s) => { s.n(0, 0.05, 2400, 700, 0.9); s.t(0, 0.12, 190, 80, 0.7, 'triangle'); s.seq(8, 0.05, (t) => s.t(0.04 + t + R() * 0.03, 0.05, 320 + R() * 500, 220, 0.2, 'triangle')); }, 2],
  chain: [0.9, 0.6, (s) => s.seq(10, 0.055, (t) => s.metal(t + R() * 0.025, 1500 + R() * 1600, 0.12, 0.17, [1, 2.7])), 2],
  ignite: [1.2, 0.8, (s) => { s.n(0, 0.8, 180, 1100, 0.9, 'bandpass', 0.6, 0.12); s.seq(8, 0.09, (t) => s.n(0.1 + t + R() * 0.05, 0.02, 3000, 1600, 0.3)); }, 1],
  horn: [2.0, 0.6, (s) => [[0, 146], [0, 220], [0.75, 196], [0.75, 293]].forEach(([t, f]) => { s.t(t, 0.9, f * 0.985, f, 0.3, 'sawtooth', 0.09); s.n(t, 0.5, f * 4, f * 3, 0.05, 'bandpass', 3, 0.1); }), 1],
  bell: [4.2, 0.5, (s) => { s.metal(0, 220, 3.6, 0.4, [0.5, 1, 1.19, 1.5, 2, 2.74, 4.1]); s.n(0, 0.03, 2500, 1500, 0.3); }, 1],
  hammer: [0.9, 0.55, (s) => { s.metal(0, 1450 + R() * 120, 0.7, 0.32, [1, 1.52, 2.9, 4.7]); s.n(0, 0.02, 4500, 2500, 0.6); s.t(0, 0.05, 260, 120, 0.4); }, 3],
  dog: [0.9, 0.5, (s) => s.seq(2 + Math.floor(R() * 2), 0.27, (t) => s.v(t, 0.13, 430, 260, 'a', 0.9, 0.5)), 3],
  hen: [1.2, 0.35, (s) => s.seq(5, 0.19, (t, i) => s.v(t + R() * 0.04, i === 4 ? 0.28 : 0.07, 640, i === 4 ? 920 : 560, 'e', 0.7, 0.2)), 2],
  kvak: [0.9, 0.45, (s) => { const n = 2 + (R() * 2 | 0); s.seq(n, 0.24, (t) => { s.seq(5, 0.026, (q) => s.t(t + q, 0.03, 150 + R() * 40, 210, 0.7, 'sawtooth', 0.004)); s.v(t, 0.15, 180, 260, 'o', 0.5, 0.6); }); }, 4],
  pusa: [0.5, 0.5, (s) => { s.n(0, 0.05, 1800, 3600, 0.5, 'bandpass', 5, 0.02); s.t(0.05, 0.06, 700, 1900, 0.5, 'sine', 0.01); s.metal(0.1, hz(88), 0.35, 0.16, [1, 2.01]); s.metal(0.18, hz(93), 0.4, 0.14, [1, 2.01]); }, 2],
  rolnicky: [0.9, 0.4, (s) => s.seq(6, 0.08, (t) => s.metal(t + R() * 0.03, 2300 + R() * 1700, 0.24, 0.24, [1, 1.51, 2.6])), 3],
  strom: [1.9, 0.8, (s) => { s.seq(7, 0.09, (t) => s.n(t + R() * 0.05, 0.05, 2600, 700, 0.6, 'bandpass', 2)); s.n(0.5, 0.7, 900, 300, 0.4, 'bandpass', 0.8, 0.3); s.t(1.15, 0.5, 90, 34, 1); s.n(1.15, 0.5, 700, 120, 0.9); }, 2],
  napoj: [1.1, 0.4, (s) => { s.n(0, 0.75, 700, 1900, 0.4, 'bandpass', 3, 0.1); s.seq(6, 0.11, (t) => s.t(t + R() * 0.04, 0.07, 260 + R() * 120, 480 + R() * 200, 0.35)); s.metal(0.85, 1700, 0.3, 0.22, [1, 1.5, 2.3]); }, 2],
  kohut: [2.4, 0.6, (s) => { s.v(0, 0.12, 640, 800, 'e', 0.7, 0.5); s.v(0.17, 0.11, 760, 860, 'i', 0.7, 0.5); s.v(0.32, 0.2, 800, 940, 'i', 0.8, 0.6); s.v(0.56, 0.5, 960, 880, 'i', 0.9, 0.7); s.v(1.0, 0.95, 880, 520, 'u', 0.75, 0.9); }, 3],
  krava: [2.1, 0.7, (s) => { s.v(0, 0.5, 128, 168, 'u', 0.8, 0.5); s.v(0.4, 1.1, 168, 150, 'o', 1, 0.6); s.v(1.4, 0.55, 150, 112, 'u', 0.7, 0.6); }, 3],
  prasa: [0.9, 0.6, (s) => s.seq(3, 0.24, (t) => { s.v(t, 0.15, 175, 118, 'r', 0.9, 1.4); s.n(t, 0.13, 620, 320, 0.5, 'bandpass', 2.2, 0.02); }), 4],
  rzanie: [1.7, 0.6, (s) => { s.v(0, 0.22, 620, 980, 'i', 0.7, 0.8); s.seq(12, 0.095, (t, i) => s.v(0.2 + t, 0.09, 980 - i * 48 + (i % 2) * 90, 930 - i * 50, 'i', 0.85 * (1 - i * 0.055), 0.9)); s.n(1.35, 0.25, 520, 260, 0.35, 'bandpass', 1.4, 0.04); }, 3],
  piskanie: [0.9, 0.35, (s) => { s.t(0, 0.22, 1500, 2300, 0.6); s.t(0.24, 0.5, 2300, 1700, 0.6); }, 2],
  kopyto: [0.16, 0.5, (s) => { s.t(0, 0.05, 240 + R() * 60, 120, 0.7, 'triangle'); s.n(0, 0.03, 1100, 500, 0.45); s.n(0.02, 0.05, 420, 200, 0.4, 'lowpass'); }, 5],
  somar: [2.3, 0.6, (s) => s.seq(4, 0.52, (t, i) => { s.v(t, 0.2, 500 + i * 12, 430, 'i', 0.55, 1.2); s.v(t + 0.22, 0.27, 210, 175 - i * 8, 'a', 0.85, 1.1); }), 2],
  koza: [1.0, 0.6, (s) => s.seq(11, 0.068, (t, i) => s.v(t, 0.075, 330 - i * 5 + (i % 2) * 26, 312 - i * 5, 'e', 0.75 * (1 - i * 0.05), 0.7)), 3],
  kasel: [1.1, 0.6, (s) => { for (const [t, k] of [[0, 1], [0.34, 0.8], [0.6, 0.95]]) { s.n(t, 0.09, 1500, 700, 0.8 * k, 'bandpass', 1.1, 0.008); s.v(t + 0.03, 0.17, 250 * k + 30, 185, 'a', 0.6 * k, 2.4); s.n(t + 0.1, 0.13, 900, 420, 0.35 * k, 'bandpass', 0.8, 0.02); } }, 3],
  chrapanie: [2.6, 0.55, (s) => { s.seq(17, 0.062, (t, i) => s.n(t, 0.05, 230 + i * 6, 120, (0.35 + Math.sin(i / 17 * 3.14) * 0.55), 'lowpass', 3)); s.t(0.05, 1.0, 78, 92, 0.16, 'sawtooth', 0.3); s.n(1.4, 1.0, 2600, 1500, 0.12, 'bandpass', 1.2, 0.3); }, 2],
  smiech: [1.9, 0.6, (s) => s.seq(9, 0.17, (t, i) => s.v(t, 0.12, 430 + Math.sin(i * 0.8) * 90 - i * 9, 330 - i * 6, i % 2 ? 'a' : 'e', 0.7, 0.9)), 2],
  flasa: [0.8, 0.6, (s) => { s.n(0, 0.06, 5200, 2600, 0.8, 'highpass', 1, 0.002); s.seq(7, 0.035, (t) => s.metal(t + 0.02, 1900 + R() * 2600, 0.22, 0.14, [1, 2.7])); s.n(0.08, 0.5, 900, 260, 0.35, 'lowpass', 2, 0.04); }, 3],
  owl: [1.9, 0.4, (s) => { s.t(0, 0.35, 390, 360, 0.6, 'sine', 0.08); s.t(0.62, 0.14, 380, 370, 0.5, 'sine', 0.04); s.t(0.84, 0.65, 390, 340, 0.6, 'sine', 0.1); }, 2],
  pecker: [0.8, 0.4, (s) => s.seq(13, 0.045, (t, i) => { s.t(t, 0.025, 620, 420, 0.6 - i * 0.03, 'triangle'); s.n(t, 0.012, 2200, 1500, 0.4); }), 2],
  creak: [1.7, 0.4, (s) => s.seq(26, 0.05, (t, i) => s.t(t + R() * 0.012, 0.03, 190 + i * 6 + R() * 30, 150 + i * 5, 0.5, 'sawtooth')), 2],
  drip: [0.7, 0.4, (s) => { s.t(0, 0.07, 900, 1900, 0.7); s.t(0.16, 0.05, 1200, 2200, 0.25); }, 4],
  moan: [3.0, 0.4, (s) => { s.v(0, 2.4, 120, 82, 'o', 0.6, 0.3); s.v(0.3, 2.2, 181, 118, 'u', 0.4); }, 3],
  bubble: [0.8, 0.5, (s) => s.seq(4, 0.12, (t) => s.t(t + R() * 0.06, 0.09, 90 + R() * 60, 240 + R() * 90, 0.7)), 4],
  crack: [1.4, 0.55, (s) => { s.n(0, 0.04, 2400, 700, 0.9); s.n(0.02, 1.0, 380, 70, 0.7, 'lowpass'); s.seq(6, 0.1, (t) => s.n(0.1 + t + R() * 0.06, 0.03, 1600, 700, 0.3)); }, 2],
  coo: [1.2, 0.4, (s) => [[0, 330, 0.16], [0.2, 390, 0.34], [0.6, 320, 0.3]].forEach(([t, f, d]) => { s.t(t, d, f, f * 0.86, 0.5, 'sine', 0.04); s.n(t, d, f * 2, f * 1.6, 0.06, 'bandpass', 5, 0.05); }), 3],
  flutter: [0.6, 0.45, (s) => s.seq(8, 0.05, (t) => s.n(t, 0.035, 1500, 500, 0.6, 'bandpass', 1, 0.008)), 3],
  // rozhranie
  ui: [0.14, 0.4, (s) => { s.n(0, 0.012, 3500, 2000, 0.6); s.t(0, 0.07, 880, 660, 0.35, 'triangle'); }, 2],
  coin: [0.5, 0.5, (s) => { s.metal(0, 2900 + R() * 500, 0.3, 0.4, [1, 1.52, 2.4]); s.metal(0.07 + R() * 0.03, 3500 + R() * 600, 0.28, 0.3, [1, 1.7]); }, 3],
  tick: [0.12, 0.4, (s) => { s.n(0, 0.018, 3200, 1500, 0.7); s.metal(0.004, 2100 + R() * 400, 0.05, 0.25, [1, 2.3]); }, 3],
  click: [0.4, 0.7, (s) => { s.n(0, 0.03, 1800, 600, 0.8); s.metal(0.01, 900, 0.2, 0.5, [1, 2.1, 3.3]); s.t(0, 0.06, 240, 110, 0.6); }, 2],
  snap: [0.5, 0.8, (s) => { s.n(0, 0.03, 5200, 1400, 1); s.metal(0.012, 2600, 0.3, 0.5, [1, 1.43, 2.9]); s.metal(0.1, 3400, 0.2, 0.25, [1, 1.9]); }, 2],
  page: [0.5, 0.45, (s) => { s.n(0, 0.22, 1800, 5200, 0.5, 'bandpass', 0.9, 0.08); s.n(0.2, 0.08, 3000, 1500, 0.35); }, 2],
  forge: [1.4, 0.6, (s) => { s.metal(0, 1250, 0.8, 0.28); [0, 7, 12].forEach((n, i) => s.t(0.12 + i * 0.07, 0.7, hz(72 + n), hz(72 + n), 0.22, 'triangle')); }, 1],
  pickup: [0.8, 0.5, (s) => [0, 7, 12].forEach((n, i) => { s.t(i * 0.07, 0.45, hz(76 + n), hz(76 + n), 0.35, 'triangle'); s.metal(i * 0.07, hz(88 + n), 0.2, 0.05, [1, 2.7]); }), 1],
  quest: [2.6, 0.55, (s) => { [0, 5, 9, 12, 17].forEach((n, i) => s.t(i * 0.1, 1.3, hz(62 + n), hz(62 + n), 0.24, 'triangle', 0.02)); [50, 57, 62].forEach((m) => s.t(0.5, 1.6, hz(m), hz(m), 0.18, 'sawtooth', 0.1)); }, 1],
  levelup: [2.8, 0.6, (s) => { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => s.metal(i * 0.075, hz(67 + n), 1.4, 0.16, [1, 2.01, 3.01])); s.n(0, 1.2, 1200, 8000, 0.14, 'bandpass', 2, 0.6); s.t(0.5, 1.6, hz(43), hz(43), 0.4, 'triangle', 0.05); }, 1],
  low: [0.9, 0.6, (s) => { s.t(0, 0.12, 62, 44, 1); s.t(0.24, 0.16, 58, 40, 0.8); }, 1],
};

/** Slučky prostredia: [dĺžka, podklad, zrná]. Zrná sú krátke vzorky, ktoré sa náhodne rozsypú po celej slučke. Začiatok a koniec sa prelínajú. */
export const BEDS = {
  vietor: [11, (s, L) => { for (let i = 0; i < 7; i++) s.n((i * L) / 7, L / 4.2, 230 + R() * 260, 300 + R() * 300, 0.3 + R() * 0.25, 'bandpass', 1.1, L / 7); }],
  listie: [10, (s, L) => { for (let i = 0; i < 8; i++) s.n((i * L) / 8, L / 5, 2200 + R() * 1200, 2800 + R() * 1500, 0.1 + R() * 0.12, 'bandpass', 0.6, L / 9); }],
  dav: [12, null, { n: 90, kinds: 12, dur: 0.9, v: 0.12, fn: (s) => { const f = R() < 0.45 ? 190 + R() * 60 : 95 + R() * 45, w = 1 + Math.floor(R() * 4); for (let k = 0; k < w; k++) s.v(k * 0.18, 0.1 + R() * 0.07, f, f * (0.85 + R() * 0.25), 'aoeu'[Math.floor(R() * 4)], 0.6); } }],
  voda: [9, (s, L) => { s.n(0, L, 700, 760, 0.12, 'bandpass', 0.7, 0.4); for (let i = 0; i < 5; i++) s.n((i * L) / 5, L / 5, 350, 600, 0.22, 'lowpass', 1, L / 7); }, { n: 120, kinds: 10, dur: 0.15, v: 0.08, fn: (s) => s.t(0, 0.05 + R() * 0.05, 380 + R() * 900, 600 + R() * 1300, 0.9) }],
  ohen: [8, (s, L) => s.n(0, L, 210, 230, 0.35, 'lowpass', 1, 0.3), { n: 130, kinds: 10, dur: 0.06, v: 0.7, fn: (s) => s.n(0, 0.008 + R() * 0.025, 1500 + R() * 4500, 1200, 0.9, 'bandpass', 2.5, 0.001) }],
  hlbina: [12, (s, L) => { for (const f of [41, 43.5, 61.5]) s.t(0, L * 0.98, f, f * 1.01, 0.32, 'sine', 0.5); for (let i = 0; i < 5; i++) s.n((i * L) / 5, L / 4, 85 + R() * 60, 130, 0.6, 'lowpass', 1.5, L / 6); }],
  lava: [9, (s, L) => s.n(0, L, 150, 170, 0.6, 'lowpass', 1, 0.4), { n: 46, kinds: 8, dur: 0.3, v: 0.35, fn: (s) => { s.t(0, 0.08 + R() * 0.1, 60 + R() * 60, 150 + R() * 130, 0.9); s.n(0.07, 0.05, 700, 300, 0.35); } }],
};

/** Skupina zvuku pre posuvníky v nastaveniach; čo tu nie je, patrí medzi ostatné. */
const KINDS = {
  steps: ['step_kamen', 'step_trava', 'step_sneh', 'paw', 'stomp', 'clank', 'kopyto'],
  amb: ['hammer', 'drip', 'moan', 'bubble', 'crack', 'bell'],
  animal: ['dog', 'hen', 'owl', 'pecker', 'howl', 'growl', 'bite', 'meow', 'purr', 'coo', 'flutter', 'somar', 'koza', 'kohut', 'krava', 'prasa', 'rzanie'],
  weapon: ['swing', 'heavy', 'thrust', 'throw', 'hit', 'clang', 'hurt', 'smash', 'boom', 'kick', 'bow', 'fuse', 'volley', 'fire', 'magic', 'zap', 'wind', 'nova', 'buff', 'shieldup', 'crown', 'crystal', 'vanish', 'haste', 'hands', 'raise', 'quake', 'flasa', 'grunt', 'gruntf', 'die', 'roar', 'dodge'],
};
const KIND = Object.fromEntries(Object.entries(KINDS).flatMap(([k, l]) => l.map((n) => [n, k])));
export const groupOf = (name) => KIND[name] ?? 'other';
/** Skupiny zvukov, ktoré má hráč v nastaveniach zvlášť. */
export const GROUPS = ['steps', 'amb', 'animal', 'weapon', 'other'];
/** Predvolené hlasitosti pre novú hru. */
export const LEVELS = { all: 0.8, voice: 1, music: 1, steps: 0.25, amb: 0.1, animal: 0.95, weapon: 1, other: 0.9 };
/** Staré uloženie malo pre všetky zvuky jeden posuvník. */
export const levelsFrom = (p = {}) => { const { sfx, ...rest } = p; return { ...LEVELS, ...(sfx === undefined ? null : Object.fromEntries(GROUPS.map((k) => [k, sfx]))), ...rest }; };
