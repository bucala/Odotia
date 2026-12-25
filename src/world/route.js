import { reached } from '../data/index.js';
import { dist2 } from '../core/math.js';

/** Miestnosť, v ktorej bod leží; mimo všetkých vráti najbližšiu. */
export function roomAt(rooms, p) { let best = null, bd = Infinity; for (const [id, [x0, z0, x1, z1]] of Object.entries(rooms)) { const d = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)); if (d < bd) { bd = d; best = id; } } return best; }

/** Dvere, cez ktoré treba prejsť ako prvé (hľadanie do šírky), alebo null v tej istej miestnosti. */
export function nextDoor({ rooms, doors }, from, to) {
  const a = roomAt(rooms, from), b = roomAt(rooms, to); if (a === b) return null; const seen = new Set([a]), queue = [[a, null]];
  while (queue.length) { const [r, first] = queue.shift(); for (const d of doors) if (d.rooms.includes(r)) { const n = d.rooms.find((x) => x !== r); if (seen.has(n)) continue; if (n === b) return first ?? d; seen.add(n); queue.push([n, first ?? d]); } }
  return null;
}

/** Prvý prechod na najkratšej otvorenej ceste do inej zóny (hľadanie do šírky), alebo null. */
export function nextPortal(zones, from, to, open = () => true) {
  const seen = new Set([from]), queue = [[from, null]];
  while (queue.length) { const [z, first] = queue.shift(); if (z === to) return first; for (const p of zones[z].portals) if (!seen.has(p.to) && !p.guard && open(p)) { seen.add(p.to); queue.push([p.to, first ?? p]); } }
  return null;
}

/** Bod, ku ktorému má viesť ukazovateľ: najprv dvere, potom cieľ. */
export function waypoint(def, h, t) {
  if (def.rooms) {
    const d = nextDoor(def, h, t); if (!d) return t; const [x, z] = d.pos, near = dist2(h, { x, z }) < 4.5;
    if (!near) return { x, z, h: 3, beam: 1 }; return d.side ? { x: x - Math.sign(h.x - x) * 2.5, z, h: 3, beam: 1 } : { x, z: z - Math.sign(h.z - z) * 2.5, h: 3, beam: 1 };
  }
  let best = null; for (const g of def.barriers ?? []) { const [x, z] = g.pos; if ((h.z - z) * (t.z - z) < 0 && (!best || Math.abs(h.z - z) < Math.abs(h.z - best.z))) best = { x, z: Math.hypot(h.x - x, h.z - z) < 4 ? z - Math.sign(h.z - z) * 2.5 : z, h: 3, beam: 1 }; } return best ?? t;
}
/** Miesto vozíka: ďalšie dostupné v poradí, ktoré nie je tam, kde práve stál. */
export function nextSpot(spots, i, step) { for (let k = 1; k <= spots.length; k++) { const j = (i + k) % spots.length; if (reached(step, spots[j][4])) return j; } return i; }
