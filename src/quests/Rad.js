import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { MIESTA, stolicka } from '../world/rad.js';
import { MIESTO, vlaj } from '../world/palice.js';
import { natiahni } from '../render/ruky.js';
import data from '../data/rad.json' with { type: 'json' };

/** Najvyšší rád zasadne iba kvôli Mussuhovi, ktorý vyhral a vrátil sa. */
const CESTY = { spolu: 'GOOD_ENDING', domov: 'SHADOW_ENDING' };
export const zasadne = ({ won = false, knelt = false, path = 'spolu' }, hrdina) => !!won && !knelt && hrdina === 'mussuh' && Object.hasOwn(CESTY, path);
const MACH = MIESTA.indexOf('mach'), STRED = [0, 1.1], VZNOS = 0.5, HORE = { ubrantal: 1.15 }, POD = ['legL', 'legR', 'skF', 'skB', 'skL', 'skR'];
const v = () => new THREE.Vector3(), bod = v(), lak = v(), pred = v(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

/** Zasadnutie medzi poslednou voľbou a záverečnou obrazovkou. Uložená hra ostáva pred finále, v sieni sa neukladá. */
export class Rad {
  constructor(game) {
    this.g = game; this.oko = { pos: new THREE.Vector3(), look: new THREE.Vector3() }; const e = (this.el = document.createElement('button')); e.id = 'preskoc'; e.type = 'button'; e.hidden = true; e.textContent = 'Preskočiť'; document.body.append(e);
    e.addEventListener('pointerdown', (x) => { x.preventDefault(); x.stopPropagation(); this.preskoc(); }); e.addEventListener('click', () => this.preskoc()); game.input.on('key', (k) => { if (this.hra && ['Escape', 'KeyP'].includes(k)) setTimeout(() => this.preskoc()); });
  }
  get tu() { return this.g.zone?.id === 'rad'; }
  get eye() { return this.tu ? this.oko : null; }
  /** Volá sa z finish(): keď má Rád zasadnúť, koniec počká. */
  vezmi(a) {
    const g = this.g; if (this.koniec || g.moving || !zasadne(a, g.hero?.id)) return false; this.koniec = { won: true, path: a.path ?? 'spolu' }; if (this.koniec.path === 'domov') g.flags.domov = true; else delete g.flags.domov;
    if (g.back) g.saves.write(g.back); g.saves.unlock(CESTY[this.koniec.path]); g.travel('rad'); return true;
  }
  clear() { this.hra = false; this.el.hidden = true; this.svetla = null; this.duch = null; if (!this.tu) this.koniec = this.g.moving ? this.koniec : null; }
  bind(b) { b.on('dialogue:line', () => { if (this.hra) this.zaber(this.g.dialogue.current); }); }
  enter(id) {
    if (id !== 'rad') return; const g = this.g; this.t = 0; this.svit = -1; this.zjav = -1; this.siroko = 2.6; this.sedi = false; this.svetla = g.zone.svetla; this.latka = g.zone.latka; this.pero = g.zone.pero;
    for (const d of data.clenovia) { const i = MIESTA.indexOf(d.id), p = i < 0 ? stolicka(MACH, 1.25) : stolicka(i, ['ubrantal', 'majster_to'].includes(d.id) ? -0.75 : 0); const n = g.addNpc({ ...d, pos: [p.x, p.z, p.yaw * 180 / Math.PI] }, p); if (d.id === 'bistusk_duch') { this.duch = n; n.rig.ghost(true); n.rig.material.userData.u.uFade.value = 0; n.rig.group.visible = false; } }
    const [x, z] = STRED; g.hero.pos.set(x, 0, z); g.hero.yaw = g.hero.vy = Math.PI; const c = g.party.find((m) => m.id === 'pirri'); if (c) { c.pos.set(x + 0.95, 0, z - 0.1); c.yaw = c.vy = Math.PI; } this.zaber({ who: 'folokto' }); this.siroko = 3; g.snapCam = true;
  }
  /** Kto hovorí, toho vidno; `rad` pri replike spúšťa, čo sa v sieni práve deje. */
  zaber(l) {
    const g = this.g, w = l.who; this.siroko = 0; if (l.rad === 'duch') { this.zjav = 0; this.siroko = 1.5; } if (l.rad === 'hlasy' && this.svit < 0) this.rozsviet(); if (l.rad === 'hlasuj') this.pyta = this.t; else this.pyta = null; if (l.rad === 'sadni') this.sedi = true; this.kto = w; g.snapCam = true;
  }
  rozsviet() { this.svit = 0; this.siroko = 3.4; this.pyta = null; this.g.snapCam = true; this.g.audio.play('quest'); }
  kde(id) { const g = this.g; if (id === 'mussuh') return { p: g.hero.pos, yaw: this.sedi ? stolicka(MACH).yaw : Math.PI, y: this.sedi ? 1.28 : 1.62, r: 1.75 }; if (id === 'pirri') { const c = g.party.find((m) => m.id === 'pirri'); return { p: c.pos, yaw: c.yaw, y: 0.42, r: 1.35 }; } const n = g.npcs.find((x) => x.id === id); if (!n) return null; const s = n.scale ?? 1; return { p: n.pos, yaw: n.yaw0, y: n.id === 'majster_to' ? 1.27 + VZNOS : n.pose === 'sit' ? 0.5 + 0.77 * s : 1.62 * s + (n === this.duch ? 0.36 : 0), r: id === 'bistusk_duch' ? 2.5 : 1.5 + s * 0.35 }; }
  view(dt) {
    if (!this.tu) return; const g = this.g; this.t += dt; if (!this.hra && this.koniec && !g.moving && !g.dialogue.active && g.state === 'play' && document.getElementById('fade').classList.contains('off')) { this.hra = true; g.hud.show(false); this.el.hidden = false; g.dialogue.play('rad_uvod', () => this.hotovo()); this.siroko = 3; }
    for (const c of g.party) { if (c.id === 'belle' || c.id === 'gadin') { c.pos.set(c.id === 'belle' ? 5 : -5, 0, 30); c.view.group.visible = false; } } // na zasadnutie prišiel iba Mussuh s mačkou
    const h = g.hero; if (this.sedi) { const s = stolicka(MACH); h.pos.set(s.x, h.pos.y, s.z); h.yaw = h.vy = s.yaw; h.pose2 = 'sit'; h.poseT2 = 9; h.view.group.position.set(s.x, 0, s.z); h.view.group.rotation.y = s.yaw; h.view.b.weapon?.quaternion.identity(); this.drz(h.view, 0.5, 0.45, 1.04); }
    for (const n of g.npcs) if (n.rig.b.weapon) n.rig.b.weapon.scale.setScalar(0.001);
    if (this.zjav >= 0 && this.duch) { this.zjav += dt; const n = this.duch, u = n.rig.material.userData.u, k = clamp(this.zjav / 1.8, 0, 1); n.rig.group.visible = true; u.uFade.value = 0.6 * k; u.uFlash.value.set('#0c3a1e').multiplyScalar(0.7 + Math.sin(this.t * 1.7) * 0.12); n.rig.group.position.y = n.pos.y + 0.36 + Math.sin(this.t * 1.2) * 0.04; if (Math.random() < dt * 9) g.fx.particle(n.pos.x + (Math.random() - 0.5), n.pos.y + 0.4 + Math.random() * 1.8, n.pos.z + (Math.random() - 0.5) * 0.8, 0, 0.35, 0, '#8af0a8', 0.05, 1.6, 0, 0.02, 0, 0.6); }
    if (this.pyta !== null && this.pyta !== undefined && this.t - this.pyta > 1.2 && g.time > g.talkEnd) this.rozsviet();
    if (this.svit >= 0) this.svit += dt; if (this.svetla) this.telo(dt);
    this.kamera(dt);
  }
  /** Pravá ruka obopne palicu, ktorá stojí `x` vpravo a `z` pred postavou. */
  drz(rig, x, z, y, lift = 0, strana = 'R') { const a = rig.group.rotation.y, s = Math.sin(a), c = Math.cos(a), p = rig.group.position; bod.set(p.x - c * x + s * z, y + lift, p.z + s * x + c * z); pred.set(s, 0, c); lak.set(-c * 0.8 - s * 0.3, -1, s * 0.8 - c * 0.3); natiahni(rig, strana, bod, lak, pred); }
  /** Vznášanie, ruky na paliciach, písanie a svetlá pri hlasovaní. */
  telo(dt) {
    const g = this.g, t = this.t; for (const n of g.npcs) {
      const L = this.svetla[n.id], G = n.rig.group, M = MIESTO[n.id], a = G.rotation.y, s = Math.sin(a), c = Math.cos(a); if (n.id === 'majster_to') { G.position.y = n.pos.y + VZNOS + Math.sin(t * 1.1) * 0.05; vlaj(this.latka, t); this.latka.position.copy(G.position); this.latka.rotation.y = a; for (const k of POD) n.rig.b[k].scale.setScalar(0.001); } if (!L) continue; const od = HORE[n.id] ?? 0.35, k = this.svit < 0 ? 0 : clamp((this.svit - od) / 0.35, 0, 1);
      if (M) { const uder = n.id === 'damagnusa' && this.svit >= 0 && this.svit < od ? Math.sin(Math.min(1, this.svit / (od * 0.8)) * Math.PI * 0.5) * 0.2 * (this.svit > od * 0.8 ? 1 - (this.svit - od * 0.8) / (od * 0.2) : 1) : 0, zem = n === this.duch ? G.position.y : 0; L.visible = G.visible; L.position.set(G.position.x - c * M[0] + s * M[1], zem + uder, G.position.z + s * M[0] + c * M[1]); L.rotation.y = a; this.drz(n.rig, M[0], M[1], zem + M[2], uder); if (L.userData.kvety) { const u = 0.5 + 0.5 * Math.sin(t * 0.8); L.userData.kvety.children.forEach((x) => x.scale.setScalar(0.25 + 0.95 * u)); L.userData.listy.children.forEach((x) => x.scale.setScalar(1.1 - 0.7 * u)); } }
      else if (n.id === 'fatamorgana') { L.visible = true; L.position.set(G.position.x + c * 0.7 + s * 0.12, 0.03, G.position.z - s * 0.7 + c * 0.12); L.rotation.set(-0.05, a, 0.06); } else { const H = n.rig.b.head; H.updateWorldMatrix(true, false); L.matrix.copy(H.matrixWorld); L.matrixWorldNeedsUpdate = true; L.visible = k > 0; }
      if (k > 0 && !L.userData.ide) { L.userData.ide = true; L.updateWorldMatrix(true, false); bod.copy(L.userData.hrot).applyMatrix4(L.matrixWorld); const U = n.id === 'ubrantal'; g.fx.burst(bod, L.userData.svieti[0].farba, U ? 46 : n.id === 'damagnusa' ? 34 : 14, { up: U ? 5 : 2.4 }); if (n.id === 'damagnusa') { g.fx.burst(L.position, '#ffb04a', 26, { up: 3.4 }); g.audio.play('clang', L.position); } if (U) g.audio.play('levelup'); }
      for (const x of L.userData.svieti) x.m.color.set(x.farba).multiplyScalar(0.35 + k * ((n.id === 'ubrantal' ? 2.4 : 1.6) + Math.sin(t * 3 + a) * 0.12)); if (n.id === 'caltik') this.pis(n, s, c);
    }
  }
  /** Caltik: pravá horná drží palicu, ľavá horná píše, pravá dolná drží zvitok a ľavá dolná opravuje predošlý zápis. */
  pis(n, s, c) {
    const P = this.pero, U = P.userData, t = this.t, r = n.rig, G = r.group.position, w = (x, y, z) => bod.set(G.x + c * x + s * z, y, G.z - s * x + c * z), Z = U.zvitok, hyb = Math.sin(t * 0.6) * 0.012; w(0.03, 0.93 + hyb, 0.4); Z.position.copy(bod); Z.rotation.set(-0.72, n.rig.group.rotation.y + Math.PI, 0, 'YXZ');
    lak.set(-c * 0.7, -1, s * 0.7); w(-0.12, 0.8 + hyb, 0.37); natiahni(r, '2R', bod, lak); const riadok = (t * 0.32) % 1, x = 0.1 - riadok * 0.14 + 0.03, yy = Math.sin(t * 13) * 0.004;
    lak.set(c, -0.5, -s); w(x + 0.07, 1.06 + yy + hyb, 0.36); natiahni(r, 'L', bod, lak); this.brko(U.brko, r.b.handL, 0.35); lak.set(c * 0.8, -1, -s * 0.8); w(0.15 + Math.sin(t * 2.1) * 0.02, 0.9 + Math.sin(t * 7.3) * 0.005 + hyb, 0.38); natiahni(r, '2L', bod, lak); this.brko(U.oprava, r.b.hand2L, 0.2);
  }
  brko(b, ruka, naklon) { ruka.updateWorldMatrix(true, false); bod.set(-0.012, -0.1, 0.02).applyMatrix4(ruka.matrixWorld); m4.extractRotation(ruka.matrixWorld); q4.setFromRotationMatrix(m4); b.position.copy(bod); lak.set(0.25, 0.8, naklon + 0.4).applyQuaternion(q4); lak.y = Math.abs(lak.y) + 0.8; lak.normalize(); b.quaternion.setFromUnitVectors(UP, lak); b.position.addScaledVector(lak, -0.05); }
  kamera(dt) {
    const { pos, look } = this.oko; if ((this.siroko -= dt) > 0) { const zjav = this.zjav >= 0 && this.svit < 0, a = zjav ? 0.55 : 0.32 + this.t * 0.012, s = stolicka(MACH); if (zjav) { const y = s.yaw + 0.3; pos.set(s.x + Math.sin(y) * 4.2, 1.7, s.z + Math.cos(y) * 4.2); look.set(s.x, 1.45, s.z); } else { const u = this.g.camera.aspect < 0.8; pos.set(Math.sin(a) * (u ? 9.6 : 8.3), u ? 5.4 : 3.7, Math.cos(a) * (u ? 9.6 : 8.3)); look.set(0, 1.1, -1.4); } this.blizko = false; return; }
    if (!this.blizko) { this.blizko = true; this.g.snapCam = true; } const k = this.kde(this.kto); if (!k) return; const a = k.yaw + (this.kto === 'mussuh' && !this.sedi ? -0.42 : 0.3), x = k.p.x + Math.sin(a) * k.r, z = k.p.z + Math.cos(a) * k.r; pos.set(x, k.y + 0.1, z); look.set(k.p.x, k.y - 0.13, k.p.z); if (this.kto === 'bistusk_duch') { pos.y += 0.1; look.y -= 0.12; }
  }
  /** Preskočenie skončí rovnako ako dopočutá scéna. */
  preskoc() { const g = this.g; if (!this.hra) return; const d = g.dialogue; d.waiting = []; if (d.active) { d.lines = null; d.onEnd = null; g.bus.emit('dialogue:end', { id: 'rad_uvod' }); } this.hotovo(); }
  hotovo() { const g = this.g, a = this.koniec; if (!this.hra || !a) return; this.hra = false; this.el.hidden = true; g.flags.rad_vstup = true; g.finish(a); }
}
