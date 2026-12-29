/** Tvary krajov pre mapu a minimapu. Jednotka je meter, stred kraja je v nule. Obrázky krajov sú skutočné zábery hry (tools/mapa). */
import { rimAt } from '../../world/forest.js';

const inHome = (H, x, z, e = 0.6) => H.some((h) => { const a = (h.pos[2] ?? 0) * Math.PI / 180, dx = x - h.pos[0], dz = z - h.pos[1], u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(u) < h.size[0] / 2 + e && Math.abs(v) < h.size[1] / 2 + e; });
/** Z kolízií nechá iba to, čo patrí na mapu: múry, veže, skaly, stromy a vodu. Vnútro domov nie. */
export const dolezite = (def, L) => L.filter(([x, z, r, hx, hz, , h]) => !inHome(def.homes ?? [], x, z) && (r ? (h < 0.6 ? r > 2 : h > 4.5 && r < 0.6 ? true : r > 1.3 && h > 1) : Math.max(hx, hz) > 1.7 && h > 2));
/** O koľko metrov je bod za hranicou kraja (vnútri 0 alebo menej). */
export function zaKrajom(id, B, x, z) { const d = Math.hypot(x, z); if (id === 'les') return d - rimAt(x, z); if (B.r) return d - B.r; if (B.walk) return Math.min(...B.walk.map((a) => (a.c ? Math.hypot(x - a.c[0], z - a.c[1]) - a.r : Math.max(a.rect[0] - x, x - a.rect[2], a.rect[1] - z, z - a.rect[3])))); return Math.max(Math.abs(x) - B.x, Math.abs(z) - B.z); }
/** Patrí bod do kraja? */
export const vKraji = (id, def, x, z, e = 0) => zaKrajom(id, def.bounds, x, z) < e;
