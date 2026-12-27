import { BufferGeometry, BufferAttribute } from 'three';

/** Veľkosti buniek v metroch. Úroveň sa vyberá tak, aby bola bunka na obrazovke menšia než asi pixel a pol. */
export const CELLS = [0, 0.013, 0.028, 0.06, 0.12];
/** Zjednodušený model: vrcholy v jednej bunke s podobnou farbou, normálou a kosťou zastúpi jeden z nich. Dáta vrcholov sú spoločné, pribudne iba zoznam trojuholníkov. */
export function simplify(g, cell) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color?.array, cs = g.attributes.color?.itemSize ?? 3, m = g.attributes.aMR?.array, si = g.attributes.skinIndex.array, ix = g.index.array, N = p.length / 3, rep = new Uint32Array(N), size = 1 << Math.ceil(Math.log2(N * 2)), head = new Int32Array(size).fill(-1), A = new Int32Array(N), B = new Int32Array(N), k = 1 / cell;
  for (let i = 0; i < N; i++) {
    const a = i * 3, x = Math.floor(p[a] * k) & 2047, y = Math.floor(p[a + 1] * k) & 1023, z = Math.floor(p[a + 2] * k) & 2047; A[i] = x | (y << 11) | ((z & 1023) << 21);
    const q = Math.abs(n[a]) > Math.abs(n[a + 1]) ? (Math.abs(n[a]) > Math.abs(n[a + 2]) ? 0 : 2) : Math.abs(n[a + 1]) > Math.abs(n[a + 2]) ? 1 : 2; let e = q * 2 + (n[a + q] > 0 ? 1 : 0); if (c) e |= (Math.min(7, c[i * cs] * 6) << 3) | (Math.min(7, c[i * cs + 1] * 6) << 6) | (Math.min(7, c[i * cs + 2] * 6) << 9); if (m) e |= ((m[i * 4 + 3] & 7) << 12) | ((m[i * 4 + 2] > 0.3 ? 1 : 0) << 15); B[i] = e | (si[i * 4] << 16);
    let h = (Math.imul(A[i], 0x9e3779b1) ^ Math.imul(B[i], 0x85ebca6b)) >>> 0; h = (h ^ (h >>> 15)) & (size - 1); while (head[h] >= 0 && (A[head[h]] !== A[i] || B[head[h]] !== B[i])) h = (h + 1) & (size - 1); if (head[h] < 0) head[h] = i; rep[i] = head[h];
  }
  const out = new Uint32Array(ix.length); let o = 0; for (let i = 0; i < ix.length; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], d = rep[ix[i + 2]]; if (a !== b && b !== d && a !== d) { out[o++] = a; out[o++] = b; out[o++] = d; } }
  return out.slice(0, o);
}
export function lods(g) {
  if (g.userData.lods) return g.userData.lods; const L = [g]; g.userData.lods = L; if (!g.index || !g.attributes.skinIndex || g.userData.shells || g.index.count < 900) return L;
  for (const c of CELLS.slice(1)) { const ix = simplify(g, c), q = new BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.morphAttributes = g.morphAttributes; q.morphTargetsRelative = g.morphTargetsRelative; q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; q.setIndex(new BufferAttribute(ix, 1)); L.push(q); }
  return L;
}
/** `ppm` je počet bodov obrazu na meter v mieste postavy. */
export const FINE = { k: 1 }; // násobok jemnosti podľa kvality obrazu
/** Postavy z príhod (kapela, kostol, zvieratá): vzdialené a tie za kamerou sa nekreslia, ostatné dostanú toľko detailov, koľko vidno. Boj a dedinčania majú vlastné pravidlá (`own`). */
export function cullRigs(rigs, cam, fx, fz, ppm, far, talk) {
  for (const r of rigs) { if (r.own) continue; const e = r.group.matrixWorld.elements, x = e[12] - cam.x, z = e[14] - cam.z, d = Math.hypot(x, z), s = r.group.scale.x * r.big, off = d > far * r.big || (d > 9 * s && x * fx + z * fz < -4 * s); r.hide(off); if (!off) setLod(r, talk && d < 5 ? 1e4 : (ppm * r.group.scale.x) / Math.max(0.5, d)); }
}
export function setLod(rig, ppm) {
  ppm *= FINE.k; let l = 0; for (let i = CELLS.length - 1; i > 0; i--) if (CELLS[i] * ppm * (rig.lod >= i ? 0.88 : 1) < 1.5) { l = i; break; } if (l === (rig.lod ?? 0)) return; rig.lod = l;
  for (const m of rig.group.children) if (m.isSkinnedMesh) { const L = lods(m.userData.full ??= m.geometry); m.geometry = L[Math.min(l, L.length - 1)]; }
}
/** Redšia sieť rastliny z listov: vrcholy jedného listu, ktoré sú bližšie než `cell` metrov, sa zlúčia. Listy sa medzi sebou nespájajú, inak by sa stred trsu zlial do hrudky. */
export function thin(g, cell) {
  const p = g.attributes.position, ix = g.index.array, N = p.count, up = Uint32Array.from({ length: N }, (_, i) => i), at = new Map(), seen = new Map(), out = [], root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, key = (i, k) => `${Math.round(p.getX(i) * k)},${Math.round(p.getY(i) * k)},${Math.round(p.getZ(i) * k)}`;
  for (let i = 0; i < N; i++) { const k = key(i, 1e4), o = at.get(k); if (o === undefined) at.set(k, i); else up[root(i)] = root(o); }
  for (let i = 0; i < ix.length; i += 3) { up[root(ix[i])] = root(ix[i + 1]); up[root(ix[i + 1])] = root(ix[i + 2]); }
  const rep = Uint32Array.from({ length: N }, (_, i) => { const k = root(i) + ':' + key(i, 1 / cell), o = seen.get(k); if (o !== undefined) return o; seen.set(k, i); return i; });
  for (let i = 0; i < ix.length; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], c = rep[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const q = new BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.boundingSphere = g.boundingSphere; q.userData.shared = true; q.setIndex(out); return q;
}
