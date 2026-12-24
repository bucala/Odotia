/** Celý zvuk vzniká vo WebAudio; hra nepotrebuje žiadne zvukové súbory. */
const MUSIC = { menu: [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]], mesto: [[50, 57, 65], [48, 55, 64], [46, 53, 62], [45, 52, 61]], les: [[52, 59, 67], [48, 55, 64], [50, 57, 66], [45, 52, 60]], hrad: [[45, 52, 60], [41, 48, 57], [43, 50, 58], [40, 47, 56]], podsvetie: [[38, 45, 53], [39, 46, 51], [36, 43, 51], [37, 44, 50]] };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export class Audio {
  constructor() { this.volume = 0.7; this.last = {}; this.combat = 0; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext ?? window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC()); this.out = c.createGain(); this.out.gain.value = this.volume; const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination);
    const len = c.sampleRate * 2, b = (this.noise = c.createBuffer(1, len, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; } this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.4; this.rev.connect(rg).connect(this.out);
    this.music = c.createGain(); this.music.gain.value = 0.16; this.music.connect(this.out); this.music.connect(this.rev); this.next = c.currentTime + 0.1; this.bar = 0; this.timer = setInterval(() => this.schedule(), 400);
  }
  setVolume(v) { this.volume = v; if (this.out) this.out.gain.value = v; }
  setZone(z) { this.zone = z; this.bar = 0; this.ambT = 2; }
  /** Zvuky prostredia: v lese spievajú vtáky, v meste občas zakráka vrana. */
  ambience(dt) {
    if ((this.ambT -= dt) > 0) return; const t = this.ctx.currentTime + 0.02, r = Math.random;
    if (this.zone === 'les') { this.ambT = this.combat > 0 ? 2 + r() * 3 : 0.5 + r() * 1.7; this.song(t, Math.floor(r() * 5), 0.028 + r() * 0.05, r() * 1.6 - 0.8); }
    else if (this.zone === 'mesto') { this.ambT = 9 + r() * 13; this.caw(t, 0.1 + r() * 0.1, r() * 1.6 - 0.8); }
    else this.ambT = 5;
  }
  spot(pan) { const c = this.ctx, g = c.createGain(); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.out); p.connect(this.rev); } else { g.connect(this.out); g.connect(this.rev); } return g; }
  /** Jedna slabika spevu: čistý tón, ktorý kĺže cez zadané frekvencie. */
  note(out, t, dur, fs, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(fs[0], t); fs.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t + (dur * (i + 1)) / (fs.length - 1))); this.env(g, t, Math.min(0.015, dur * 0.3), v, dur * 0.75); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05); }
  song(t, kind, v, pan) {
    const o = this.spot(pan), r = Math.random, k = 0.92 + r() * 0.16, N = (dt, d, ...f) => this.note(o, t + dt, d, f.map((x) => x * k), v);
    if (kind === 0) for (let i = 0; i < 3 + r() * 3; i++) { N(i * 0.34, 0.11, 5200, 4500); N(i * 0.34 + 0.15, 0.13, 3900, 3700); } // sýkorka
    else if (kind === 1) { const m = [2100, 2600, 2350, 3000, 1900]; for (let i = 0; i < 4; i++) { const f = m[Math.floor(r() * 5)]; N(i * 0.27, 0.22, f, f * (0.85 + r() * 0.4), f * 1.05); } for (let i = 0; i < 5; i++) N(1.12 + i * 0.045, 0.04, 5200 + r() * 1500, 4300); } // drozd
    else if (kind === 2) { for (let i = 0; i < 11; i++) N(i * (0.1 - i * 0.004), 0.07, 4700 - i * 170, 3600 - i * 130); N(0.86, 0.2, 2900, 4600, 2500); } // pinka
    else if (kind === 3) for (let i = 0; i < 16; i++) N(i * 0.052, 0.04, 6100 + Math.sin(i * 0.9) * 700, 5000); // trilok
    else { N(0, 0.3, 780, 640); N(0.46, 0.42, 630, 600); } // kukučka
  }
  caw(t, v, pan) {
    const c = this.ctx, o = this.spot(pan), n = 2 + Math.floor(Math.random() * 2), k = 0.9 + Math.random() * 0.2;
    for (let i = 0; i < n; i++) {
      const s = t + i * 0.42, d = 0.27, g = c.createGain(), a = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(); a.type = 'sawtooth'; m.type = 'square'; a.frequency.setValueAtTime(430 * k, s); a.frequency.linearRampToValueAtTime(520 * k, s + 0.07); a.frequency.linearRampToValueAtTime(360 * k, s + d); m.frequency.value = 74 * k; mg.gain.value = 130; m.connect(mg).connect(a.frequency); f.type = f2.type = 'bandpass'; f.frequency.value = 1350 * k; f.Q.value = 1.6; f2.frequency.value = 2300; f2.Q.value = 2.4;
      this.env(g, s, 0.03, v * 2.2, d); a.connect(f).connect(g); a.connect(f2).connect(g); g.connect(o); a.start(s); m.start(s); a.stop(s + d + 0.1); m.stop(s + d + 0.1);
    }
  }
  schedule() {
    const c = this.ctx; if (c.state !== 'running') return; this.ambience(0.4); if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 1) {
      const M = MUSIC[this.zone] ?? MUSIC.menu, ch = M[this.bar % 4], t = this.next, L = this.combat > 0 ? 2.4 : 4.2;
      for (const [i, n] of ch.entries()) this.pad(hz(n), t, L * 1.25, i ? 0.13 : 0.22);
      const scale = [...ch, ch[0] + 12, ch[1] + 12]; for (let i = 0; i < 4; i++) if ((this.bar * 7 + i * 5) % 3) this.pluck(hz(scale[(this.bar * 3 + i * 2) % 5] + 12), t + (i * L) / 4, 0.1);
      if (this.combat > 0) for (let i = 0; i < 8; i++) if (i % 4 === 0 || i % 8 === 3 || i % 8 === 6) this.drum(t + (i * L) / 8, i % 4 === 0 ? 0.9 : 0.5);
      this.next += L; this.bar++;
    }
  }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  pad(f, t, L, v) { const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + L * 0.35); g.gain.linearRampToValueAtTime(0, t + L); for (const d of [-5, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + L); } lp.connect(g).connect(this.music); }
  pluck(f, t, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; this.env(g, t, 0.01, v * 2, 1.3); o.connect(g).connect(this.music); o.start(t); o.stop(t + 1.5); }
  drum(t, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18); this.env(g, t, 0.005, v * 2.4, 0.35); o.connect(g).connect(this.music); o.start(t); o.stop(t + 0.5); }
  nz(t, dur, f0, f1, v, type = 'bandpass', q = 1) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(g, t, 0.008, v, dur); s.connect(f).connect(g); g.connect(this.out); g.connect(this.rev); s.start(t, Math.random()); s.stop(t + dur + 0.1); }
  tn(t, dur, f0, f1, v, type = 'sine') { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); this.env(g, t, 0.008, v, dur); o.connect(g); g.connect(this.out); g.connect(this.rev); o.start(t); o.stop(t + dur + 0.1); }
  play(name) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime; if (t - (this.last[name] ?? -1) < 0.05) return; this.last[name] = t; const r = 0.9 + Math.random() * 0.2;
    switch (name) {
      case 'swing': this.nz(t, 0.16, 900 * r, 2600, 0.22); break;
      case 'hit': this.nz(t, 0.12, 1800 * r, 500, 0.4); this.tn(t, 0.12, 190 * r, 70, 0.4); this.tn(t, 0.2, 2300 * r, 1800, 0.05, 'triangle'); break;
      case 'hurt': this.tn(t, 0.2, 150 * r, 60, 0.5, 'triangle'); this.nz(t, 0.12, 500, 200, 0.3); break;
      case 'smash': case 'boom': this.nz(t, 0.6, 700, 60, 0.9, 'lowpass'); this.tn(t, 0.5, 110 * r, 32, 0.8); break;
      case 'nova': this.tn(t, 0.7, 260, 900, 0.25); this.nz(t, 0.7, 300, 3000, 0.35); this.tn(t, 0.6, 90, 35, 0.7); break;
      case 'fire': this.nz(t, 0.45, 500 * r, 1500, 0.4, 'bandpass', 0.6); break;
      case 'bow': this.tn(t, 0.09, 420 * r, 140, 0.3, 'triangle'); this.nz(t, 0.14, 3000, 1000, 0.16); break;
      case 'magic': this.tn(t, 0.35, 480 * r, 920, 0.13); this.tn(t, 0.35, 724 * r, 1380, 0.08); break;
      case 'zap': this.nz(t, 0.1, 5000, 2000, 0.3, 'highpass'); this.tn(t, 0.09, 1200 * r, 200, 0.12, 'sawtooth'); break;
      case 'wind': this.nz(t, 1.6, 300, 900, 0.4, 'bandpass', 2); break;
      case 'buff': [0, 4, 7, 12].forEach((n, i) => this.tn(t + i * 0.05, 0.4, hz(69 + n), hz(69 + n), 0.1)); break;
      case 'roar': this.tn(t, 1.0, 130 * r, 48, 0.5, 'sawtooth'); this.nz(t, 1.0, 400, 120, 0.6, 'lowpass'); break;
      case 'coo': for (const [d, f, l] of [[0, 330, 0.16], [0.2, 390, 0.34], [0.6, 320, 0.3]]) this.tn(t + d, l, f, f * 0.86, 0.07); break;
      case 'flutter': for (let i = 0; i < 6; i++) this.nz(t + i * 0.055, 0.05, 1500 * r, 500, 0.09); break;
      case 'horn': this.tn(t, 0.9, 196, 208, 0.13, 'sawtooth'); this.tn(t + 0.04, 0.9, 294, 311, 0.08, 'sawtooth'); break;
      case 'portal': this.tn(t, 0.9, 90, 420, 0.3, 'sawtooth'); this.nz(t, 1.0, 250, 2400, 0.3, 'bandpass', 3); break;
      case 'quake': this.nz(t, 1.7, 260, 45, 1.1, 'lowpass'); this.tn(t, 1.5, 62, 26, 0.9); for (let i = 0; i < 5; i++) this.nz(t + 0.15 + i * 0.2, 0.16, 500 * r, 120, 0.4, 'lowpass'); break;
      case 'chain': for (let i = 0; i < 6; i++) this.tn(t + i * 0.05, 0.12, 1700 * r + i * 230, 1300, 0.07, 'square'); this.nz(t, 0.2, 3000, 900, 0.2); break;
      case 'purr': for (let i = 0; i < 9; i++) this.tn(t + i * 0.055, 0.05, 62, 50, 0.4, 'triangle'); break;
      case 'pickup': [0, 7, 12].forEach((n, i) => this.tn(t + i * 0.07, 0.35, hz(76 + n), hz(76 + n), 0.12, 'triangle')); break;
      case 'quest': [0, 5, 9, 12, 17].forEach((n, i) => this.tn(t + i * 0.1, 0.8, hz(62 + n), hz(62 + n), 0.13, 'triangle')); break;
      case 'ui': this.tn(t, 0.07, 900, 700, 0.07, 'triangle'); break;
      case 'meow': this.tn(t, 0.32, 620 * r, 880 * r, 0.1, 'triangle'); break;
    }
  }
}
