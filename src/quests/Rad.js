import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { MIESTA, palica, stolicka } from '../world/rad.js';
import data from '../data/rad.json' with { type: 'json' };

/** Najvyšší rád zasadne iba kvôli Mussuhovi, ktorý vyhral a vrátil sa. */
const CESTY = { spolu: 'GOOD_ENDING', domov: 'SHADOW_ENDING' };
export const zasadne = ({ won = false, knelt = false, path = 'spolu' }, hrdina) => !!won && !knelt && hrdina === 'mussuh' && Object.hasOwn(CESTY, path);
const MACH = MIESTA.indexOf('mach'), STRED = [0, 1.1];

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
  clear() { this.hra = false; this.el.hidden = true; this.hlavy = null; this.duch = null; if (!this.tu) this.koniec = this.g.moving ? this.koniec : null; }
  bind(b) { b.on('dialogue:line', () => { if (this.hra) this.zaber(this.g.dialogue.current); }); }
  enter(id) {
    if (id !== 'rad') return; const g = this.g; this.t = 0; this.svit = -1; this.zjav = -1; this.siroko = 2.6; this.sedi = false; this.hlavy = g.zone.palice;
    for (const d of data.clenovia) { const i = MIESTA.indexOf(d.id), p = i < 0 ? stolicka(MACH, 1.25) : d.id === 'ubrantal' ? { ...palica(i) } : stolicka(i); if (d.id === 'ubrantal') { const s = stolicka(i); p.yaw = s.yaw; p.x += Math.sin(s.yaw) * 0.55; p.z += Math.cos(s.yaw) * 0.55; } const n = g.addNpc({ ...d, pos: [p.x, p.z, p.yaw * 180 / Math.PI] }, p); if (d.id === 'bistusk_duch') { this.duch = n; n.rig.ghost(true); n.rig.material.userData.u.uFade.value = 0; n.rig.group.visible = false; } }
    const [x, z] = STRED; g.hero.pos.set(x, 0, z); g.hero.yaw = g.hero.vy = Math.PI; const c = g.party.find((m) => m.id === 'pirri'); if (c) { c.pos.set(x + 0.95, 0, z - 0.1); c.yaw = c.vy = Math.PI; } this.zaber({ who: 'folokto' }); this.siroko = 3; g.snapCam = true;
  }
  /** Kto hovorí, toho vidno; `rad` pri replike spúšťa, čo sa v sieni práve deje. */
  zaber(l) {
    const g = this.g, w = l.who; this.siroko = 0; if (l.rad === 'duch') { this.zjav = 0; this.siroko = 1.5; } if (l.rad === 'hlasy' && this.svit < 0) this.rozsviet(); if (l.rad === 'hlasuj') this.pyta = this.t; else this.pyta = null; if (l.rad === 'sadni') this.sedi = true; this.kto = w; g.snapCam = true;
  }
  rozsviet() { this.svit = 0; this.siroko = 3.4; this.pyta = null; this.g.snapCam = true; this.g.audio.play('quest'); }
  kde(id) { const g = this.g; if (id === 'mussuh') return { p: g.hero.pos, yaw: this.sedi ? stolicka(MACH).yaw : Math.PI, y: this.sedi ? 1.28 : 1.62, r: 1.75 }; if (id === 'pirri') { const c = g.party.find((m) => m.id === 'pirri'); return { p: c.pos, yaw: c.yaw, y: 0.42, r: 1.35 }; } const n = g.npcs.find((x) => x.id === id); if (!n) return null; const s = n.scale ?? 1; return { p: n.pos, yaw: n.yaw0, y: n.pose === 'sit' ? 0.5 + 0.77 * s : 1.62 * s + (n === this.duch ? 0.36 : 0), r: id === 'bistusk_duch' ? 2.5 : 1.5 + s * 0.35 }; }
  view(dt) {
    if (!this.tu) return; const g = this.g; this.t += dt; if (!this.hra && this.koniec && !g.moving && !g.dialogue.active && g.state === 'play' && document.getElementById('fade').classList.contains('off')) { this.hra = true; g.hud.show(false); this.el.hidden = false; g.dialogue.play('rad_uvod', () => this.hotovo()); this.siroko = 3; }
    for (const c of g.party) { if (c.id === 'belle' || c.id === 'gadin') { c.pos.set(c.id === 'belle' ? 5 : -5, 0, 30); c.view.group.visible = false; } } // na zasadnutie prišiel iba Mussuh s mačkou
    const h = g.hero; if (this.sedi) { const s = stolicka(MACH); h.pos.set(s.x, h.pos.y, s.z); h.yaw = h.vy = s.yaw; h.pose2 = 'sit'; h.poseT2 = 9; h.view.group.position.set(s.x, 0, s.z); h.view.group.rotation.y = s.yaw; } if (h.view.b.weapon) h.view.b.weapon.scale.setScalar(this.sedi ? 0.001 : 1);
    for (const n of g.npcs) if (n.rig.b.weapon) n.rig.b.weapon.scale.setScalar(0.001);
    if (this.zjav >= 0 && this.duch) { this.zjav += dt; const n = this.duch, u = n.rig.material.userData.u, k = clamp(this.zjav / 1.8, 0, 1); n.rig.group.visible = true; u.uFade.value = 0.6 * k; u.uFlash.value.set('#0c3a1e').multiplyScalar(0.7 + Math.sin(this.t * 1.7) * 0.12); n.rig.group.position.y = n.pos.y + 0.36 + Math.sin(this.t * 1.2) * 0.04; if (Math.random() < dt * 9) g.fx.particle(n.pos.x + (Math.random() - 0.5), n.pos.y + 0.4 + Math.random() * 1.8, n.pos.z + (Math.random() - 0.5) * 0.8, 0, 0.35, 0, '#8af0a8', 0.05, 1.6, 0, 0.02, 0, 0.6); }
    if (this.pyta !== null && this.pyta !== undefined && this.t - this.pyta > 1.2 && g.time > g.talkEnd) this.rozsviet();
    if (this.svit >= 0 && this.hlavy) { this.svit += dt; for (let i = 0; i < this.hlavy.length; i++) { const m = this.hlavy[i]; if (!m) continue; const U = MIESTA[i] === 'ubrantal', od = U ? 1.15 : 0.35, k = clamp((this.svit - od) / 0.35, 0, 1); if (k > 0 && !m.userData.ide) { m.userData.ide = true; g.fx.burst(m.position, m.userData.farba, U ? 46 : 18, { up: U ? 5 : 2.4 }); if (U) g.audio.play('levelup'); } m.material.color.set(m.userData.farba).multiplyScalar(0.35 + k * (U ? 2.6 : 1.7)); m.scale.setScalar(1 + k * (U ? 1.1 : 0.5) + (k ? Math.sin(this.t * 3 + i) * 0.06 : 0)); } }
    this.kamera(dt);
  }
  kamera(dt) {
    const { pos, look } = this.oko; if ((this.siroko -= dt) > 0) { const zjav = this.zjav >= 0 && this.svit < 0, a = zjav ? 0.55 : 0.32 + this.t * 0.012, s = stolicka(MACH); if (zjav) { const y = s.yaw + 0.3; pos.set(s.x + Math.sin(y) * 4.2, 1.7, s.z + Math.cos(y) * 4.2); look.set(s.x, 1.45, s.z); } else { const u = this.g.camera.aspect < 0.8; pos.set(Math.sin(a) * (u ? 9.6 : 8.3), u ? 5.4 : 3.7, Math.cos(a) * (u ? 9.6 : 8.3)); look.set(0, 1.1, -1.4); } this.blizko = false; return; }
    if (!this.blizko) { this.blizko = true; this.g.snapCam = true; } const k = this.kde(this.kto); if (!k) return; const a = k.yaw + (this.kto === 'mussuh' && !this.sedi ? -0.42 : 0.3), x = k.p.x + Math.sin(a) * k.r, z = k.p.z + Math.cos(a) * k.r; pos.set(x, k.y + 0.1, z); look.set(k.p.x, k.y - 0.13, k.p.z); if (this.kto === 'bistusk_duch') { pos.y += 0.1; look.y -= 0.12; }
  }
  /** Preskočenie skončí rovnako ako dopočutá scéna. */
  preskoc() { const g = this.g; if (!this.hra) return; const d = g.dialogue; d.waiting = []; if (d.active) { d.lines = null; d.onEnd = null; g.bus.emit('dialogue:end', { id: 'rad_uvod' }); } this.hotovo(); }
  hotovo() { const g = this.g, a = this.koniec; if (!this.hra || !a) return; this.hra = false; this.el.hidden = true; g.flags.rad_vstup = true; g.finish(a); }
}
