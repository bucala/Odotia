/** Zvuky, hudba aj dabing sú nahrávky v assets/zvuk, assets/hudba a assets/voice. Sama si hra vyrobí iba náhradnú hudbu bez siete. */
import { Ambience } from './ambience.js';
import { GROUPS, SFX, Synth, groupOf, levelsFrom } from './sounds.js';
import { voiceKey } from '../data/lines.js';
import { Packs } from './net.js';
import { Score } from './Score.js';
import index from '../assets/voice/hlasy.json';
import soundUrl from '../assets/zvuk/zvuky.bin?url';
import sounds from '../assets/zvuk/zvuky.json';

const VOICES = Object.entries(import.meta.glob('../assets/voice/hlasy/*.bin', { query: '?url', import: 'default', eager: true })).sort(([a], [b]) => (a < b ? -1 : 1)).map((x) => x[1]);
const SCORE = Object.fromEntries(Object.entries(import.meta.glob('../assets/hudba/*.mp3', { query: '?url', import: 'default', eager: true })).map(([p, u]) => [p.match(/([^/]+)\.mp3$/)[1], u]));
const MUSIC = { menu: [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]], mesto: [[50, 57, 65], [48, 55, 64], [46, 53, 62], [45, 52, 61]], les: [[52, 59, 67], [48, 55, 64], [50, 57, 66], [45, 52, 60]], hrad: [[45, 52, 60], [41, 48, 57], [43, 50, 58], [40, 47, 56]], komnata: [[50, 57, 62], [46, 53, 62], [48, 55, 64], [45, 57, 61]], hviezdy: [[52, 59, 66], [50, 57, 64], [48, 55, 62], [47, 54, 62]], kaplnka: [[45, 52, 59], [43, 50, 58], [41, 48, 57], [40, 47, 55]], vyhna: [[38, 45, 50], [36, 43, 48], [41, 48, 53], [38, 45, 53]], podsvetie: [[38, 45, 53], [39, 46, 51], [36, 43, 51], [37, 44, 50]], ticho: [[34, 41, 49], [33, 40, 48], [36, 43, 48], [32, 39, 47]], svadba: [[55, 59, 62], [48, 55, 64], [52, 59, 67], [50, 57, 66]], pristav: [[50, 57, 64], [48, 55, 62], [43, 50, 59], [45, 52, 60]], arena: [[45, 52, 57], [41, 48, 57], [43, 50, 55], [40, 47, 52]], priepast: [[33, 40, 46], [34, 41, 45], [31, 38, 46], [32, 39, 44]] };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

const RATE = 24000, HEAR = 26, FADE = 1.2;

