import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), R = Math.random, TAU = Math.PI * 2;
const SONG = [['#3a6ad0', '#f0d040', '#22305a'], ['#7a5a40', '#e8662a', '#6a4c36'], ['#c82a30', '#e84a40', '#2a2226'], ['#1a8ac0', '#f08a30', '#1470a8'], ['#7ab030', '#e0e050', '#5a8424'], ['#d8a020', '#f8e070', '#2a2622'], ['#8a4ac0', '#e8b0e0', '#5a2a90']];
/** Zostavy vtákov v zónach: [druh, počet]. */
const FLOCKS = { mesto: [['crow', 6], ['pigeon', 7]], les: [['song', 10]], baziny: [['crow', 5]], pristav: [['pigeon', 6], ['crow', 2]], ostrov: [['song', 8]] };
const KIND = {
  crow: { size: 1.25, speed: 6.5, alt: [7, 15], range: 34, land: 0.3, sit: [5, 14], fear: 5, flap: 13 },
  pigeon: { size: 0.85, speed: 4.2, alt: [2.2, 5.5], range: 5.5, land: 0.45, sit: [3, 9], fear: 1.6, flap: 21 },
  song: { size: 0.62, speed: 5.2, alt: [1.6, 5], range: 15, land: 0.65, sit: [2.5, 7], fear: 3.4, flap: 30 },
};

function wing(len, w, m, tip) {
  const g = new THREE.Group(), q = new THREE.PlaneGeometry(len, w, 5, 3).rotateX(-Math.PI / 2).translate(len / 2, 0, 0), a = q.attributes.position;
  for (let i = 0; i < a.count; i++) { const u = a.getX(i) / len; a.setZ(i, a.getZ(i) * (1 - u * u * 0.62) - u * w * 0.42); a.setY(i, Math.sin(u * Math.PI) * 0.018); }
  q.computeVertexNormals(); g.add(new THREE.Mesh(q, m)); if (tip) { const t = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.42, w * 0.5).rotateX(-Math.PI / 2).translate(len * 0.78, 0.004, -w * 0.4), tip); g.add(t); } return g;
}
/** Kúsky, ktoré sa hýbu spolu, zlúči do jedného tvaru s farbami vo vrcholoch: vták je potom päť kreslení namiesto štrnástich. */
const COAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }), C = new THREE.Color();
function fuse(group, skip = []) {
  const L = []; group.updateMatrix(); for (const o of [...group.children]) { if (!o.isMesh || skip.includes(o)) continue; o.updateMatrix(); const q = o.geometry.applyMatrix4(o.matrix), n = q.attributes.position.count, c = new Float32Array(n * 3); C.copy(o.material.color); for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); L.push(q); o.material.dispose(); group.remove(o); }
  const m = new THREE.Mesh(mergeGeometries(L), COAT); for (const q of L) q.dispose(); group.add(m); return m;
}
/** Vták z pár hladkých tvarov: telo, bruško, hlava, zobák, chvost, nožičky a dve krídla. */
export function makeBird(kind, i = 0) {
  const [body, belly, dark] = kind === 'crow' ? ['#5e5c5b', '#6a6866', '#121216'] : kind === 'pigeon' ? [['#8a92a4', '#a8aeb8', '#e8e6e2', '#6a7082'][i % 4], '#a8b0be', ['#3a4458', '#4a5468', '#c8c4c0', '#2a3040'][i % 4]] : SONG[i % SONG.length];
  const m = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, side: THREE.DoubleSide, ...o }), B = m(body), D = m(dark), L = m(belly), O = m(kind === 'crow' ? '#1c1c20' : kind === 'pigeon' ? '#c87868' : '#d89030'), g = new THREE.Group(), in_ = new THREE.Group(); g.add(in_);
  const add = (q, mt, x, y, z, rx = 0) => { const o = new THREE.Mesh(q, mt); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = kind !== 'song'; in_.add(o); return o; };
  add(new THREE.SphereGeometry(0.1, 16, 12).scale(0.82, 0.86, 1.75), B, 0, 0.13, 0, -0.18); add(new THREE.SphereGeometry(0.088, 14, 10).scale(0.8, 0.86, 1.3), kind === 'crow' ? D : L, 0, 0.115, 0.055, -0.25);
  const head = new THREE.Group(); head.position.set(0, 0.235, 0.155); in_.add(head); const H = (q, mt, x, y, z, rx = 0) => { const o = new THREE.Mesh(q, mt); o.position.set(x, y, z); o.rotation.x = rx; head.add(o); }; H(new THREE.SphereGeometry(0.063, 14, 11), kind === 'song' ? B : D, 0, 0, 0); H(new THREE.SphereGeometry(0.055, 12, 9).scale(1, 1.3, 1), kind === 'pigeon' ? m('#3a7a68', { metalness: 0.4, roughness: 0.35 }) : kind === 'song' ? L : D, 0, -0.055, -0.012, 0.4);
  const long = kind === 'crow' ? 0.095 : 0.05; H(new THREE.ConeGeometry(kind === 'crow' ? 0.022 : 0.014, long, 7), O, 0, -0.008, 0.055 + long / 2, Math.PI / 2 + 0.08); for (const s of [1, -1]) H(new THREE.SphereGeometry(0.0105, 8, 6), new THREE.MeshStandardMaterial({ color: kind === 'pigeon' ? '#d8602a' : '#0a0a0c', roughness: 0.1 }), s * 0.05, 0.014, 0.03);
  const tail = add(new THREE.SphereGeometry(0.1, 12, 8).scale(0.42, 0.09, 1.15), D, 0, 0.12, -0.21, 0.16); for (const s of [1, -1]) add(new THREE.CylinderGeometry(0.006, 0.006, 0.075, 5), O, s * 0.03, 0.033, 0.01);
  const len = kind === 'crow' ? 0.44 : 0.3, ws = [1, -1].map((s) => { const w = wing(len, 0.17, D, kind === 'crow' ? null : kind === 'song' ? L : null); w.position.set(s * 0.05, 0.17, 0.03); if (s < 0) w.scale.x = -1; in_.add(w); return w; });
  // zložené krídlo kopíruje bok tela a končí nad chvostom; pri lete ho vystrieda roztiahnuté
  const rest = [1, -1].map((s) => { const o = add(new THREE.SphereGeometry(0.1, 14, 10).scale(0.32, 0.66, 1.75), kind === 'pigeon' ? L : D, s * 0.068, 0.15, -0.055, 0.12); o.rotation.y = s * 0.16; return o; });
  for (const w of ws) fuse(w); fuse(head); const both = new THREE.Group(); in_.add(both); for (const o of rest) both.add(o); fuse(both); fuse(in_).castShadow = kind !== 'song'; g.head = head; g.in = in_; g.wings = ws; g.scale.setScalar(KIND[kind].size);
  /** f = 0 zložené krídla, 1 roztiahnuté; a = uhol mávnutia. */
  g.pose = (f, a) => ws.forEach((w, k) => { w.visible = f > 0.25; both.visible = !w.visible; const s = k ? -1 : 1; w.rotation.set(0, s * (1 - f) * 1.32, s * (a * f - (1 - f) * 0.45), 'YZX'); w.scale.set(s * (0.6 + 0.4 * f), 1, 1); }); g.pose(0, 0); return g;
}

