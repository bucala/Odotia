/** Efekty aj hudbu si hra vyrobí sama (sounds.js), jedinou nahrávkou je slovenský dabing v assets/voice. */
import { BEDS, GROUPS, SFX, Synth, groupOf, levelsFrom } from './sounds.js';
import { voiceKey } from '../data/lines.js';
import pack from '../assets/voice/hlasy.bin?inline';
import index from '../assets/voice/hlasy.json';

const MUSIC = { menu: [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]], mesto: [[50, 57, 65], [48, 55, 64], [46, 53, 62], [45, 52, 61]], les: [[52, 59, 67], [48, 55, 64], [50, 57, 66], [45, 52, 60]], hrad: [[45, 52, 60], [41, 48, 57], [43, 50, 58], [40, 47, 56]], komnata: [[50, 57, 62], [46, 53, 62], [48, 55, 64], [45, 57, 61]], podsvetie: [[38, 45, 53], [39, 46, 51], [36, 43, 51], [37, 44, 50]], ticho: [[34, 41, 49], [33, 40, 48], [36, 43, 48], [32, 39, 47]], svadba: [[55, 59, 62], [48, 55, 64], [52, 59, 67], [50, 57, 66]], priepast: [[33, 40, 46], [34, 41, 45], [31, 38, 46], [32, 39, 44]] };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

const RATE = 24000, HEAR = 26;