export class Audio {
  constructor() { this.levels = levelsFrom(); this.ducked = false; this.last = {}; this.combat = 0; this.bank = {}; this.beds = {}; this.mix = {}; this.live = 0; this.ear = null; this.yaw = 0; this.speech = new Packs(VOICES, 10); this.samples = new Packs([soundUrl], 1); this.nature = new Ambience(); this.scene = {}; this.perch = () => null; }
  start() {
    if (this.ctx) { if (!document.hidden) this.ctx.resume?.(); return; }
    const AC = window.AudioContext ?? window.webkitAudioContext; if (!AC) return;
    const c = (this.ctx = new AC()), bus = (v) => { const g = c.createGain(); g.gain.value = v; g.connect(this.out); return g; }; this.out = c.createGain(); this.out.gain.value = this.levels.all; const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; this.out.connect(comp).connect(c.destination);
    const len = c.sampleRate * 2, b = (this.noise = c.createBuffer(1, len, c.sampleRate)), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; } this.rev = c.createConvolver(); this.rev.buffer = ir; this.wet = bus(0.3); this.rev.connect(this.wet);
    this.sfx = bus(0.9); this.amb = bus(0.55); this.group = Object.fromEntries(GROUPS.map((k) => { const g = c.createGain(); g.connect(this.sfx); return [k, g]; })); this.voice = bus(1.5); this.music = bus(0.16); this.tune = bus(0.5); this.score = new Score(c, this.tune, SCORE); this.score.unlock(); this.score.set({ zone: this.zone ?? 'menu', ...this.mood }); this.mixAll(0); this.music.connect(this.rev); this.send = c.createGain(); this.send.gain.value = 0.35; this.sfx.connect(this.send).connect(this.rev);
    this.next = c.currentTime + 0.1; this.bar = 0; this.timer = setInterval(() => this.schedule(), 400); document.addEventListener('visibilitychange', () => { this.rests(); return document.hidden ? c.suspend?.() : c.resume?.(); }); this.cook();
  }
  /** Pripraví zvuky na pozadí: recepty vyrenderuje, nahrávky dekóduje. Slučky prostredia počkajú, kým ich treba. */
  async cook() {
    const OC = window.OfflineAudioContext ?? window.webkitOfflineAudioContext; if (!OC) return; const n = this.noise.getChannelData(0);
    const make = async (dur, fn, gain) => { const c = new OC(1, Math.ceil(dur * RATE), RATE), nb = c.createBuffer(1, n.length, RATE), g = c.createGain(); nb.getChannelData(0).set(n); g.gain.value = 0.8; g.connect(c.destination); fn(new Synth(c, g, nb)); const b = await c.startRendering(), d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) p = Math.max(p, Math.abs(d[i])); if (p > 0) for (let i = 0, k = gain / p; i < d.length; i++) d[i] *= k; return b; };
    const run = async (jobs) => { while (jobs.length) await Promise.all(jobs.splice(0, 12).map((j) => j().catch(() => {}))); };
    // dekodér s nízkou frekvenciou drží v pamäti polovicu toho, čo by držal zvukový výstup telefónu
    this.decoder = new OC(1, 1, RATE); await run(Object.entries(SFX).flatMap(([id, [dur, vol, fn, count]]) => { this.bank[id] = []; return Array.from({ length: count }, () => async () => this.bank[id].push(await make(dur, fn, vol))); }));
    try { await this.samples.load(0); } catch { return; }
    this.ready = true; this.setBeds(this.mix); await run(Object.entries(sounds.zvuky).flatMap(([id, l]) => { this.bank[id] = []; return l.map((e) => async () => { const b = await this.decode(e), d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.006) i++; b.at = Math.max(0, i / b.sampleRate - 0.006); this.bank[id].push(b); }); })); this.cooked = true;
  }
  async decode(e) { const u = await this.samples.cut([0, ...e]); return new Promise((ok, no) => { const p = this.decoder.decodeAudioData(u, ok, no); p?.catch?.(no); }); }
  /** Slučka bez počuteľného švu: koniec nahrávky sa prelína do jej začiatku. */
  async loop(e) { const r = await this.decode(e), k = r.sampleRate, s = r.getChannelData(0).subarray(Math.floor(k * 0.06)), f = Math.floor(FADE * k), N = s.length - f - Math.floor(k * 0.05), b = this.ctx.createBuffer(1, N, k), d = b.getChannelData(0); for (let i = 0; i < N; i++) { const q = Math.min(1, i / f); d[i] = i < f ? s[i] * Math.sqrt(q) + s[N + i] * Math.sqrt(1 - q) : s[i]; } return b; }
  /** Posuvníky z nastavení: celkovo, dabing, hudba a päť skupín zvukov, každý od 0 do 1. */
  setLevels(l) { Object.assign(this.levels, l); if (!this.levels.voice) this.hush(); if (this.ctx) { this.mixAll(0.05); this.rests(); } }
  rests() { const stop = document.hidden || !this.levels.music || !this.levels.all; if (this.score && stop === this.score.on) this.score.hold(stop); }
  /** Hudobná situácia: boj, boss, dom alebo záver príbehu. */
  setMood(m) { this.mood = { ...this.mood, ...m }; this.score?.set(m); }
  mixAll(s) { const t = this.ctx.currentTime, L = this.levels, d = this.ducked, put = (b, v) => (s ? b.gain.setTargetAtTime(v, t, s) : (b.gain.value = v)); put(this.out, L.all); put(this.voice, 1.5 * L.voice); put(this.music, (d ? 0.07 : 0.16) * L.music); put(this.tune, (d ? 0.2 : 0.5) * L.music); put(this.amb, (d ? 0.3 : 0.55) * L.amb); put(this.sfx, d ? 0.6 : 0.9); for (const k of GROUPS) put(this.group[k], L[k]); }
  setZone(z) { this.zone = z; this.bar = 0; this.setMood({ zone: z, fight: false, boss: false, home: null, end: null, band: null }); if (this.wet) this.wet.gain.value = { podsvetie: 0.6, chodba: 0.65, tunel: 0.7, jaskyna: 0.6, priepast: 0.7, hrad: 0.42, komnata: 0.7, hviezdy: 0.75, kaplnka: 0.8, pyramida: 0.65, vyhna: 0.55, ticho: 0.75 }[z] ?? 0.22; this.place(z); if (z === 'menu') this.setBeds({ vietor: 0.4 }); }
  /** Miesto v zóne (hora, sieň, dom), podľa ktorého sa vyberajú občasné zvuky. */
  place(id) { this.nature.zone(id); }
  /** Hlasitosť slučiek prostredia; slučka, ktorú nepočuť, sa zastaví. */
  setBeds(mix) {
    this.mix = mix; if (!this.ready) return; const t = this.ctx.currentTime;
    for (const id in sounds.slucky) {
      const v = mix[id] ?? 0, e = (this.beds[id] ??= {}); if (v > 0.01 && !e.b) { e.b = 1; this.loop(sounds.slucky[id]).then((b) => { e.b = b; }, () => {}); continue; } if (!(e.b instanceof AudioBuffer)) continue;
      if (v > 0.01 && !e.src) { e.src = this.ctx.createBufferSource(); e.src.buffer = e.b; e.src.loop = true; e.src.playbackRate.value = 0.96 + Math.random() * 0.08; e.g = this.ctx.createGain(); e.g.gain.value = 0; e.src.connect(e.g).connect(this.amb); e.src.start(t, Math.random() * e.b.duration); } if (!e.src) continue;
      e.g.gain.setTargetAtTime(v, t, 0.9); e.quiet = v > 0.01 ? 0 : (e.quiet ?? 0) + 1; if (e.quiet > 14) { e.src.stop(); this.beds[id] = {}; }
    }
  }
  /** Občasné zvuky miesta vyberá Ambience; znejú z diaľky, tlmene a s ozvenou priestoru. */
  ambience(dt) { if (this.ear) for (const e of this.nature.tick(dt, this.scene)) this.afar(e); }
  afar({ n, v, d, a }) {
    const c = this.ctx, b = this.pick(n), kind = groupOf(n), at = this.perch(n); if (!b || !(this.levels[kind] > 0)) return; let x = Math.cos(a) * d, z = Math.sin(a) * d; if (at) { x = at.x - this.ear.x; z = at.z - this.ear.z; d = Math.hypot(x, z); }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner?.() ?? c.createGain(), r = c.createGain(); s.buffer = b; s.playbackRate.value = 0.94 + Math.random() * 0.12; f.type = 'lowpass'; f.frequency.value = 11000 / (1 + d / 22); g.gain.value = v / (1 + (d / 26) ** 2); if (p.pan) p.pan.value = (-(x * Math.cos(this.yaw) - z * Math.sin(this.yaw)) / Math.max(1, d)) * 0.8; r.gain.value = Math.min(0.6, d / 60);
    s.connect(f).connect(g).connect(p).connect(this.group[kind]); g.connect(r).connect(this.group[kind === 'amb' ? 'amb' : 'animal']); s.start(0, b.at ?? 0);
  }
  /** Náhodná obmena zvuku, nikdy nie tá istá dvakrát po sebe. */
  pick(name) { const l = this.bank[name]; if (!l?.length) return null; let b; do b = l[Math.floor(Math.random() * l.length)]; while (l.length > 1 && b === this.was?.[name]); (this.was ??= {})[name] = b; return b; }

  /** Za koľko sekúnd sa zvuk naozaj ozve z reproduktora (na telefóne to býva citeľné). */
  get oneskorenie() { const c = this.ctx; return c ? Math.min(0.18, (c.baseLatency || 0) + (c.outputLatency || 0)) : 0; }
  /** Prehrá efekt. `pos` je miesto vo svete: podľa neho sa určí hlasitosť aj strana. `kind` je skupina z nastavení. Zvon, na ktorý niekto zazvoní, nepatrí k tichému okoliu, inak by ho nebolo počuť. */
  play(name, pos = null, v = 1, pan = 0, rate = 1, kind = name === 'bell' || name === 'tupyzvon' ? 'other' : groupOf(name)) {
    const c = this.ctx; if (!c || c.state !== 'running' || !this.bank[name]?.length || !(this.levels[kind] > 0)) return; const t = c.currentTime; if (t - (this.last[name] ?? -1) < 0.045) return;
    if (pos && this.ear) { const dx = pos.x - this.ear.x, dz = pos.z - this.ear.z, d = Math.hypot(dx, dz); if (d > HEAR) return; v *= 1 / (1 + (d / 5.5) ** 2); if (d > 1.2) pan = (-(dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) / d) * 0.75; }
    if (v < 0.02 || this.live > 26 || (this.live > 16 && v < 0.25)) return; this.last[name] = t; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.pick(name); s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = v; s.connect(g); if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(this.group[kind]); } else g.connect(this.group[kind]); this.live++; s.onended = () => { this.live--; }; s.start(0, s.buffer.at ?? 0);
  }

  /** Nahrávka repliky z balíka: [sľub zvuku, dĺžka v sekundách] alebo null, keď sa hrať nemá. */
  clip(who, text) {
    const e = index[voiceKey(who, text)], c = this.ctx, L = this.levels; if (!e || !c || c.state !== 'running' || !(L.voice > 0) || !(L.all > 0)) return null;
    return [this.speech.cut(e).then((u) => c.decodeAudioData(u)), e[3] / 1000];
  }
  /** Balíček s ďalšou replikou stiahne vopred, aby medzi vetami nevznikla pauza. */
  expect(who, text) { const e = index[voiceKey(who, text)]; if (e && this.ctx && this.levels.voice > 0) this.speech.load(e[0]).catch(() => {}); }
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

  schedule() {
    const c = this.ctx; if (c.state !== 'running') return; this.ambience(0.4); this.score.tick(0.4); if (!this.score.silent) { this.next = c.currentTime + 0.1; return; } if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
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
