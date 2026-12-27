import { BufferGeometry, BufferAttribute } from 'three';

/** Veľkosti buniek v metroch. Úroveň sa vyberá tak, aby bola bunka na obrazovke menšia než asi pixel a pol. */
export const CELLS = [0, 0.013, 0.028, 0.06, 0.12];
/** Zjednodušený model: vrcholy v jednej bunke s podobnou farbou, normálou a kosťou zastúpi jeden z nich. Vráti zoznam trojuholníkov, body k nemu vyberie `compact`. */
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
/** Samostatná geometria iba s bodmi, ktoré `ix` naozaj používa, v poradí použitia. Karty v telefónoch pracujú s celým úsekom od najmenšieho po najväčší bod a so štvoricami susedov: kus, ktorý by čítal zo spoločného veľkého zoznamu, by ich zamestnal mnohonásobne viac, než koľko ich vidno. */
export function compact(g, ix) {
  const N = g.attributes.position.count, to = new Int32Array(N).fill(-1), from = [], out = new Uint32Array(ix.length); for (let i = 0; i < ix.length; i++) { const v = ix[i]; if (to[v] < 0) { to[v] = from.length; from.push(v); } out[i] = to[v]; }
  const pick = (a) => { const s = a.itemSize, src = a.data?.array ?? a.array, step = a.data?.stride ?? s, off = a.offset ?? 0, dst = new src.constructor(from.length * s); for (let i = 0; i < from.length; i++) for (let k = 0, o = from[i] * step + off; k < s; k++) dst[i * s + k] = src[o + k]; const b = new BufferAttribute(dst, s, a.normalized); if (a.gpuType) b.gpuType = a.gpuType; return b; };
  const q = new BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, pick(g.attributes[k])); for (const k in g.morphAttributes) q.morphAttributes[k] = g.morphAttributes[k].map((a) => { const b = pick(a); b.name = a.name; return b; }); q.morphTargetsRelative = g.morphTargetsRelative; q.setIndex(new BufferAttribute(from.length < 65535 ? new Uint16Array(out) : out, 1)); return q;
}
/** Úroveň `l` geometrie, alebo `null`, ak ju treba vyrobiť a v tejto snímke už nie je kedy. Výroba trvá pár milisekúnd; keby sa všetky robili naraz, hra by v boji zasekávala. */
const LEFT = { n: 1 };
export function level(g, l, now) {
  if (!l || !g.index || !g.attributes.skinIndex || g.userData.shells || g.index.count < 900) return g; const L = (g.userData.lods ??= [g]); if (L[l]) return L[l]; if (!now && LEFT.n <= 0) return null; LEFT.n--;
  const q = compact(g, simplify(g, CELLS[l])); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return (L[l] = q);
}
/** Úrovne všetkých postáv v oblasti vopred, kým je obrazovka zatmená. */
export function prepare(rigs) { for (const r of rigs) for (const m of r.group.children) if (m.isSkinnedMesh && !m.geometry.userData.shells) for (let l = 1; l < CELLS.length; l++) level(m.userData.full ?? m.geometry, l, true); }
/** `ppm` je počet bodov obrazu na meter v mieste postavy. */
export const FINE = { k: 1, fur: 9 }; // násobok jemnosti a najviac vrstiev srsti podľa kvality obrazu
/** Postavy z príhod (kapela, kostol, zvieratá): vzdialené a tie za kamerou sa nekreslia, ostatné dostanú toľko detailov, koľko vidno. Boj a dedinčania majú vlastné pravidlá (`own`). */
export function cullRigs(rigs, cam, fx, fz, ppm, far, talk) {
  LEFT.n = 1;
  for (const r of rigs) { if (r.own) continue; const e = r.group.matrixWorld.elements, x = e[12] - cam.x, z = e[14] - cam.z, d = Math.hypot(x, z), s = r.group.scale.x * r.big, off = d > far * r.big || (d > 9 * s && x * fx + z * fz < -4 * s); r.hide(off); if (!off) setLod(r, talk && d < 5 ? 1e4 : (ppm * r.group.scale.x) / Math.max(0.5, d)); }
}
/** Srsť zvierat: čím ďalej, tým menej vrstiev a redšia sieť, na nízkej kvalite nijaká. Kusy sú spoločné pre všetky zvieratá druhu, preto má každá kombinácia vlastný rozsah. */
const furCut = (g, l, n) => { const C = (g.userData.cuts ??= {}), k = l * 16 + n; if (C[k]) return C[k]; const q = new BufferGeometry(), [, L] = g.userData.shells; for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(L[l][0]); q.setDrawRange(0, n * L[l][1]); q.userData = { noShadow: true, shells: g.userData.shells }; return (C[k] = q); };
function furs(rig, ppm) {
  const F = (rig.coat ??= rig.kind === 'cat' ? [] : rig.group.children.filter((m) => m.geometry?.userData.shells).map((m) => [m, m.geometry])); if (!F.length) return;
  const l = ppm > 330 ? 0 : ppm > 170 ? 1 : 2, n = Math.min(FINE.fur, F[0][1].userData.shells[0], ppm > 330 ? 9 : ppm > 170 ? 6 : 4), key = ppm < 62 || FINE.fur < 3 ? -1 : l * 16 + n; if (rig.furN === key) return; rig.furN = key; for (const [m, g] of F) { m.visible = key >= 0; if (key >= 0) m.geometry = furCut(g, l, n); }
}
export function setLod(rig, ppm) {
  furs(rig, ppm);
  ppm *= FINE.k; let l = 0; for (let i = CELLS.length - 1; i > 0; i--) if (CELLS[i] * ppm * (rig.lod >= i ? 0.88 : 1) < 1.5) { l = i; break; } if (l === (rig.lod ?? 0)) return; let all = true;
  for (const m of rig.group.children) if (m.isSkinnedMesh && !m.geometry.userData.shells) { const q = level((m.userData.full ??= m.geometry), l); if (q) m.geometry = q; else all = false; } if (all) rig.lod = l;
}
/** Redšia sieť rastliny z listov: vrcholy jedného listu, ktoré sú bližšie než `cell` metrov, sa zlúčia. Listy sa medzi sebou nespájajú, inak by sa stred trsu zlial do hrudky. */
export function thin(g, cell) {
  const p = g.attributes.position, ix = g.index.array, N = p.count, up = Uint32Array.from({ length: N }, (_, i) => i), at = new Map(), seen = new Map(), out = [], root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, key = (i, k) => `${Math.round(p.getX(i) * k)},${Math.round(p.getY(i) * k)},${Math.round(p.getZ(i) * k)}`;
  for (let i = 0; i < N; i++) { const k = key(i, 1e4), o = at.get(k); if (o === undefined) at.set(k, i); else up[root(i)] = root(o); }
  for (let i = 0; i < ix.length; i += 3) { up[root(ix[i])] = root(ix[i + 1]); up[root(ix[i + 1])] = root(ix[i + 2]); }
  const rep = Uint32Array.from({ length: N }, (_, i) => { const k = root(i) + ':' + key(i, 1 / cell), o = seen.get(k); if (o !== undefined) return o; seen.set(k, i); return i; });
  for (let i = 0; i < ix.length; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], c = rep[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  const q = compact(g, out); q.boundingSphere = g.boundingSphere; q.userData.shared = true; return q;
}
