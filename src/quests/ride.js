import { roomAt } from '../world/route.js';

const OUT = new Set(['mesto', 'les', 'hrad', 'baziny', 'mraz', 'pust', 'pristav', 'gladiotia', 'bezmena']), YARD = new Set(['predhradie', 'dolne', 'horne', 'zahrady']);
/** Smie sem kôň? Pod holé nebo a na nádvoria áno, do domov, siení a nočnej naháňačky nie. */
export function openAir({ zone: z, homes, thief, hero, veza }) { return !!z?.def && OUT.has(z.id) && !homes.now && !veza?.in && !thief.night && (!z.def.rooms || YARD.has(roomAt(z.def.rooms, hero.pos))); }

/** Rovnováha na divom koni: náklon sa sám zväčšuje, hráč ho vyrovnáva. Vráti -1 pri páde, 1 po vydržaní, inak 0. */
export function balance(s, input, dt, hold) {
  s.t += dt; const k = Math.min(1, s.t / 1.2); s.v += (s.b * 2.1 + (Math.sin(s.t * 1.9 + s.seed) + Math.sin(s.t * 3.7 + s.seed * 2) * 0.7) * 1.15 * k + input * 5.2 - s.v * 1.6) * dt; s.b += s.v * dt; if (Math.abs(s.b) >= 1) return -1; return s.t >= hold ? 1 : 0;
}