export class Audio {
  constructor() { this.levels = levelsFrom(); this.ducked = false; this.last = {}; this.combat = 0; this.bank = {}; this.beds = {}; this.mix = {}; this.live = 0; this.ear = null; this.yaw = 0; }
  start() {
    if (this.ctx) { if (!document.hidden) this.ctx.resume?.(); return; }
    const AC = window.AudioContext ?? window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC()), bus = (v) => { const g = c.createGain(); g.gain.value = v; g.connect(this.out); return g; }; this.out = c.createGain(); this.out.gain.value = this.levels.all; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; this.out.connect(comp).connect(c.destination);
    const len = c.sampleRate * 2, b = (this.noise = c.createBuffer(1, len, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; } this.rev = c.createConvolver(); this.rev.buffer = ir; this.wet = bus(0.3); this.rev.connect(this.wet);
    this.sfx = bus(0.9); this.amb = bus(0.55); this.group = Object.fromEntries(GROUPS.map((k) => { const g = c.createGain(); g.connect(this.sfx); return [k, g]; })); this.voice = bus(1.5); this.music = bus(0.16); this.mixAll(0); this.music.connect(this.rev); this.send = c.createGain(); this.send.gain.value = 0.35; this.sfx.connect(this.send).connect(this.rev);
    this.next = c.currentTime + 0.1; this.bar = 0; this.timer = setInterval(() => this.schedule(), 400); document.addEventListener('visibilitychange', () => (document.hidden ? c.suspend?.() : c.resume?.())); this.cook();
  }
  /** Vyrenderuje všetky efekty a slučky na pozadí, najčastejšie zvuky prvé. */
  async cook() {
    const OC = window.OfflineAudioContext ?? window.webkitOfflineAudioContext; if (!OC) return; const n = this.noise.getChannelData(0);
    const make = async (dur, fn, gain) => { const c = new OC(1, Math.ceil(dur * RATE), RATE), nb = c.createBuffer(1, n.length, RATE), g = c.createGain(); nb.getChannelData(0).set(n); g.gain.value = 0.8; g.connect(c.destination); fn(new Synth(c, g, nb)); const b = await c.startRendering(), d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i])); if (p > 0) for (let i = 0, k = gain / p; i < d.length; i++) d[i] *= k; return b; };
    const jobs = Object.entries(SFX).flatMap(([id, [dur, vol, fn, count]]) => { this.bank[id] = []; return Array.from({ length: count }, () => async () => this.bank[id].push(await make(dur, fn, vol))); }); while (jobs.length) await Promise.all(jobs.splice(0, 12).map((j) => j()));
    for (const [id, [L, fn, seed]] of Object.entries(BEDS)) {
      const F = 1.2, r = fn ? (await make(L + F, (s) => fn(s, L + F), 0.7)).getChannelData(0) : new Float32Array(Math.ceil((L + F) * RATE)), src = r.slice();
      if (seed) { const g = (await Promise.all(Array.from({ length: seed.kinds }, () => make(seed.dur, seed.fn, 1)))).map((b) => b.getChannelData(0)); for (let i = 0; i < seed.n; i++) { const d = g[i % g.length], at = Math.floor(Math.random() * (src.length - d.length)), v = seed.v * (0.25 + 0.75 * Math.random() ** 2); for (let k = 0; k < d.length; k++) src[at + k] += d[k] * v; } }
      const N = Math.floor(L * RATE), f = Math.floor(F * RATE), b = this.ctx.createBuffer(1, N, RATE), d = b.getChannelData(0); let p = 0.01; for (let i = 0; i < N; i++) { const k = Math.min(1, i / f); d[i] = src[i] * Math.sqrt(k) + (i < f ? src[N + i] * Math.sqrt(1 - k) : 0); p = Math.max(p, Math.abs(d[i])); } for (let i = 0; i < N; i++) d[i] *= 0.7 / p; this.beds[id] = { b };
    }
    this.ready = true; this.setBeds(this.mix);
  }
  /** Posuvníky z nastavení: celkovo, dabing, hudba a päť skupín zvukov, každý od 0 do 1. */
  setLevels(l) { Object.assign(this.levels, l); if (!this.levels.voice) this.hush(); if (this.ctx) this.mixAll(0.05); }
  mixAll(s) { const t = this.ctx.currentTime, L = this.levels, d = this.ducked, put = (b, v) => (s ? b.gain.setTargetAtTime(v, t, s) : (b.gain.value = v)); put(this.out, L.all); put(this.voice, 1.5 * L.voice); put(this.music, (d ? 0.07 : 0.16) * L.music); put(this.amb, (d ? 0.3 : 0.55) * L.amb); put(this.sfx, d ? 0.6 : 0.9); for (const k of GROUPS) put(this.group[k], L[k]); }
  setZone(z) { this.zone = z; this.bar = 0; this.ambT = 2; this.spotT = 4; if (this.wet) this.wet.gain.value = { podsvetie: 0.6, priepast: 0.7, hrad: 0.42, komnata: 0.7, ticho: 0.75 }[z] ?? 0.22; if (z === 'menu') this.setBeds({ vietor: 0.4 }); }
  /** Hlasitosť slučiek prostredia; slučka, ktorú nepočuť, sa zastaví. */
  setBeds(mix) {
    this.mix = mix; if (!this.ready) return; const t = this.ctx.currentTime;
    for (const [id, e] of Object.entries(this.beds)) { const v = mix[id] ?? 0; if (v > 0.01 && !e.src) { e.src = this.ctx.createBufferSource(); e.src.buffer = e.b; e.src.loop = true; e.g = this.ctx.createGain(); e.g.gain.value = 0; e.src.connect(e.g).connect(this.amb); e.src.start(t, Math.random() * e.b.duration); } if (!e.src) continue; e.g.gain.setTargetAtTime(v, t, 0.6); if (v <= 0.01) { e.quiet = (e.quiet ?? 0) + 1; if (e.quiet > 14) { e.src.stop(); e.src = null; e.quiet = 0; } } else e.quiet = 0; }
  }
  /** Občasné zvuky miesta: vtáky, vrany, pes, zvon, výheň, sova, kvapky, vzdychy. */
  ambience(dt) {
    if (!this.ear) return; const t = this.ctx.currentTime + 0.02, r = Math.random, calm = !(this.combat > 0), far = (list, v = 0.5) => { const n = list[Math.floor(r() * list.length)]; this.play(n, null, v * (0.5 + r() * 0.5), r() * 1.6 - 0.8, 1, groupOf(n) === 'animal' ? 'animal' : 'amb'); };
    if ((this.ambT -= dt) <= 0) { if (this.zone === 'les') { this.ambT = calm ? 0.5 + r() * 1.7 : 2 + r() * 3; this.song(t, Math.floor(r() * 5), 0.028 + r() * 0.05, r() * 1.6 - 0.8); } else if (this.zone === 'mesto' || this.zone === 'hrad') { this.ambT = (this.zone === 'hrad' ? 16 : 9) + r() * 13; this.caw(t, 0.1 + r() * 0.1, r() * 1.6 - 0.8); } else this.ambT = 5; }
    if ((this.spotT -= dt) <= 0 && calm) { const z = this.zone; this.spotT = z === 'podsvetie' || z === 'priepast' ? 1.5 + r() * 4 : 5 + r() * 9; if (z === 'mesto') far(['dog', 'hen', 'hen', 'creak', 'bell']); else if (z === 'les') far(['pecker', 'pecker', 'owl', 'creak', 'howl'], 0.4); else if (z === 'baziny') { this.spotT = 1.2 + r() * 3.5; far(['kvak', 'kvak', 'kvak', 'bubble', 'owl', 'flutter'], 0.5); } else if (z === 'mraz') far(['howl', 'crack', 'creak'], 0.35); else if (z === 'hrad') far(['chain', 'creak', 'owl', 'bell', 'horn'], 0.35); else if (z === 'podsvetie' || z === 'priepast') far(['moan', 'drip', 'bubble', 'bubble', 'crack'], 0.55); }
  }
  spot(pan) { const c = this.ctx, g = c.createGain(); if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.group.animal); } else g.connect(this.group.animal); return g; }

  /** Prehrá efekt. `pos` je miesto vo svete: podľa neho sa určí hlasitosť aj strana. `kind` je skupina z nastavení. */
  play(name, pos = null, v = 1, pan = 0, rate = 1, kind = groupOf(name)) {
    const c = this.ctx, l = this.bank[name]; if (!c || c.state !== 'running' || !l?.length || !(this.levels[kind] > 0)) return; const t = c.currentTime; if (t - (this.last[name] ?? -1) < 0.045) return;
    if (pos && this.ear) { const dx = pos.x - this.ear.x, dz = pos.z - this.ear.z, d = Math.hypot(dx, dz); if (d > HEAR) return; v *= 1 / (1 + (d / 5.5) ** 2); if (d > 1.2) pan = (-(dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) / d) * 0.75; }
    if (v < 0.02 || this.live > 26 || (this.live > 16 && v < 0.25)) return; this.last[name] = t; const s = c.createBufferSource(), g = c.createGain(); s.buffer = l[Math.floor(Math.random() * l.length)]; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = v; s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(this.group[kind]); } else g.connect(this.group[kind]); this.live++; s.onended = () => { this.live--; }; s.start();
  }

  /** V hre z jedného súboru ležia nahrávky za kódom. Kým sa nedočítajú, je dialóg bez hlasu. */
  voices() { return this.data ??= pack ?? (document.readyState === 'loading' ? null : document.getElementById('hlasy')?.firstChild?.data) ?? null; }
  /** Nahrávka repliky z balíka: [sľub zvuku, dĺžka v sekundách] alebo null, keď sa hrať nemá. */
  clip(who, text) {
    const e = index[voiceKey(who, text)], c = this.ctx, L = this.levels; if (!e || !c || c.state !== 'running' || !(L.voice > 0) || !(L.all > 0)) return null;
    const D = this.voices(); if (!D) return null; const at = (this.packAt ??= D.indexOf(',') + 1), raw = atob(D.slice(at + (e[0] / 3) * 4, at + ((e[0] + e[1]) / 3) * 4)), u = new Uint8Array(raw.length); for (let i = 0; i < u.length; i++) u[i] = raw.charCodeAt(i); return [c.decodeAudioData(u.buffer), e[2] / 1000];
  }
  /** Povie repliku a vráti jej dĺžku v sekundách; 0 znamená, že ostanú iba titulky. */
  say(who, text) {
    this.hush(); const q = this.clip(who, text), c = this.ctx; if (!q) return 0; const id = (this.sayId = (this.sayId ?? 0) + 1);
    q[0].then((b) => { if (this.sayId !== id) return; const s = (this.talk = c.createBufferSource()); s.buffer = b; s.connect(this.voice); s.onended = () => { if (this.sayId === id) this.duck(false); }; s.start(); }, () => { this.duck(false); }); this.duck(true); return q[1];
  }
  hush() { this.sayId = (this.sayId ?? 0) + 1; try { this.talk?.stop(); } catch { /* už dohral */ } this.talk = null; if (this.ctx) this.duck(false); }
  duck(on) { this.ducked = on; this.mixAll(0.15); }
  /** Šepot z miesta vo svete; hlasitosť sa mení so vzdialenosťou, hudbu nestlmí. */
  whisper(who, text) {
    this.unwhisper(); const q = this.clip(who, text), c = this.ctx; if (!q) return 0; const id = this.whisperId;
    q[0].then((b) => { if (this.whisperId !== id) return; const s = (this.hiss = c.createBufferSource()); this.hissGain ??= (() => { const g = c.createGain(); g.connect(this.voice); const r = c.createGain(); r.gain.value = 0.5; g.connect(r).connect(this.rev); return g; })(); s.buffer = b; s.connect(this.hissGain); s.start(); }, () => {}); return q[1];
  }
  whisperAt(v) { if (this.hissGain) this.hissGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
  unwhisper() { this.whisperId = (this.whisperId ?? 0) + 1; try { this.hiss?.stop(); } catch { /* už dohral */ } this.hiss = null; }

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
}