export class Birds {
  static at(id) { return !!FLOCKS[id]; }
  constructor(scene, game, id) {
    this.scene = scene; this.g = game; this.list = []; this.keeper = null; this.coo = 3;
    for (const [kind, n] of FLOCKS[id]) for (let i = 0; i < n; i++) { const o = makeBird(kind, i), b = { kind, o, k: KIND[kind], pos: o.position, vel: new THREE.Vector3(), to: new THREE.Vector3(), mode: 'fly', t: 0, f: 1, ph: R() * 9, yaw: R() * TAU, hop: 0 }; scene.add(o); this.aim(b); b.pos.copy(b.to); this.aim(b); this.list.push(b); }
    // zatúlané holuby sedia na okraji zvonice, kým ich nevyplaší zvon; pri chovateľovi ich o toľko chýba
    const P = game.veza?.miesta() ?? []; this.away = P.length > 0; for (let n = game.veza?.chyba ?? 0; n--;) { const i = this.list.findIndex((b) => b.kind === 'pigeon'); if (i < 0) break; this.drop(this.list.splice(i, 1)[0].o); }
    for (const [i, p] of P.entries()) { const o = makeBird('pigeon', i + 1), b = { kind: 'pigeon', o, k: KIND.pigeon, pos: o.position, vel: new THREE.Vector3(), to: new THREE.Vector3(p.x, p.y, p.z), mode: 'sit', t: 1e9, f: 0, ph: R() * 9, yaw: p.yaw, face: p.yaw, hop: 0, stray: true }; b.pos.copy(b.to); scene.add(o); this.list.push(b); }
    if (id === 'mesto') { this.pet = makeBird('pigeon', 2); this.pet.scale.setScalar(0.8); scene.add(this.pet); }
  }
  anchor(b) { if (b.kind === 'crow') return V.set(0, 0, 4); if (b.kind === 'pigeon') { const n = (this.keeper ??= this.g.npcs.find((x) => x.id === 'ynudu')); if (n) return V.copy(n.pos); } return V.copy(this.g.hero.pos); }
  aim(b, up) {
    const k = b.k, c = this.anchor(b), map = this.g.zoneMap; b.land = !up && R() < k.land;
    for (let i = 0; i < 12; i++) { const a = R() * TAU, d = k.range * (b.land ? 0.35 + R() * 0.45 : 0.3 + R() * 0.7); b.to.set(c.x + Math.cos(a) * d, 0, c.z + Math.sin(a) * d); const y = map.heightAt(b.to.x, b.to.z); W.copy(b.to).setY(y + 0.1); if (b.land && (map.solidAt(W, 'hero') || y < -0.7)) continue; b.to.y = y + (b.land ? 0 : k.alt[0] + R() * (k.alt[1] - k.alt[0])); return; }
    b.land = false; b.to.y = map.heightAt(b.to.x, b.to.z) + k.alt[1];
  }
  /** Krik na námestí vyplašil holuby chovateľa: odletia na miesta `P` vo zvonici. Vráti true, iba keď práve odleteli. */
  stray(P) {
    if (this.away) return false; this.away = true; const L = this.list.filter((b) => b.kind === 'pigeon').slice(0, P.length); for (const [i, b] of L.entries()) { const p = P[i]; b.stray = b.flight = true; b.to.set(p.x, p.y, p.z); b.face = p.yaw; b.walk = false; b.land = true; b.mode = 'fly'; b.vel.set((R() - 0.5) * 3, 4 + R() * 2, (R() - 0.5) * 3); } return L.length > 0;
  }
  drop(o) { this.scene.remove(o); o.traverse((m) => { m.geometry?.dispose(); }); }
  /** Zatúlané holuby sa zdvihnú. So smerom `kam` [x, z] odletia preč z kraja, bez neho opíšu oblúk a zamieria k chovateľovi. */
  release(kam) { let i = 0; for (const b of this.list) if (b.stray) { if (kam) { b.kam = kam; b.t = i++ * 0.15; continue; } b.stray = b.flight = false; if (b.mode === 'fly') { this.aim(b, true); continue; } b.t = i++ * 0.12; b.flee = true; } }
  update(dt, time) {
    const h = this.g.hero.pos, cam = this.g.camera.position;
    for (const b of this.list) {
      if (b.kam) { this.odlet(b, dt, h, cam); continue; } const { o, k, pos } = b, scare = !b.stray && Math.hypot(pos.x - h.x, pos.z - h.z) < k.fear && Math.abs(pos.y - h.y) < 6;
      if (b.mode === 'sit') {
        b.t -= dt; b.hop -= dt; if (b.hop < -0.9 - (b.ph % 1)) { b.hop = 0.26; b.yaw += (R() - 0.5) * 2; b.walk = !b.stray && R() < 0.6; if (b.stray) b.yaw = b.face + (R() - 0.5) * 0.8; } const u = b.hop > 0 ? b.hop / 0.26 : 0; if (u && b.walk) { const x = pos.x + Math.sin(b.yaw) * dt * 0.9, z = pos.z + Math.cos(b.yaw) * dt * 0.9; if (!this.g.zoneMap.solidAt(W.set(x, b.to.y + 0.1, z), 'hero')) { pos.x = x; pos.z = z; b.to.y = this.g.zoneMap.heightAt(x, z); } }
        pos.y = b.to.y + (b.walk ? Math.sin(u * Math.PI) * 0.09 * k.size : 0); b.f = Math.max(0, b.f - dt * 5); const peck = !u && Math.sin(time * 1.3 + b.ph) > 0.55 ? 1 : 0; b.peck = (b.peck ?? 0) + (peck - (b.peck ?? 0)) * Math.min(1, dt * 9); o.in.rotation.x = b.peck * (0.55 + Math.sin(time * 13 + b.ph) * 0.16); o.head.rotation.y = peck ? 0 : Math.round(Math.sin(time * 0.9 + b.ph * 3) * 1.4) * 0.5; o.rotation.set(0, b.yaw, 0, 'YXZ');
        if (b.flee && b.t < 0) { b.mode = 'fly'; b.land = false; b.home = 14; b.to.set(pos.x + (R() - 0.3) * 14, pos.y + 5 + R() * 3, pos.z + (R() - 0.5) * 16); b.vel.set(Math.sin(b.yaw) * 2, 3.4, Math.cos(b.yaw) * 2); b.flee = false; } else if ((scare && !b.flee) || b.t < 0) { b.mode = 'fly'; this.aim(b, scare); b.vel.set(Math.sin(b.yaw), 2.6, Math.cos(b.yaw)); if (scare && b.kind !== 'crow') this.g.audio.play('flutter', pos, 0.8); }
      } else {
        // na vežu sa stúpa skôr, než sa k nej priblíži, aby holub neprešiel cez múr
        W.copy(b.to).sub(pos); if (b.flight) { const f = Math.hypot(W.x, W.z); if (f > 5) W.y += 2.5; if (f > 5 && pos.y < b.to.y) W.y = Math.max(W.y, f * 0.8); } const d = W.length(), near = b.land && d < 4; if (d < (b.land ? 0.16 : 1.4)) { if (b.land) { b.mode = 'sit'; b.t = b.stray ? 1e9 : k.sit[0] + R() * (k.sit[1] - k.sit[0]); if (b.stray) { b.flight = false; b.yaw = b.face; } pos.copy(b.to); continue; } this.aim(b); }
        if (b.home > 0) b.home -= dt; W.setLength((b.home > 0 || b.flight ? 7.5 : k.speed) * (near ? 0.25 + d / 5.5 : 1)); b.vel.lerp(W, 1 - Math.exp(-dt * (near ? 6 : b.kind === 'crow' ? 1.1 : 2.2))); pos.addScaledVector(b.vel, dt); const g = this.g.zoneMap.heightAt(pos.x, pos.z); if (pos.y < g) pos.y = g;
        const yaw = Math.atan2(b.vel.x, b.vel.z), turn = Math.atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw)); b.yaw += turn * Math.min(1, dt * 6); b.f = Math.min(1, b.f + dt * 6); b.bank = (b.bank ?? 0) + (turn * 1.4 - (b.bank ?? 0)) * Math.min(1, dt * 4); o.rotation.set(-Math.atan2(b.vel.y, k.speed) * 0.7, b.yaw, Math.max(-0.8, Math.min(0.8, -b.bank)), 'YXZ'); o.in.rotation.x = 0; o.head.rotation.y = 0;
        if (Math.hypot(pos.x - h.x, pos.z - h.z) > 60 && b.flight) pos.copy(b.to); else if (Math.hypot(pos.x - h.x, pos.z - h.z) > 60) { this.aim(b, true); if (b.kind !== 'crow') pos.copy(b.to); }
      }
      const glide = b.kind !== 'song' && b.vel.y < 0.4 && Math.sin(time * 0.7 + b.ph) > 0.1 && !b.land; b.w = (b.w ?? b.ph) + dt * k.flap * (glide ? 0.12 : 1); o.pose(b.f, glide ? 0.14 + Math.sin(time * 2 + b.ph) * 0.06 : 0.15 + Math.sin(b.w) * 0.85); o.visible = pos.distanceTo(cam) < 70;
    }
    if (this.pet) { const n = (this.keeper ??= this.g.npcs.find((x) => x.id === 'ynudu')), p = this.pet; p.visible = !!n?.rig.group.visible; if (p.visible) { n.rig.b.armL.getWorldPosition(p.position); p.position.y += 0.075; p.position.x -= Math.cos(n.yaw) * 0.035; p.position.z += Math.sin(n.yaw) * 0.035; p.rotation.y = n.yaw + 0.25; p.head.rotation.y = Math.round(Math.sin(time * 0.8) * 1.5) * 0.45; p.in.rotation.x = Math.sin(time * 2.1) * 0.03; const f = Math.max(0, Math.sin(time * 0.37) * 12 - 11.2); p.pose(f, Math.sin(time * 26) * 0.6); } if (n && n.pos.distanceTo(h) < 9 && (this.coo -= dt) < 0) { this.coo = 20 + R() * 35; this.g.audio.play('coo', n.pos, 0.8); } }
  }
  odlet(b, dt, h, cam) {
    const { o, k, pos } = b; if (b.prec || (b.t -= dt) > 0) return; W.set(b.kam[0] * 8.5, pos.y - b.to.y < 11 ? 4.6 : 0.4, b.kam[1] * 8.5); b.vel.lerp(W, 1 - Math.exp(-dt * 2)); pos.addScaledVector(b.vel, dt); const yaw = Math.atan2(b.vel.x, b.vel.z); b.yaw += Math.atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw)) * Math.min(1, dt * 6); b.f = Math.min(1, b.f + dt * 6); o.rotation.set(-Math.atan2(b.vel.y, 8) * 0.7, b.yaw, 0, 'YXZ'); o.in.rotation.x = 0; b.w = (b.w ?? b.ph) + dt * k.flap; o.pose(b.f, 0.15 + Math.sin(b.w) * 0.85); o.visible = pos.distanceTo(cam) < 90; if (Math.hypot(pos.x - h.x, pos.z - h.z) > 85) { b.prec = true; o.visible = false; }
  }
  dispose() { for (const o of [...this.list.map((b) => b.o), this.pet]) if (o) { this.scene.remove(o); o.traverse((m) => { m.geometry?.dispose(); }); } this.list = []; this.pet = null; }
}
