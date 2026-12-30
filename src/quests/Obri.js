import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import { reached } from '../data/index.js';

const VEC = 'o_obri', ROH = 'o_hrungar', OHEN = { x: 7, z: -44 }, BLIZKO = 5.2, R = 0.62, HORA = [['obor', -27, -19], ['obor', -35, -24]], BRLOH = [-6, -41], D = new THREE.Vector3();
/** Hora obrov po dohode s Hrungarom: syry na večeru, mier s obrami a roh položený pri Yetoslavovom brlohu. */
export class Obri {
  constructor(game) { this.g = game; this.syry = []; this.obri = []; }
  stav(id) { return this.g.quests.side[id]?.state; }
  get miesta() { return this.g.data.quests.side.find((q) => q.id === VEC).objective.miesta; }
  get doma() { return (this.g.life.syry ??= []); }

  enter(id) {
    this.les = id === 'les'; this.mraz = id === 'mraz'; const g = this.g; this.nove = true; if (this.mraz && g.flags.roh_polozeny) this.poloz(); if (!this.les || !reached(g.quests.step, 'm11')) return;
    this.ohnisko(); this.vyloz(); for (const [t, x, z] of HORA) this.obri.push(g.spawnEnemy(t, x, z)); if (this.stav(VEC) === 'done') this.mier(true);
  }
  clear() { const g = this.g; for (const o of [this.fire, this.roh, ...this.syry.map((s) => s.m)]) if (o) { g.scene.remove(o); o.traverse((m) => { m.geometry?.dispose(); for (const x of [m.material].flat()) x?.dispose(); }); } this.fire = this.roh = null; this.syry = []; this.obri = []; this.les = this.mraz = false; }
  bind(b) {
    b.on('side:start', ({ quest }) => { if (quest.id === VEC && this.les) this.vyloz(); });
    b.on('side:done', ({ quest }) => { if (quest.id === VEC) this.mier(true); if (quest.id === ROH) this.odpoved(); });
    b.on('quest:complete', ({ quest }) => { if (quest.id === 'm11' && this.les && !this.fire) setTimeout(() => { if (this.les && !this.fire) this.ohnisko(); }, 0); });
    b.on('char:damaged', ({ char, source }) => { if (char.mier && source === this.g.hero) this.mier(false); });
  }
  /** Obri po večeri na nikoho neútočia. Mier skončí, iba ak ich udrie sám hrdina, a po návrate do lesa platí znova. */
  mier(je) { for (const c of this.obri) { c.mier = je; if (je) { c.ai.awake = false; c.ai.target = null; } else c.ai.awake = true; } }

  kamUlohy(q) { if (this.stav(q.id) !== 'active') return null; if (q.id === ROH) return this.mraz ? [BRLOH] : null; if (q.id !== VEC) return null; const L = this.syry.filter((s) => !s.doma); return L.length ? L.map((s) => [s.p.x, s.p.z]) : this.miesta.filter((_, i) => !this.doma.includes(i)); }

