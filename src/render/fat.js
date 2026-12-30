import { BufferAttribute, Vector3 } from 'three';
import { smooth } from '../core/math.js';
import { kus, minuty } from './kusy.js';

const A = new Vector3(), bell = (v, c, s) => Math.exp(-(((v - c) / s) ** 2));
const KIND = (n) => (/^(arm|fore|hand|clav|weapon|shield|rod)/.test(n) ? (n === 'weapon' ? 'R' : n === 'shield' || n === 'rod' ? 'L' : n.at(-1)) : /^(leg|shin|foot)/.test(n) ? 'leg' + n.at(-1) : /^(neck|head|eye)/.test(n) ? 'head' : 'body');
/** Kam sa presunie bod tela: brucho sa vyduje dopredu, ruky odstúpia, nohy zhrubnú a líca sa zaoblia. */
function grow(o, x, y, z, part, k) {
  if (part === 'L' || part === 'R') { const s = part === 'L' ? 1 : -1, ax = s * 0.228, far = smooth(1.42, 1.05, y), t = 1 + k * 0.34 * smooth(0.86, 1.0, y) * smooth(1.5, 1.4, y); return o.set(ax + s * k * (0.035 + 0.1 * far) + (x - ax) * t, y, z * t + k * 0.02 * far); }
  if (part === 'legL' || part === 'legR') { const s = part === 'legL' ? 1 : -1, ax = s * 0.105, t = 1 + k * 0.34 * smooth(0.12, 0.5, y); return o.set(ax * (1 + k * 0.3) + (x - ax) * t, y, z * t); }
  if (part === 'head') { const c = smooth(1.71, 1.61, y), n = smooth(1.58, 1.5, y); return o.set(x * (1 + k * (0.24 * c + 0.26 * n)), y, z * (1 + k * (0.07 * c + 0.2 * n)) + (z > 0.02 ? k * 0.034 * bell(y, 1.565, 0.032) : 0)); }
  const b = y > 1.06 ? bell(y, 1.06, 0.2) : bell(y, 1.06, 0.34), c = smooth(1.52, 1.4, y) * smooth(0.0, 0.5, y); return o.set(x * (1 + k * (0.14 * c + 0.46 * b)), y - k * 0.02 * b, z * (1 + k * (0.1 * c + (z > 0 ? 1.25 : 0.42) * b)));
}
/** Obézna postava: rovnaký strih, iné miery. Deformuje sa celý prototyp vrátane kostí, preto sedia aj doplnky. Beží po kúskoch: každý diel zvlášť a veľké po dávkach bodov. */
export function fatten(p, k = 1) {
  const names = p.order.map(KIND), d = 0.004, n = new Vector3(), X = new Vector3(), Y = new Vector3(), Z = new Vector3(), sum = (out, x, y, z, si, sw, i) => { out.set(0, 0, 0); let w = 0; for (let j = 0; j < 4; j++) { const q = sw.getComponent(i, j); if (q > 0) { out.addScaledVector(grow(A, x, y, z, names[si.getComponent(i, j)], k), q); w += q; } } return w ? out.divideScalar(w) : out.set(x, y, z); }, v = new Vector3();
  for (const e of [p, ...p.extra]) {
    const [g, P, Q] = kus(() => { const g = e.geometry, N = g.attributes.position.count; minuty(g); return [g, new Float32Array(N * 3), new Float32Array(N * 3)]; }), a = g.attributes, N = P.length / 3, si = a.skinIndex, sw = a.skinWeight; e.geometry = g;
    for (let od = 0; od < N; od += 4000) kus(() => { for (let i = od; i < Math.min(N, od + 4000); i++) { const x = a.position.getX(i), y = a.position.getY(i), z = a.position.getZ(i); sum(v, x, y, z, si, sw, i); sum(X, x + d, y, z, si, sw, i).sub(v); sum(Y, x, y + d, z, si, sw, i).sub(v); sum(Z, x, y, z + d, si, sw, i).sub(v); v.toArray(P, i * 3); const nx = a.normal.getX(i), ny = a.normal.getY(i), nz = a.normal.getZ(i); n.set(0, 0, 0).addScaledVector(A.crossVectors(Y, Z), nx).addScaledVector(A.crossVectors(Z, X), ny).addScaledVector(A.crossVectors(X, Y), nz).normalize().toArray(Q, i * 3); } });
    kus(() => { g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(Q, 3)); g.boundingBox = g.boundingSphere = null; });
  }
  for (const m of p.order) { const b = p.bones[m]; b.p.copy(grow(v, b.p.x, b.p.y, b.p.z, KIND(m), k)); } return p;
}
