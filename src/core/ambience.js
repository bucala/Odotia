import data from '../data/ambience.json' with { type: 'json' };
import { clamp } from './math.js';

/** Zvuky, pri ktorých zviera zmĺkne, keď sa v okolí beží alebo bojuje. */
const SHY = new Set(['sykorka', 'drozd', 'pinka', 'cervienka', 'kukucka', 'pecker', 'owl', 'kvak', 'coo', 'howl']);
/**
 * Občasné zvuky miesta. Medzi dvoma zvukmi je vždy ticho, po zaznení má každý zdroj dlhý odpočinok a posledné dva sa neopakujú.
 * Príroda reaguje na hrdinu: pri boji a behu stíchne, a keď chvíľu postojí, ozve sa znova.
 */
export class Ambience {
  constructor(rnd = Math.random) { this.r = rnd; this.rest = {}; this.last = []; this.reply = null; this.peace = 0.6; this.t = 5; this.time = rnd() * 900; this.walked = 0; this.bush = 12; this.id = null; }
  between([a, b]) { return a + this.r() * (b - a); }
  zone(id) { if (id === this.id) return; this.id = id; this.reply = null; this.t = Math.max(3, this.between(data[id]?.ticho ?? [9, 9]) * 0.5); }
  /** Poryvy vetra: tri pomalé vlny, ktoré sa nikdy nezídu rovnako. 0 = bezvetrie, 1 = silný poryv. */
  gust() { const t = this.time; return clamp(0.42 + Math.sin(t / 5.3) * 0.2 + Math.sin(t / 12.7 + 2) * 0.24 + Math.sin(t / 31.1 + 4) * 0.2, 0, 1); }
  /** `s`: {speed, fight, water, zvony}; zvony v diaľke mlčia, kým ich v príbehu nerozozvučia. Vráti zoznam zvukov, ktoré majú práve zaznieť: {n, v, d, a} (vzdialenosť a smer od hrdinu). */
  tick(dt, s = {}) {
    const out = [], Z = data[this.id]; this.time += dt; const noisy = s.fight ? 0 : s.speed > 6 ? 0.35 : s.speed > 1 ? 0.75 : 1; this.peace += (noisy - this.peace) * Math.min(1, dt / (noisy < this.peace ? 0.8 : 9));
    for (const k in this.rest) if ((this.rest[k] -= dt) <= 0) delete this.rest[k]; if (!Z) return out;
    if (this.reply && (this.reply.t -= dt) <= 0) { if (this.peace > 0.5) out.push(this.reply.e); this.reply = null; }
    if (s.fight || (this.t -= dt * (0.25 + this.peace * 0.75)) > 0) return out; this.t = this.between(Z.ticho);
    const ok = Object.entries(Z.zdroje).filter(([n, e]) => !this.rest[n] && !this.last.includes(n) && !(n === 'bell' && !s.zvony) && !(e.voda && !(s.water > 0.25)) && !(e.vietor && this.gust() < 0.5) && !(SHY.has(n) && this.peace < 0.5)); if (!ok.length) return out;
    let q = this.r() * ok.reduce((a, [, e]) => a + e.w, 0); const [n, e] = ok.find(([, e]) => (q -= e.w) <= 0) ?? ok.at(-1); this.rest[n] = this.between(e.rest); this.last.push(n); while (this.last.length > Math.min(2, Object.keys(Z.zdroje).length - 1)) this.last.shift();
    const o = { n, v: e.v * (0.7 + this.r() * 0.3), d: this.between(e.d), a: this.r() * 6.28 }; out.push(o); if (this.r() < (e.ozvena ?? 0)) this.reply = { t: 2.5 + this.r() * 3.5, e: { ...o, v: o.v * 0.7, d: o.d * 1.3, a: o.a + 1.5 + this.r() * 3 } }; return out;
  }
  /** Chôdza mimo chodníka: občas zašuští krík. Vráti true, keď má zaznieť. */
  brush(step) { if ((this.walked += step) < this.bush) return false; this.walked = 0; this.bush = 11 + this.r() * 26; return true; }
}