  // ---- syry -----------------------------------------------------------------
  ohnisko() {
    const g = this.g, o = (this.fire = new THREE.Group()), y = g.zoneMap.heightAt(OHEN.x, OHEN.z), S = new THREE.MeshStandardMaterial({ color: '#5e6066', roughness: 0.95 }), W = new THREE.MeshStandardMaterial({ color: '#5a3e28', roughness: 0.9 });
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 + (i % 3) * 0.07), S); m.position.set(Math.cos(a) * 1.7, 0.12, Math.sin(a) * 1.7); m.rotation.set(i, i * 2, 0); o.add(m); } for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2, 9), W); m.position.set(Math.cos(i * 1.256) * 0.45, 0.6, Math.sin(i * 1.256) * 0.45); m.rotation.set(Math.sin(i * 1.256) * -0.65, 0, Math.cos(i * 1.256) * 0.65); o.add(m); }
    o.traverse((m) => { m.castShadow = m.receiveShadow = true; }); o.position.set(OHEN.x, y, OHEN.z); g.scene.add(o); g.zoneMap.add({ x: OHEN.x, z: OHEN.z, r: 1.7, h: 0.8 }); g.zone.lights.push({ pos: new THREE.Vector3(OHEN.x, y + 1.2, OHEN.z), color: '#ff8a3a', power: 3.2, flame: true, big: 3 });
  }
  vyloz() {
    const s = this.stav(VEC); if (!s || this.syry.length) return; const g = this.g, K = new THREE.MeshStandardMaterial({ color: '#e0a838', roughness: 0.55 }), B = new THREE.MeshStandardMaterial({ color: '#f4dc8a', roughness: 0.7 });
    for (const [i, [x, z]] of this.miesta.entries()) {
      const doma = s !== 'active' || this.doma.includes(i), m = new THREE.Group(), k = new THREE.Group(); k.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.42, 40).rotateZ(Math.PI / 2), [K, B, B])); for (let j = 0; j < 7; j++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (j % 3) * 0.025, 10, 8).scale(0.35, 1, 1), K); d.position.set(j % 2 ? 0.205 : -0.205, Math.cos(j * 2.4) * R * (0.3 + (j % 3) * 0.2), Math.sin(j * 2.4) * R * (0.3 + (j % 3) * 0.2)); k.add(d); }
      m.add(k); m.traverse((o) => { o.castShadow = true; }); g.scene.add(m); const y = { i, m, k, p: new THREE.Vector3(x, 0, z), vx: 0, vz: 0, yaw: Math.PI / 2, otoc: 0, doma, lezi: 0 }; if (doma) this.kOhnu(y); else g.zoneMap.ground(y.p); this.syry.push(y); this.kresli(y);
    }
  }
  kOhnu(s) { const a = -0.5 + s.i * 0.75; s.p.set(OHEN.x + Math.cos(a) * 2.7, 0, OHEN.z + Math.sin(a) * 2.7); this.g.zoneMap.ground(s.p); s.vx = s.vz = 0; s.doma = true; s.yaw = -a; }
  kresli(s) { s.m.position.set(s.p.x, s.p.y + (s.doma ? 0.22 : R), s.p.z); s.m.rotation.set(0, s.yaw, s.doma ? Math.PI / 2 : 0); s.k.rotation.x = s.otoc; }
  /** Syr sa kotúľa po svahu sám, hrdina ho tlačí a usmerňuje tým, z ktorej strany doň vojde. */
  kotulaj(s, dt) {
    const g = this.g, M = g.zoneMap, p = s.p, h = g.hero, e = 0.6, gx = (M.heightAt(p.x + e, p.z) - M.heightAt(p.x - e, p.z)) / (2 * e), gz = (M.heightAt(p.x, p.z + e) - M.heightAt(p.x, p.z - e)) / (2 * e), v0 = Math.hypot(s.vx, s.vz);
    if (v0 > 0.25 || s.tlak > 0) { s.vx -= gx * 6 * dt; s.vz -= gz * 6 * dt; } s.tlak = Math.max(0, (s.tlak ?? 0) - dt); const dx = p.x - h.pos.x, dz = p.z - h.pos.z, d = Math.hypot(dx, dz) || 1, dotyk = R + h.radius + 0.12;
    if (d < dotyk) { const ox = OHEN.x - p.x, oz = OHEN.z - p.z, ol = Math.hypot(ox, oz) || 1, k = (dx * ox + dz * oz) / (d * ol) > 0.2 ? 0.7 : 0; let sx = dx / d + ox / ol * k, sz = dz / d + oz / ol * k; const sl = Math.hypot(sx, sz); sx /= sl; sz /= sl; const v = Math.max(2.4, (h.speedNow ?? 0) * 1.2), u = s.vx * sx + s.vz * sz; /* kto tlačí zhruba k ohňu, tomu syr nabehne na smer */ if ((h.speedNow ?? 0) > 0.6 && u < v) { s.vx += (v - u) * sx; s.vz += (v - u) * sz; s.tlak = 0.4; if (!(s.zv > g.time)) { s.zv = g.time + 0.5; g.audio.play('dopad', p, 0.5, 0, 0.8); } } p.x = h.pos.x + dx / d * dotyk; p.z = h.pos.z + dz / d * dotyk; }
    { const ox = OHEN.x - p.x, oz = OHEN.z - p.z, ol = Math.hypot(ox, oz) || 1, w = Math.hypot(s.vx, s.vz), f = Math.min(1, dt * 1.3); if (w > 0.4 && (s.vx * ox + s.vz * oz) / (w * ol) > -0.3) { s.vx += (ox / ol * w - s.vx) * f; s.vz += (oz / ol * w - s.vz) * f; } } // rozkotúľaný syr sa sám stáča k ohňu
    const tr = Math.exp(-0.75 * dt); s.vx *= tr; s.vz *= tr; const v = Math.hypot(s.vx, s.vz); if (v > 7) { s.vx *= 7 / v; s.vz *= 7 / v; } if (v < 0.25 && s.tlak <= 0) s.vx = s.vz = 0;
    const ax = p.x + s.vx * dt, az = p.z + s.vz * dt; p.x = ax; p.z = az; M.resolve(p, R * 0.85); const nx = p.x - ax, nz = p.z - az, n = Math.hypot(nx, nz); if (n > 1e-4) { const u = (s.vx * nx + s.vz * nz) / n; if (u < 0) { s.vx -= 1.4 * u * nx / n; s.vz -= 1.4 * u * nz / n; if (u < -1.5) g.audio.play('dopad', p, 0.7); } }
    M.ground(p); if (v > 0.2) { const c = Math.atan2(s.vx, s.vz); s.yaw = c; s.otoc += v * dt / R; }
    const od = dist2(p, OHEN); if (od < BLIZKO) return this.dosiel(s); if (od > 62) { const [x, z] = this.miesta[s.i]; p.set(x, 0, z); M.ground(p); s.vx = s.vz = 0; g.hud.toast('Obri ho vyniesli späť na kopec', 'Syr sa odkotúľal'); }
  }
  dosiel(s) { const g = this.g; this.kOhnu(s); if (!this.doma.includes(s.i)) this.doma.push(s.i); g.audio.play('dopad', s.p, 1); g.fx.dust(s.p.clone(), 1.4, 18, '#e8d8a0', { up: 2 }); const q = g.quests.side[VEC]; if (q?.state === 'active') q.n = this.doma.length - 1; g.bus.emit('quest:bring', { tag: 'syry' }); g.hud.quest(); g.save(); }

  // ---- roh ------------------------------------------------------------------
  near(t) { const g = this.g; if (!this.mraz || this.stav(ROH) !== 'active' || g.flags.roh_polozeny || g.yeti.angry || g.fighting) return; const d = Math.hypot(g.hero.pos.x - BRLOH[0], g.hero.pos.z - BRLOH[1]); if (d < 2.8) t(d * 0.3, { label: 'Položiť Hrungarov roh', go: () => { this.poloz(); g.audio.play('dopad', g.hero.pos, 0.4); g.fx.burst(this.roh.position.clone(), '#ffe6b0', 24, { up: 2 }); g.hud.toast('Vráť sa k Hrungarovi', 'Roh leží pri brlohu'); g.raise('roh_polozeny'); g.hud.quest(); g.save(); } }); }
  poloz() {
    if (this.roh) return; const g = this.g, o = (this.roh = new THREE.Group()), P = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.9; P.push(new THREE.Vector3(Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62)); } const c = new THREE.CatmullRomCurve3(P), m = new THREE.TubeGeometry(c, 26, 0.13, 12), v = m.attributes.position, n = 13; for (let i = 0; i <= 26; i++) { const q = c.getPointAt(i / 26), k = 1 - 0.8 * i / 26; for (let j = 0; j < n; j++) { const x = i * n + j; v.setXYZ(x, q.x + (v.getX(x) - q.x) * k, q.y + (v.getY(x) - q.y) * k, q.z + (v.getZ(x) - q.z) * k); } } m.computeVertexNormals();
    o.add(new THREE.Mesh(m, new THREE.MeshStandardMaterial({ color: '#b8a582', roughness: 0.6, side: THREE.DoubleSide }))); const zl = new THREE.MeshStandardMaterial({ color: '#d8a840', metalness: 0.9, roughness: 0.3 }); for (const [t, r] of [[0.01, 0.135], [0.4, 0.095]]) { const k = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 8, 22), zl), q = c.getPointAt(t); k.position.copy(q); k.lookAt(q.clone().add(c.getTangentAt(t))); o.add(k); }
    o.scale.setScalar(1.3); o.position.set(BRLOH[0], g.zoneMap.heightAt(...BRLOH) + 0.02, BRLOH[1]); o.traverse((x) => { x.castShadow = true; }); g.scene.add(o);
  }
  /** Kto uteká popri brlohu, Yetoslava zobudí. Úlohu tým nepokazí, iba počká, kým obor vychladne. */
  potichu(dt) { const g = this.g, h = g.hero; if (this.stav(ROH) !== 'active' || g.flags.roh_polozeny || g.yeti.angry || !g.yeti.on || dist2(h.pos, g.yeti.pos) > 12) { this.hluk = 0; return; } this.hluk = (h.speedNow ?? 0) > h.def.stats.speed * 1.2 || h.ride ? this.hluk + dt : Math.max(0, this.hluk - dt); if (this.hluk > 1.1) { this.hluk = 0; g.yeti.provoke(); } }
  /** Z mrazivého kraja zaznie roh a hora odpovie. */
  odpoved() { this.znie = 0.01; this.dalsie = 0; }
  ozvena(dt) { this.znie += dt; const g = this.g; if (this.dalsie === 0 && this.znie > 1.2) { this.dalsie = 1; g.audio.play('roh', null, 0.55, -0.5); } else if (this.dalsie === 1 && this.znie > 5) { this.dalsie = 2; g.audio.play('roh', null, 0.9, 0.4, 0.62); g.fx.shake(0.35, g.hero.pos); g.audio.play('quake', null, 0.4); } else if (this.dalsie === 2 && this.znie > 7.4) { this.znie = 0; g.audio.play('roh', null, 0.3, 0.7, 0.62); } }

  tick(dt) {
    if (this.znie > 0) this.ozvena(dt); if (this.mraz) this.potichu(dt); if (!this.les) return; if (this.nove) { this.nove = false; const q = this.g.quests.side[VEC]; if (q?.state === 'active') q.n = this.doma.length; this.g.hud.quest(); }
    if (this.stav(VEC) === 'active') for (const s of this.syry) if (!s.doma && dist2(s.p, this.g.hero.pos) < 70) this.kotulaj(s, dt);
  }
  view() { if (this.les) for (const s of this.syry) if (!s.doma) this.kresli(s); else if (!s.hot) { s.hot = true; this.kresli(s); } }
}
