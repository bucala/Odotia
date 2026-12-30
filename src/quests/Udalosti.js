import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { dist2, yawTo } from '../core/math.js';
import { animateHuman } from '../render/anim.js';
import { makeRig } from '../render/models.js';
import { reached } from '../data/index.js';
import { Critter } from './Critter.js';
import { Z, pokoj, volne } from './pokoj.js';

const U = Z.udalosti, SKUPINA = 'cesta', KTO = Object.fromEntries(Z.ludia.map((l) => [l.id, l])), POKOJ = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null };
/** Malé príhody na cestách medzi úlohami. Naraz beží jedna, dá sa z nej odísť a nič tým nepokazíš. `life.cesta` = {n, dlh}. */
export class Udalosti {
  constructor(game) { this.g = game; this.t = U.prva; this.posledna = null; }
  get s() { const s = (this.g.life.cesta ??= {}); s.n ??= 0; return s; }
  clear() { this.koniec(true); }
  clovek(id, p, viac = {}) { const g = this.g, n = g.addNpc({ ...KTO[id], pos: [p.x, p.z, yawTo(p, g.hero.pos) * 57.3], silent: true, ...viac }, p); (this.ludia ??= []).push(n); return n; }
  koniec(tvrdo) {
    const g = this.g, d = this.d; if (!d) return; this.d = null; this.t = U.pauza * (0.75 + Math.random() * 0.5); if (d.kon) { g.scene.remove(d.jazdec.group); d.jazdec.dispose(); d.kon.dispose(); } if (d.k) { if (d.cols) for (const c of d.cols) g.zoneMap.removeStatic(c); g.scene.remove(d.k); d.k.traverse((o) => o.geometry?.dispose()); }
    if (d.id === 'metelica') { g.hero?.buffs && (g.hero.buffs = g.hero.buffs.filter((x) => x.id !== 'metelica')); } if (!tvrdo) for (const n of this.ludia ?? []) if (g.npcs.includes(n)) g.dropNpc(n); this.ludia = [];
    if (!tvrdo) for (const c of [...g.combat.chars]) if (c.group === SKUPINA) { g.combat.chars.splice(g.combat.chars.indexOf(c), 1); g.dropView(c); }
  }
  odmena(dar, titul) { const g = this.g; this.s.n++; if (dar) g.ext.nasledky.dar(dar); g.audio.play('quest'); if (titul) g.hud.toast(titul[1], titul[0]); g.save(); }
  tick(dt) {
    const g = this.g; if (this.d) { this[this.d.id](dt); return; } if ((this.t -= dt) > 0) return; this.t = 4; const L = U.kraje[g.zone.id]; if (!L || !reached(g.quests.step, U.od) || !pokoj(g) || g.quests.activeSide.length > 2) return;
    if (this.s.dlh && Math.random() < 0.5) { this.s.dlh = false; this.t = U.pauza; g.hud.toast(U.putnik.vratene[1], U.putnik.vratene[0]); g.ext.nasledky.dar(U.putnik.vratka); g.save(); return; }
    const moze = L.filter((id) => id !== this.posledna && (id !== 'preteky' || (g.horse.owned && this.volnaTrat()))), id = moze[Math.floor(Math.random() * moze.length)]; if (id) this.zacni(id);
  }
  volnaTrat() { return Math.hypot(this.g.hero.pos.x - U.preteky.trat[0][0], this.g.hero.pos.z - U.preteky.trat[0][1]) < 45; }
  zacni(id) { const p = id === 'preteky' ? { x: U.preteky.trat[0][0], z: U.preteky.trat[0][1] } : id === 'metelica' ? {} : volne(this.g, id === 'voz' ? 24 : 15, id === 'voz' ? 2.8 : 0.8); if (!p) return false; this.posledna = id; this.d = { id, p, t: 0 }; this.g.hud.toast(U[id].titul[1], U[id].titul[0]); this[`${id}0`](p); return true; }
  /** Kam ukazuje znak na mape a lúč, keď príhoda beží. */
  get miesto() { const d = this.d; return d?.p?.x !== undefined ? d.p : null; }

