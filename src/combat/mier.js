import { Vector3 } from 'three';
import { spodok, vrch } from './vyska.js';

const P = new Vector3();
/** Mierenie sa zastaví 82,5° nad aj pod obzorom, spolu teda 165°. */
export const UHOL = 82.5 * Math.PI / 180;
/** O koľko radiánov smie zameriavač minúť telo: myš presne, páčka a prst s pomocou. */
export const POMOC = { mys: 0.02, pad: 0.065, dotyk: 0.12 };

/**
 * Kam ukazuje zameriavač. `o` je oko kamery, `d` jednotkový smer, `min` vzdialenosť, za ktorou je už hrdina.
 * Vráti telo, na ktoré mieri, a presný bod: výška ostáva hráčova, do strany pomôže `pomoc`.
 */
export function zameraj(w, h, o, d, { min = 0, dosah = 45, pomoc = POMOC.mys, out }) {
  let best = null, score = Infinity, bt = dosah; const point = out.set(0, 0, 0), F = Math.hypot(d.x, d.z);
  let koniec = dosah; for (let t = Math.max(min, 0.5); t < dosah; t += 0.5) { P.copy(o).addScaledVector(d, t); if (P.y < w.map.heightAt(P.x, P.z) || w.map.solidAt(P, h.team)) { koniec = t; break; } }
  if (!h.up) for (const e of w.chars) {
    if (e.team === h.team || !e.active || e.immortal || e.up) continue; const a = spodok(e), b = vrch(e), x = e.pos.x - o.x, z = e.pos.z - o.z;
    let t = F > 0.12 ? (x * d.x + z * d.z) / (F * F) : ((a + b) / 2 - o.y) / d.y; if (t < min || t > koniec + 2) continue;
    const y = o.y + d.y * t, mimo = y < a ? a - y : y > b ? y - b : 0, bok = Math.hypot(o.x + d.x * t - e.pos.x, o.z + d.z * t - e.pos.z), D = Math.max(0, bok - e.radius) + mimo, smie = 0.12 + t * pomoc; if (D > smie) continue;
    const s = D / smie + t * 0.02; if (s < score) { score = s; best = e; bt = t; }
  }
  if (!best) { point.copy(o).addScaledVector(d, koniec); return null; }
  const a = spodok(best), b = vrch(best), y = o.y + d.y * bt; point.set(best.pos.x, Math.min(b - 0.06, Math.max(a + 0.08, y)), best.pos.z); return best;
}
