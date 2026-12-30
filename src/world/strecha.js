/** Strecha domu ako plocha, po ktorej sa dá chodiť: hrebeň ide pozdĺž domu a boky klesajú. Rozmery sú rovnaké ako v `Kit.upper`. */
export function strecha(x, z, rot, w, d, floors = 2, plocha = false) {
  if (plocha) return { x, z, sin: Math.sin(rot), cos: Math.cos(rot), hx: w / 2 + 0.12, hz: d / 2 + 0.12, eave: 2.88 + (floors - 1) * 2.5, rise: 0 }; const o = 0.32 * (floors - 1); return { x, z, sin: Math.sin(rot), cos: Math.cos(rot), hx: w / 2 + o + 0.45, hz: d / 2 + o + 0.45, eave: 2.7 + (floors - 1) * 2.5, rise: Math.min(w, 9) * 0.52 + 0.5 };
}
/** Výška strechy v bode nad zemou domu; mimo nej -1. */
export function navrch(s, x, z) {
  const a = x - s.x, b = z - s.z, lx = Math.abs(a * s.cos - b * s.sin), lz = Math.abs(a * s.sin + b * s.cos); return lx > s.hx || lz > s.hz ? -1 : s.eave + s.rise * (1 - lx / s.hx);
}
/** Dá sa ponad prekážku preskočiť alebo preletieť? Stromy, nábytok, ohrady a domy áno; hradby, brány, voda a steny miestností nie. */
export const ponad = (c) => c.strecha !== undefined || (c.h >= 0.5 && (c.r !== undefined ? c.h <= 8 && !c.veza : c.h <= 1.65));
