import music from '../data/music.json' with { type: 'json' };
import { grab } from './net.js';

/** Čo má práve hrať: záver, boss, boj, kapela, alebo miesto. */
export function wanted({ zone, home, fight, boss, end, band, stol }) {
  if (end) return { list: music.places[music.endings[end]] ?? music.places.zly, kind: 'end' };
  if (boss) return { list: [music.boss], kind: 'fight' };
  if (fight) return { list: [music.fight[zone] ?? 'boj1'], kind: 'fight' };
  if (band) return { list: [band], kind: 'calm' };
  if (stol) return { list: music.places.dama, kind: 'calm' };
  return { list: music.places[home === 'krcma' ? 'krcma' : zone] ?? music.places.menu, kind: 'calm' };
}
const LINGER = 4, SEAM = 2.6, FIERCE = new Set([music.boss, ...Object.values(music.fight)]);
const HUSH = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

/** Hudba hry. Skladby sa prehrávajú priebežne z dvoch prehrávačov, ktoré sa navzájom prelínajú, takže dekódovaná nahrávka nikdy nie je v pamäti celá. */
export class Score {
  constructor(ctx, out, files) { this.c = ctx; this.files = files; this.tapes = new Map(); this.decks = [0, 1].map(() => { const el = document.createElement('audio'); el.preload = 'auto'; const g = ctx.createGain(); g.gain.value = 0; ctx.createMediaElementSource(el).connect(g).connect(out); return { el, g, track: null }; }); this.at = 0; this.spot = {}; this.turn = {}; this.key = ''; this.calmT = 0; this.rest = 0; this.fails = 0; this.state = { zone: 'menu' }; this.on = true; }
  /** iPhone dovolí prehrávaču zvuk, iba ak ho prvý raz spustil dotyk. */
  unlock() { for (const d of this.decks) { d.el.src = HUSH; d.el.play()?.catch(() => {}); } }
  /** Bez siete hrá náhradná hudba, ktorú si hra skladá sama. */
  get silent() { return this.fails > 2; }
  get now() { return this.decks[this.at]; }
  set(state) { Object.assign(this.state, state); }
  tick(dt) {
    if (!this.on) return; if (this.silent) { this.off = (this.off ?? 0) + dt; if (this.off < 90) return; this.off = 0; this.fails = 2; this.key = ''; } const w = wanted(this.state);
    if (w.kind === 'calm' && this.kind === 'fight') { this.calmT += dt; if (this.calmT < LINGER) return this.keep(dt); } this.calmT = 0; // boj doznie, aby sa hudba nestriedala pri každom vlkovi
    const key = w.list.join(); if (key !== this.key) { const soft = w.kind === 'fight' ? 0.7 : 2.4; this.key = key; this.kind = w.kind; this.list = w.list; this.rest = 0; this.play(this.next(), soft); return; } this.keep(dt);
  }
  next() { const l = this.list, i = (this.turn[this.key] ?? Math.floor(Math.random() * l.length)) % l.length; return l[i]; }
  keep(dt) {
    if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) this.play(this.next(), 2.5); return; } const d = this.now, { currentTime: t, duration: n } = d.el; if (!d.track || !d.ready || !(n > 0)) return;
    const loop = this.kind === 'fight' || music.loop.includes(d.track); if (loop && t > n - SEAM) { this.spot[d.track] = 0; this.play(d.track, SEAM); } else if (!loop && (d.el.ended || t > n - 0.3)) { this.spot[d.track] = 0; this.turn[this.key] = this.list.indexOf(d.track) + 1; const [a, b] = music.pause; d.track = null; this.rest = a + Math.random() * (b - a); }
  }
  /** Plynulý prechod na skladbu; pokojná hudba pokračuje tam, kde ju prerušil boj. */
  play(track, fade) {
    const old = this.now, t = this.c.currentTime; if (old.track && old.ready) this.spot[old.track] = FIERCE.has(old.track) ? 0 : old.el.currentTime; old.g.gain.cancelScheduledValues(t); old.g.gain.setTargetAtTime(0, t, fade / 3); clearTimeout(old.stop); old.track = null; old.stop = setTimeout(() => { if (!old.track) old.el.pause(); }, fade * 1600);
    this.at ^= 1; const d = this.now; clearTimeout(d.stop); d.track = track; d.ready = false; const from = music.band.includes(track) ? 0 : this.spot[track] ?? 0; const lost = () => { if (d.track !== track) return; this.fails++; d.track = null; this.rest = 6; }; d.el.onloadedmetadata = () => { if (d.track === track && from > 1 && from < d.el.duration - 20) d.el.currentTime = from; }; d.el.onplaying = () => { this.fails = 0; }; d.el.onerror = lost;
    d.g.gain.cancelScheduledValues(t); d.g.gain.setTargetAtTime(0, t, 0.01);
    this.tape(track).then((src) => {
      if (this.now !== d || d.track !== track || d.ready) return; d.ready = true; d.el.src = src; d.g.gain.setTargetAtTime(1, this.c.currentTime + 0.05, fade / 3);
      if (this.on) d.el.play()?.catch((e) => { if (e.name === 'NotAllowedError' && d.track === track) { d.track = null; this.rest = 2; } });
    }, lost);
  }
  /** Skladba sa stiahne raz a potom sa berie z pamäte prehliadača; prehrávač by si ju po každom vydaní hry pýtal znova. */
  tape(track) {
    let p = this.tapes.get(track); if (p) this.tapes.delete(track); else { p = grab(this.files[track], 2).then((b) => URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }))); p.catch(() => { if (this.tapes.get(track) === p) this.tapes.delete(track); }); } this.tapes.set(track, p);
    for (const [k, q] of this.tapes) { if (this.tapes.size <= 4) break; if (this.decks.some((d) => d.track === k)) continue; this.tapes.delete(k); q.then((u) => URL.revokeObjectURL(u), () => {}); } return p;
  }
  /** Skrytá stránka alebo nulová hlasitosť: prehrávače stoja a nič nesťahujú. */
  hold(stop) { this.on = !stop; const d = this.now; if (stop) for (const q of this.decks) q.el.pause(); else if (d.track && d.ready) d.el.play()?.catch(() => {}); }
}
