import * as THREE from 'three';
import { drakFarba } from './tongovi.js';

const N = 34, KROK = 0.36, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), D = new THREE.Vector3(), P = new THREE.Vector3(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(), Y = new THREE.Vector3();
let tvar = null, noha = null, latka = null;
/** Článok tela: šupinatý prstenec s plameňovou plutvou na chrbte. */
function clanok() {
  if (tvar) return tvar; const g = new THREE.LatheGeometry([[0.9, -0.3], [1.05, -0.1], [1, 0.14], [0.9, 0.36]].map(([r, y]) => new THREE.Vector2(r, y)), 22).rotateX(Math.PI / 2), c = new THREE.Color(), kusy = [g, new THREE.ConeGeometry(0.3, 1.3, 7).scale(0.3, 1, 1).rotateX(-0.7).translate(0, 1.4, -0.15)], pos = [], nor = [], col = [], ix = [];
  for (const [j, k] of kusy.entries()) { const od = pos.length / 3, p = k.attributes.position, n = k.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); pos.push(x, y, z); nor.push(n.getX(i), n.getY(i), n.getZ(i)); if (j) c.set(y > 1.5 ? '#f8b040' : '#e0581e'); else { drakFarba(c, x * 0.3, y * 0.3, z * 0.3, -0.08); c.multiplyScalar(0.78 + 0.32 * Math.abs(Math.sin(Math.atan2(x, y) * 11 + z * 9))); } col.push(c.r, c.g, c.b); } for (const i of k.index.array) ix.push(od + i); k.dispose(); }
  tvar = new THREE.BufferGeometry(); tvar.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tvar.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); tvar.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); tvar.setIndex(ix); return tvar;
}
function labka() {
  if (noha) return noha; const c = new THREE.Color(), kusy = [new THREE.CapsuleGeometry(0.15, 0.4, 5, 12).rotateX(0.5).translate(0, -0.24, 0.06), new THREE.CapsuleGeometry(0.1, 0.36, 5, 12).rotateX(-0.7).translate(0, -0.58, 0.02), ...[-1, 0, 1].map((i) => new THREE.ConeGeometry(0.045, 0.3, 7).rotateX(1.9).translate(i * 0.09, -0.78, 0.2 - Math.abs(i) * 0.03))], pos = [], nor = [], col = [], ix = [];
  for (const [j, k] of kusy.entries()) { const od = pos.length / 3, p = k.attributes.position, n = k.attributes.normal; c.set(j > 1 ? '#f8e8c0' : j ? '#1a7462' : '#1f8a74'); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); } for (const i of k.index.array) ix.push(od + i); k.dispose(); }
  noha = new THREE.BufferGeometry(); noha.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); noha.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); noha.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); noha.setIndex(ix); return noha;
}
/** Hrúbka tela pozdĺž draka: za krkom silnie, k chvostu sa stráca. */
const hrubka = (i) => 0.33 * (1 - 0.25 * (1 - Math.min(1, i / 6))) * (1 - Math.max(0, (i - 12) / (N - 11)) ** 1.5);
/** Hadie telo Čelonga: reťaz článkov, ktorá nasleduje hlavu a vlní sa. Štyri labky visia na dvoch miestach. */
export class Telo {
  constructor(scene, scale = 1) {
    this.scene = scene; this.k = scale; latka ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.15 }); this.mesh = new THREE.InstancedMesh(clanok(), latka, N); this.nohy = new THREE.InstancedMesh(labka(), latka, 4); this.body = Array.from({ length: N + 1 }, () => new THREE.Vector3());
    for (const m of [this.mesh, this.nohy]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); } this.t = 0; this.prvy = true;
  }
  /** `hlava` je miesto, kde sa telo pripája ku krku, `yaw` smer pohľadu. */
  update(hlava, yaw, dt) {
    this.t += dt; const B = this.body, L = KROK * this.k, t = this.t; if (this.prvy || B[0].distanceToSquared(hlava) > 400) { this.prvy = false; for (let i = 0; i <= N; i++) B[i].set(hlava.x - Math.sin(yaw) * L * i, hlava.y, hlava.z - Math.cos(yaw) * L * i); }
    B[0].copy(hlava); for (let i = 1; i <= N; i++) { const w = Math.min(1, i / 9); D.copy(B[i]).sub(B[i - 1]); if (i < 4) { D.x -= Math.sin(yaw) * 0.5; D.z -= Math.cos(yaw) * 0.5; } D.y += ((hlava.y + Math.sin(t * 1.5 - i * 0.34) * 0.75 * w * this.k + w * 0.5) - B[i].y) * 0.12; const s = Math.sin(t * 1.9 - i * 0.42) * 0.035 * w; X.set(-D.z, 0, D.x); D.addScaledVector(X, s); if (D.lengthSq() < 1e-6) D.set(0, 0, -1); D.setLength(L); B[i].copy(B[i - 1]).add(D); }
    for (let i = 0; i < N; i++) { this.smer(i); const r = hrubka(i) * this.k; M.compose(P.copy(B[i]).add(B[i + 1]).multiplyScalar(0.5), Q, SC.set(r, r * (1 + (i > N - 6 ? (i - N + 6) * 0.28 : 0)), L * 1.75)); this.mesh.setMatrixAt(i, M); }
    for (let n = 0; n < 4; n++) { const i = n < 2 ? 5 : 17, s = n % 2 ? 1 : -1, r = hrubka(i) * this.k; this.smer(i); X.set(1, 0, 0).applyQuaternion(Q); P.copy(B[i]).addScaledVector(X, s * r * 0.85); A.set(0, 0, 1); D.set(Math.sin(t * 2.2 + n * 1.9) * 0.3, 0, s * 0.45); Q.multiply(QE.setFromEuler(EU.set(D.x, 0, D.z))); M.compose(P, Q, SC.setScalar(this.k * 1.05)); this.nohy.setMatrixAt(n, M); }
    this.mesh.instanceMatrix.needsUpdate = this.nohy.instanceMatrix.needsUpdate = true;
  }
  /** Natočenie článku: dopredu k predošlému, chrbtom nahor. */
  smer(i) { const B = this.body; A.copy(B[i]).sub(B[i + 1]).normalize(); X.crossVectors(UP, A); if (X.lengthSq() < 1e-5) X.set(1, 0, 0); X.normalize(); Y.crossVectors(A, X); Q.setFromRotationMatrix(M.makeBasis(X, Y, A)); }
  ukaz(on) { this.mesh.visible = this.nohy.visible = on; }
  dispose() { for (const m of [this.mesh, this.nohy]) { this.scene.remove(m); m.dispose(); } }
}
const QE = new THREE.Quaternion(), EU = new THREE.Euler();
