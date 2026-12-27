import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

const R = Math.random, SIDES = 5, STEPS = 14, D = new Vector3(), X = new Vector3(), Y = new Vector3(), T = new Vector3(), A = new Vector3(), B = new Vector3(), UP = new Vector3(0, 1, 0), SIDE = new Vector3(1, 0, 0);
/** Shader blesku: vU.x je belavý odtieň, vU.y rozlišuje jadro (1) od žiary (0). */
export const BLESK = 'float f=abs(dot(vN,vE)); float core=step(.5,vU.y); a=mix(pow(f,2.)*.5,1.,core); c=mix(mix(uC,vec3(.62,.69,1.),vU.x)*1.9,vec3(2.),core);';

/** Celý blesk aj s vetvami v jednom diele. Reťazový blesk by inak pridal do obrazu stovky samostatných rúrok. */
export class Blesk {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  bolt(a, b, w = 0.05, jag = 0.35, depth = 1, pale = 0) {
    const pts = []; D.copy(b).sub(a); const L = D.length() || 1e-3; X.set(D.z, 0, -D.x); if (X.lengthSq() < 1e-6) X.copy(SIDE); X.normalize(); Y.crossVectors(D, X).normalize(); let ox = 0, oy = 0;
    for (let i = 0; i <= STEPS; i++) { const t = i / STEPS, e = Math.sin(t * Math.PI) ** 0.5 * jag * Math.min(2, L * 0.25), end = i === 0 || i === STEPS; ox = (R() - 0.5) * 1.4 * e + ox * 0.35; oy = (R() - 0.5) * 1.4 * e + oy * 0.35; pts.push(new Vector3().lerpVectors(a, b, t).addScaledVector(X, end ? 0 : ox).addScaledVector(Y, end ? 0 : oy)); }
    this.tube(pts, w, pale, 1); this.tube(pts, w * 3.6, pale, 0);
    if (depth > 0) for (let k = 0; k < 2 + depth; k++) { const i = 3 + (R() * (STEPS - 5) | 0), q = pts[i].clone().add(T.set(R() - 0.5, R() - 0.4, R() - 0.5).normalize().multiplyScalar(0.5 + R() * 1.3)); this.bolt(pts[i], q, w * 0.5, jag * 0.7, 0, pale); }
    return this;
  }
  tube(pts, r, pale, core) {
    const base = this.p.length / 3, N = pts.length;
    for (let i = 0; i < N; i++) {
      T.copy(pts[Math.min(N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); A.crossVectors(T, Math.abs(T.y) > 0.9 ? SIDE : UP).normalize(); B.crossVectors(T, A); const c = pts[i];
      for (let s = 0; s < SIDES; s++) { const q = (s / SIDES) * Math.PI * 2, x = Math.cos(q), y = Math.sin(q), nx = A.x * x + B.x * y, ny = A.y * x + B.y * y, nz = A.z * x + B.z * y; this.p.push(c.x + nx * r, c.y + ny * r, c.z + nz * r); this.n.push(nx, ny, nz); this.u.push(pale, core); }
      if (i) for (let s = 0; s < SIDES; s++) { const e = (s + 1) % SIDES, k = base + i * SIDES, j = k - SIDES; this.i.push(j + s, k + s, j + e, j + e, k + s, k + e); }
    }
  }
  geometry() { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(this.u), 2)); g.setIndex(this.i); return g; }
}
