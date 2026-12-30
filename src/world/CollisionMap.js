import { clamp, dist2 } from '../core/math.js';
import { navrch, ponad } from './strecha.js';

const CELL = 8, NONE = Object.freeze([]), L = [0, 0, 0, 0], Q = { x: 0, z: 0 };

// `L` a `Q` sú spoločné pracovné polia: tieto funkcie bežia tisíckrát za snímku a nemajú vytvárať odpad.
/** Kolízie v rovine XZ. Kruh: {x,z,r,h}; kváder: {x,z,hx,hz,rot,h}. `team` prepúšťa vlastnú stranu. */
export class CollisionMap {
  constructor({ bounds, height = () => 0 }) { this.bounds = bounds; this.heightAt = height; this.grid = new Map(); this.statics = []; this.dynamic = []; }

  add(col) {
    this.statics.push(col);
    const R = col.r ?? Math.hypot(col.hx, col.hz);
    for (let i = Math.floor((col.x - R - 1.5) / CELL); i <= Math.floor((col.x + R + 1.5) / CELL); i++)
      for (let j = Math.floor((col.z - R - 1.5) / CELL); j <= Math.floor((col.z + R + 1.5) / CELL); j++) {
        const k = i * 1000 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(col);
      }
    return col;
  }
  /** Zapamätá si, čo patrí ku kraju samému. `vrat` potom odstráni kolízie obyvateľov a predmetov, vyvalené stromy ostanú vyvalené. */
  znacka() { this.zaklad = [...this.statics]; this.nadhlavou = this.over; return this; }
  vrat() { const mam = new Set(this.statics), L = this.zaklad.filter((c) => mam.has(c)); this.statics = []; this.grid.clear(); this.dynamic = []; for (const c of L) this.add(c); this.zaklad = L; delete this.tower; delete this.strop; this.over = this.nadhlavou; }
  removeStatic(col) { this.statics = this.statics.filter((c) => c !== col); for (const [k, l] of this.grid) this.grid.set(k, l.filter((c) => c !== col)); }
  near(x, z) { return this.grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) ?? NONE; }
  /** Vo veži s točitými schodmi je nad sebou viac výšok, rozhodne tá, na ktorej postava práve stojí. */
  ground(p) { p.y = this.tower?.has(p) ? this.tower.floor(p) : this.heightAt(p.x, p.z); return p; }

  /** Najvyššia plocha pod nohami, na ktorú sa z výšky `y` dá postaviť: zem, debna, stôl alebo strecha. Vežu si rieši `tower`. */
  floorAt(p, y) {
    if (this.tower?.has(p)) return this.tower.floor(p); const zem = this.heightAt(p.x, p.z); let v = zem; if (y - zem < 0.3) return v; const N = this.near(p.x, p.z);
    for (let i = 0; i < N.length; i++) { const c = N[i]; if (c.voda || !ponad(c)) continue; let h; if (c.strecha) { h = navrch(c.strecha, p.x, p.z); if (h < 0) continue; h += c.zem; } else if (c.h > 1.65 || !inside(p.x, p.z, c, 0.08)) continue; else h = (c.zem ??= this.heightAt(c.x, c.z)) + c.h; if (h > v && h <= y + (c.strecha ? 0.9 : 0.3)) v = h; }
    return v;
  }
  /** Je postava s nohami vo výške `y` už nad prekážkou? */
  nad(c, p, y) { if (y === undefined || !ponad(c)) return false; c.zem ??= this.heightAt(c.x, c.z); const s = c.strecha; return y >= c.zem + (s ? Math.max(s.eave, navrch(s, p.x, p.z)) - 0.9 : c.h - 0.1); }

  /** `y` je výška nôh toho, kto skáče alebo letí; bez nej platí každá prekážka. */
  resolve(p, r, team, y) {
    if (this.tower?.resolve(p, r)) return p; const hrdina = y !== undefined && !this.suchy; // iba hrdina bez koňa smie do hlbokej vody a nad more
    for (let it = 0; it < 2; it++) {
      const N = this.near(p.x, p.z), D = this.dynamic; for (let i = 0; i < N.length; i++) if (!N[i].veza && !(hrdina && N[i].voda) && !N[i].most?.(p) && !(y !== undefined && this.nad(N[i], p, y))) push(p, r, N[i]);
      for (let i = 0; i < D.length; i++) if (D[i].team !== team) push(p, r, D[i]);
    }
    const b = this.bounds;
    if (b.r) { const d = Math.hypot(p.x, p.z), R = (d > b.r - r && b.rim ? b.rim(p.x, p.z) : b.r) - r; if (d > R && !(hrdina && d < b.more)) { if (b.spoj) b.spoj(p, r, p.x * R / d, p.z * R / d, hrdina); else { p.x *= R / d; p.z *= R / d; } } }
    else if (b.walk) this.clampWalk(p, r, b.walk);
    else { const x = clamp(p.x, -b.x + r, b.x - r), z = clamp(p.z, -b.z + r, b.z - r); if (x !== p.x || z !== p.z) { if (b.spoj) b.spoj(p, r, x, z, hrdina); else { p.x = x; p.z = z; } } }
    return p;
  }

  clampWalk(p, r, areas) {
    let best = null, bd = Infinity;
    for (const a of areas) {
      let x, z;
      if (a.c) { const dx = p.x - a.c[0], dz = p.z - a.c[1], d = Math.hypot(dx, dz), R = a.r - r; if (d <= R) return; x = a.c[0] + dx / d * R; z = a.c[1] + dz / d * R; }
      else { const [x0, z0, x1, z1] = a.rect; const s = a.side ? 0 : r, e = r - s; x = clamp(p.x, x0 + s, x1 - s); z = clamp(p.z, z0 + e, z1 - e); if (x === p.x && z === p.z) return; }
      const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = [x, z]; }
    }
    p.x = best[0]; p.z = best[1];
  }

  solidAt(p, team) {
    const base = this.heightAt(p.x, p.z), N = this.near(p.x, p.z);
    for (let i = 0; i < N.length; i++) { const c = N[i]; if (p.y - (c.y ?? base) < (c.strecha ? Math.max(c.strecha.eave, navrch(c.strecha, p.x, p.z)) : c.h) && inside(p.x, p.z, c, 0)) return true; }
    for (const c of this.dynamic) if (c.team !== team && p.y - c.y < c.h && inside(p.x, p.z, c, 0.15)) return true;
    return false;
  }

  blocked(p, yaw, dist, r, team) {
    const s = Math.sin(yaw), k = Math.cos(yaw), q = Q;
    for (let d = 0.6; d <= dist; d += 0.7) {
      q.x = p.x + s * d; q.z = p.z + k * d;
      const N = this.near(q.x, q.z), D = this.dynamic; for (let i = 0; i < N.length; i++) if (inside(q.x, q.z, N[i], r) && !N[i].most?.(q)) return true;
      for (let i = 0; i < D.length; i++) if (D[i].team !== team && inside(q.x, q.z, D[i], r)) return true;
      if (this.bounds.walk) { const o = { ...q }; this.clampWalk(o, r, this.bounds.walk); if (Math.abs(o.x - q.x) + Math.abs(o.z - q.z) > 0.01) return true; }
    }
    return false;
  }

  rayBlocked(a, b) {
    const d = dist2(a, b), n = Math.ceil(d / 0.8);
    for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; const N = this.near(x, z); for (let j = 0; j < N.length; j++) if (N[j].h > 1.4 && inside(x, z, N[j], 0)) return true; }
    return false;
  }
}