  // ---- prepadnutý voz ---------------------------------------------------------
  voz0(p) {
    const g = this.g, pred = g.zoneMap.statics.length, k = new Kit(g.zoneMap, 91), a = yawTo(p, g.hero.pos) + 1.57; p.y = g.zoneMap.heightAt(p.x, p.z);
    k.at(p.x, 0, p.z, a, () => { k.box('wood', 0, 0.62, 0, 1.5, 0.12, 2.9, '#7a5a3a', 0.06); for (const s of [1, -1]) { k.box('wood', s * 0.74, 0.74, 0, 0.07, 0.5, 2.9, '#6a4c32', 0.06); for (const z of [0.95, -0.95]) if (s + z !== 1.95) { k.add('wood', new THREE.TorusGeometry(0.42, 0.06, 7, 22).rotateY(Math.PI / 2), s * 0.92, 0.42, z, 0, 0, 0, '#5a3e28'); for (let i = 0; i < 3; i++) k.box('wood', s * 0.92, 0.4, z, 0.04, 0.04, 0.8, '#5a3e28'); } } k.add('wood', new THREE.TorusGeometry(0.42, 0.06, 7, 22).rotateX(Math.PI / 2), 1.8, 0.08, 1.4, 0, 0, 0, '#5a3e28'); k.add('flag', new THREE.CylinderGeometry(0.85, 0.85, 1.9, 16, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), 0, 1.15, -0.4, 0, 0, 0, '#d8c8a4'); k.crate(0.2, 0.9, 0.5, 0.3, 2); k.barrel(-1.9, 1); k.solidBox(0, 0, 0.9, 1.5, 1.6); });
    this.d.k = k.finish(g.scene); this.d.k.position.y = p.y; this.d.cols = g.zoneMap.statics.slice(pred); const at = { x: p.x + Math.sin(a) * 2.5, z: p.z + Math.cos(a) * 2.5 }; this.d.n = this.clovek('kocis', at, { pose: 'tremble' }); g.tell('bark', U.voz.volanie);
    U.voz.prepad[g.zone.id].forEach((t, i) => { const q = a + 1.57 + (i - 1) * 0.9, e = g.spawnEnemy(t, p.x + Math.sin(q) * 4, p.z + Math.cos(q) * 4, SKUPINA); e.yaw = yawTo(e.pos, p); });
  }
  voz(dt) {
    const g = this.g, d = this.d; if (!d.ok && g.cleared(SKUPINA)) { d.ok = true; d.t = 0; d.n.pose = null; g.tell('bark', U.voz.vdaka); this.odmena(U.voz.dar, U.voz.hotovo); } if (d.ok && (d.t += dt) < 25) return; if (dist2(g.hero.pos, d.p) > (d.ok ? 30 : 75)) this.koniec();
  }
  // ---- stratený pútnik --------------------------------------------------------
  putnik0(p) { const n = (this.d.n = this.clovek('putnik', p, { silent: false })); n.go = () => this.porad(n); }
  porad(n) {
    const g = this.g, P = U.putnik, d = this.d; if (!d || d.ok) return; n.talking = true; const L = [{ text: P.volby[0], next: [P.cesta], set: { flag: 'cesta_cesta' } }]; if (g.bag.coins >= 10) L.push({ text: P.volby[1], next: [P.mince], set: { flag: 'cesta_mince' } }); L.push({ text: P.volby[2], next: [P.nic] });
    g.dialogue.play('putnik', () => { n.talking = false; d.ok = true; n.silent = true; n.go = undefined; const v = g.flags.cesta_mince ? 'mince' : g.flags.cesta_cesta ? 'cesta' : ''; delete g.flags.cesta_mince; delete g.flags.cesta_cesta; if (v === 'mince') { g.bag.coins -= 10; this.s.dlh = true; } this.odmena(v === 'cesta' ? P.dar : null); n.path = [[n.pos.x + Math.sin(n.yaw) * -40, n.pos.z + Math.cos(n.yaw) * -40]]; n.speed = 1.5; n.rest = 0; }, [{ ...P.slovo, choices: L }]);
  }
  putnik(dt) { const d = this.d; if (d.ok) d.t += dt; if (d.t > 30 || dist2(this.g.hero.pos, d.n.pos) > (d.ok ? 28 : 70)) this.koniec(); }
  // ---- snehová búrka ----------------------------------------------------------
  metelica0() { const g = this.g, W = g.ext.pocasie; W.zmen('sneh'); W.zvysok = U.metelica.cas + 10; const [x, z] = Z.ohen.miesta.mraz; this.d.p = { x, z }; g.tell('bark', U.metelica.zaciatok); }
  metelica(dt) {
    const g = this.g, d = this.d, W = g.ext.pocasie; d.t += dt; W.sneh = Math.min(1, W.sneh + dt * 0.5); g.hero.addBuff('metelica', { speed: 0.78 }, 0.5); if (dist2(g.hero.pos, d.p) < 4.5) { g.tell('bark', U.metelica.koniec); this.odmena(U.metelica.dar, U.metelica.hotovo); W.zvysok = 5; this.koniec(); } else if (d.t > U.metelica.cas) this.koniec();
  }
  // ---- preteky ----------------------------------------------------------------
  preteky0(p) {
    const g = this.g, d = this.d, kon = new Critter(g, { model: 'vranik', id: 'posol_kon', at: [p.x + 2, p.z], home: [p.x, p.z, 1], speed: 2, run: 8.6, keep: true, far: 160, radius: 0.6 }); kon.wait = 1e9; d.kon = kon; d.jazdec = makeRig(KTO.posol.model); g.scene.add(d.jazdec.group); d.i = -1; d.moje = 0; d.jeho = 0; g.tell('bark', U.preteky.vyzva);
  }
  near(t) { const d = this.d, g = this.g; if (d?.id !== 'preteky' || d.i >= 0) return; const q = dist2(g.hero.pos, d.kon.pos); if (q < 5) t(q * 0.3, { label: U.preteky.label, ride: true, go: () => this.start() }); }
  start() { const g = this.g, d = this.d; if (!g.horse.on) { g.hud.toast(U.preteky.pesi, U.preteky.titul[0]); return; } d.i = 0; d.t = 0; d.moje = d.jeho = 1; d.kon.wait = 0; d.kon.follow = () => [this.bod(d.jeho), 0.4]; g.audio.play('horn'); this.znak(); }
  bod(i) { const [x, z] = U.preteky.trat[Math.min(i, U.preteky.trat.length - 1)]; return (this.B ??= {}).x = x, this.B.z = z, this.B; }
  znak() { const g = this.g, b = this.bod(this.d.moje); this.d.p = { x: b.x, z: b.z }; this.d.z = 0; }
  preteky(dt) {
    const g = this.g, d = this.d, T = U.preteky.trat; d.kon.tick(dt); d.t += dt; if (d.i < 0) { d.kon.yaw = yawTo(d.kon.pos, g.hero.pos); if (d.t > 90 || dist2(g.hero.pos, d.kon.pos) > 80) this.koniec(); return; } if (d.ok) { if (d.t > 8) this.koniec(); return; }
    if ((d.z -= dt) <= 0) { d.z = 0.9; g.fx.ring(new THREE.Vector3(d.p.x, g.zoneMap.heightAt(d.p.x, d.p.z) + 0.1, d.p.z), 3.6, '#ffd27a', 0.9); } if (dist2(g.hero.pos, d.p) < 4.2) { d.moje++; g.audio.play('coin', null, 1, 0, 0.8 + d.moje * 0.1); if (d.moje < T.length) this.znak(); } const b = this.bod(d.jeho); if (dist2(d.kon.pos, b) < 2.4) d.jeho++;
    if (d.moje < T.length && d.jeho < T.length && d.t < U.preteky.cas) return; const v = d.moje >= T.length; d.ok = true; d.t = 0; d.kon.follow = null; d.kon.wait = 1e9; g.tell('bark', v ? U.preteky.vyhral : U.preteky.prehral); if (v) this.odmena(U.preteky.dar, U.preteky.vyhra); else g.hud.toast(U.preteky.prehra[1], U.preteky.prehra[0]);
  }
  view(dt) { const d = this.d; if (!d?.kon) return; d.kon.view(dt); const r = d.jazdec, k = d.kon, G = r.group; G.visible = k.group.visible; if (!G.visible) return; G.position.set(k.pos.x, k.pos.y + 0.6 + Math.abs(Math.sin(this.g.time * 9)) * Math.min(k.v, 6) * 0.012, k.pos.z); G.rotation.y = k.yaw; animateHuman(r, POKOJ, dt, (this.o ??= { speed: 0, idle: 9, ride: true, saddle: true })); }
  /** Beží príhoda s miestom na mape: lúč na ňu ukáže iba v pretekoch a v búrke. */
  target() { const d = this.d; return d && (d.id === 'metelica' || (d.id === 'preteky' && d.i >= 0 && !d.ok)) ? { x: d.p.x, z: d.p.z, h: 3, beam: 1 } : null; }
}
