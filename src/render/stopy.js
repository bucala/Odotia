import * as THREE from 'three';
import { MOKRO, NOHY, N_NOH } from '../world/ziva.js';
import { surfaceAt } from '../world/surface.js';

const MAX = 260, TRVA = 26, UP = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), R = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), W = [];
/** Stopy v snehu, blate a piesku a miesta, kde kráčajú postavy, aby sa pri nich hýbala tráva a voda. Všetky stopy sú jedna sieť. */
export class Stopy {
  constructor(game) {
    this.g = game; this.i = 0; this.dal = new WeakMap(); const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.cas = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2).fill(-999), 2); geo.setAttribute('aC', this.cas); this.u = { uT: { value: 0 } };
    // stopa iba stmaví a zosvetlí to, čo je pod ňou, preto sedí v každom svetle
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, uniforms: this.u, vertexShader: `attribute vec2 aC; varying vec2 vQ; varying float vA; varying float vS; uniform float uT;
void main(){ vQ=position.xz*2.; vS=aC.y; float t=(uT-aC.x)/${TRVA}.; vA=t<0.||t>1.?0.:1.-t*t; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vQ; varying float vA,vS;
void main(){ vec2 q=vQ; float a=length(vec2(q.x*1.25,(q.y-.28)*1.55))-.72, b=length(vec2(q.x*1.6,(q.y+.62)*2.4))-.72, d=min(a,b); float in_=smoothstep(.06,-.24,d), rim=smoothstep(.24,.08,d)*(1.-in_); vec3 c=mix(vec3(.36,.33,.31),vec3(.42,.52,.70),clamp(vS,0.,1.)); c=mix(c,vec3(.70,.60,.50),clamp(vS-1.,0.,1.)); c=mix(vec3(1.),c,in_*vA)+rim*vA*mix(.05,.16,min(vS,1.)); gl_FragColor=vec4(c,1.); }` });
    this.mesh = new THREE.InstancedMesh(geo, m, MAX); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 1;
  }
  clear() { this.cas.array.fill(-999); this.cas.needsUpdate = true; this.mesh.visible = false; for (const v of NOHY.value) v.set(0, -999, 0, 0); }
  enter() { this.g.scene.add(this.mesh); this.dal = new WeakMap(); }
  view(dt) {
    const g = this.g, h = g.hero; this.u.uT.value += dt; this.mesh.visible = this.t0 !== undefined && this.u.uT.value - this.t0 < TRVA; W.length = 0; const L = g.combat.chars; for (let i = 0; i < L.length; i++) this.krok(L[i], dt); for (let i = 0; i < g.npcs.length; i++) this.krok(g.npcs[i], dt);
    for (let i = 0; i < N_NOH; i++) { const v = NOHY.value[i], c = W[i]; if (!c) v.set(0, -999, 0, 0); else { const o = this.dal.get(c); v.set(c.pos.x, c.pos.y, c.pos.z, o.hyb * (c.ride ? 1.7 : 1)); } } if (h) return;
  }
  krok(c, dt) {
    const g = this.g, h = g.hero, p = c.pos, dx = p.x - h.pos.x, dz = p.z - h.pos.z; if (c.active === false || c.thing || dx * dx + dz * dz > 620) return; let o = this.dal.get(c); if (!o) this.dal.set(c, (o = { x: p.x, z: p.z, d: 0, s: 1, hyb: 0 })); const mx = p.x - o.x, mz = p.z - o.z, d = Math.hypot(mx, mz); o.x = p.x; o.z = p.z; o.hyb += ((d > 0.002 ? Math.min(1, 0.4 + d / Math.max(dt, 0.004) / 9) : 0.25) - o.hyb) * Math.min(1, dt * 6); if (c === h) W.unshift(c); else W.push(c);
    if (d > 2 || c.def?.lift || c.air || c.form) return; if ((o.d += d) < (c.ride ? 1.1 : c.id === 'pirri' ? 0.34 : 0.72)) return; o.d = 0; o.s = -o.s; const y = g.zoneMap.heightAt(p.x, p.z); if (p.y > y + 0.25) return;
    const k = surfaceAt(g.zone.id, p.x, p.z, { height: y, areas: g.areaNow, home: g.homes.now }), sneh = k === 'sneh', piesok = k === 'piesok'; if (!sneh && !piesok && k !== 'blato' && !(k === 'hlina' && MOKRO.value > 0.35)) return;
    const yaw = Math.atan2(mx, mz), w = c.id === 'pirri' || c.def?.model === 'vlk' ? 0.1 : 0.17 * (c.scale ?? 1), e = 0.25; P.set(p.x + Math.cos(yaw) * o.s * w * 0.75, 0, p.z - Math.sin(yaw) * o.s * w * 0.75); P.y = g.zoneMap.heightAt(P.x, P.z) + 0.025; UP.set(g.zoneMap.heightAt(P.x - e, P.z) - g.zoneMap.heightAt(P.x + e, P.z), 2 * e, g.zoneMap.heightAt(P.x, P.z - e) - g.zoneMap.heightAt(P.x, P.z + e)).normalize(); Q.setFromUnitVectors(Y, UP).multiply(R.setFromAxisAngle(Y, yaw)); M.compose(P, Q, S.set(w, 1, w * (c.id === 'pirri' ? 1.2 : 2)));
    const i = (this.i = (this.i + 1) % MAX); this.mesh.setMatrixAt(i, M); this.mesh.instanceMatrix.needsUpdate = true; this.t0 = this.u.uT.value; this.cas.setXY(i, this.t0, piesok ? 2 : sneh ? 1 : 0); this.cas.needsUpdate = true;
  }
}