function local(px, pz, c) { const s = Math.sin(c.rot ?? 0), k = Math.cos(c.rot ?? 0), dx = px - c.x, dz = pz - c.z; L[0] = dx * k - dz * s; L[1] = dx * s + dz * k; L[2] = s; L[3] = k; return L; }
export function inside(px, pz, c, r) {
  if (c.r !== undefined) return Math.hypot(px - c.x, pz - c.z) < c.r + r;
  local(px, pz, c); return Math.abs(L[0]) < c.hx + r && Math.abs(L[1]) < c.hz + r;
}
function push(p, r, c) {
  if (c.r !== undefined) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = c.r + r; if (d < R) { const k = d > 1e-4 ? R / d : 0; p.x = c.x + (k ? dx * k : R); p.z = c.z + (k ? dz * k : 0); } return; }
  local(p.x, p.z, c); const lx = L[0], lz = L[1], s = L[2], k = L[3];
  const qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz); let nx = lx, nz = lz;
  if (qx === lx && qz === lz) { const ex = c.hx - Math.abs(lx), ez = c.hz - Math.abs(lz); if (ex < ez) nx = Math.sign(lx || 1) * (c.hx + r); else nz = Math.sign(lz || 1) * (c.hz + r); }
  else { const dx = lx - qx, dz = lz - qz, d = Math.hypot(dx, dz); if (d >= r) return; nx = qx + dx / d * r; nz = qz + dz / d * r; }
  p.x = c.x + nx * k + nz * s; p.z = c.z - nx * s + nz * k;
}
