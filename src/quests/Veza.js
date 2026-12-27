import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import { DIM, buildVeza } from '../world/veza.js';

const OMEGA = 2.7, HIT = 0.5, NEAR = 14;
/** Jeden krok kyvadla. Vráti silu úderu, keď zvon v krajnej polohe narazí na srdce, inak 0. */
export function sway(s, dt) {
  const was = s.v; s.v += (-OMEGA * OMEGA * Math.sin(s.a) - s.v * 0.16) * dt; s.a += s.v * dt; const turn = was * s.v < 0; if (turn && Math.abs(s.a) < 0.012) { s.a = 0; s.v = 0; } return turn && Math.abs(s.a) > HIT ? Math.min(1, Math.abs(s.a)) : 0;
}
/** Potiahnutie lana vždy pridá v smere, ktorým sa zvon práve hýbe, najviac však po bezpečný rozkyv. */
export function pull(s) { s.v += (s.v < 0 ? -1 : 1) * 1.05; const max = OMEGA * 1.0; s.v = Math.max(-max, Math.min(max, s.v)); }

/** Kostolná veža: výstup po točitých schodoch, zvon, zatúlané holuby a nápis na oltári. */
export class Veza {
  constructor(game) { this.g = game; this.v = null; }
  get cfg() { return this.g.data.life.veza; }
  get def() { return this.g.zone?.def?.veza; }
  enter() {
    const g = this.g, d = this.def; if (!d) return; this.v = buildVeza(g.scene, d, g.zone.lights); this.s = { a: 0, v: 0 }; this.t = 0; this.trail = []; this.v.show(null); const sp = this.v.sp; sp.allow = (p) => p === g.hero?.pos || p === this.cat?.pos; g.zoneMap.tower = sp;
    this.col = g.zoneMap.add({ x: sp.x, z: sp.z, r: DIM.RO, h: d.top + DIM.HEAD, veza: true });
  }
  clear() { this.v?.dispose(); this.v = null; if (this.g.hero) this.g.hero.up = false; for (const c of this.g.party ?? []) { c.up = false; if (c.tower) { c.goal = null; c.tower = false; } } }
  get cat() { return this.g.party?.find((c) => c.immortal); }
  /** Je hrdina vo veži? */
  get in() { return !!this.v?.sp.has(this.g.hero.pos); }
  /** Miesta, kde sedia zatúlané holuby, kým ich nevyplaší zvon. */
  get perches() { return this.v && !this.g.flags.holuby_doma ? this.v.sills : []; }
  /** Kamera vo veži: bližšia polovica múru sa nekreslí, prekáža iba kostol a okolité domy. */
  tick(dt) {
    if (!this.v) return; const g = this.g, h = g.hero, v = this.v, inn = this.in, y = h.pos.y, top = v.sp.top; v.show(inn ? y : null); h.up = inn && y > 1.8;
    const cat = this.cat; if (cat) { cat.up = h.up; if (inn) { const l = this.trail.at(-1); if (!l || Math.hypot(l.x - h.pos.x, l.y - h.pos.y, l.z - h.pos.z) > 0.25) this.trail.push(h.pos.clone()); if (this.trail.length > 7) this.trail.shift(); } }
    if (cat) { if (inn && y > 0.3) { const q = this.trail[0]; if (q) { const d = Math.hypot(q.x - cat.pos.x, q.z - cat.pos.z), far = d > 4 || Math.abs(q.y - cat.pos.y) > 1.2; v.sp.in.add(cat.pos); if (far) cat.pos.copy(q); else if (this.trail.length > 6) { const k = Math.min(1, dt * 5); if (d > 0.12) cat.yaw = Math.atan2(q.x - cat.pos.x, q.z - cat.pos.z); cat.pos.lerp(q, k); } cat.move.set(0, 0, 0); cat.goal = cat.pos.clone(); cat.tower = true; } } else if (cat.tower) { cat.tower = false; cat.goal = null; if (!inn) { v.sp.in.delete(cat.pos); this.trail = []; const o = v.sp.at(DIM.RO + 1.4, DIM.DOOR); cat.pos.set(o.x, 0, o.z); g.zoneMap.ground(cat.pos); } } }
    // ostatní počkajú pri dverách
    const wait = inn && !g.homes.now; let i = 0; for (const c of g.party) { if (c === h || c.immortal) continue; if (wait) { const o = v.sp.at(DIM.RO + 1.7, DIM.DOOR + (i++ ? 0.35 : -0.35)); c.goal = o; c.tower = true; } else if (c.tower) { c.goal = null; c.tower = false; } }
    this.t = Math.max(0, this.t - dt); if (inn && y > top - 0.5 && !g.flags.zvonica) { g.raise('zvonica'); this.say(this.cfg.hore); g.save(); }
    this.swing(dt);
  }
  swing(dt) {
    const s = this.s, v = this.v; if (!s.a && !s.v) return; const n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { const f = sway(s, dt / n); if (f) this.toll(f); }
    v.swing.rotation.x = s.a; v.tongue.rotation.x = -s.a * 0.55 - Math.sign(s.a) * Math.min(0.22, Math.abs(s.a) * 0.4); v.rope.position.y = v.sp.top + 3.35 + s.a * 0.45; v.rope.rotation.x = s.v * 0.03;
  }
  /** Kým mestské zvony mlčia, je srdce zvona obalené handrami: iba zaduní a počuť ho len vo veži a tesne pri kostole. Potom zvoní po celom meste. Holuby na okraji nevydržia ani jedno. */
  toll(f) {
    const g = this.g, inn = this.in, at = inn ? null : this.v.bell, loud = g.flag('zvony_zvonia'); if (loud) g.audio.play('bell', at, 1.3 + f * 0.9, 0, 0.62); else if (inn || dist2(g.hero.pos, at) < NEAR) g.audio.play('dunenie', at, 0.6 + f * 0.4); g.fx.shake?.(0.05 * f); if (inn && loud) g.fx.ring(this.v.bell.clone(), 3.2, '#ffe6a0', 0.7);
    if (g.flags.holuby_doma) return; g.raise('holuby_doma'); g.birds?.release(); g.audio.play('flutter', this.v.bell, 1); g.hud.toast(...this.cfg.vyplasene); this.say(this.cfg.leteli); g.save();
  }
  say(l) { for (const q of l) if (!q.if || this.g.flag(q.if)) this.g.bus.emit('bark', q); }
  ring() { pull(this.s); this.t = 0.45; this.g.audio.play('creak', null, 0.6, 0, 1.3); if (!this.g.flags.zvon_tahal) { this.g.raise('zvon_tahal'); this.say(this.cfg.tahaj); } }
  near(t) {
    const g = this.g, h = g.hero.pos; if (!this.v || g.fighting) return; if (this.in && h.y > this.v.sp.top - 0.5 && !this.t) { const d = dist2(h, this.v.hemp); if (d < 2.6) t(d * 0.5, { label: Math.abs(this.s.a) + Math.abs(this.s.v) > 0.05 ? 'Potiahnuť lano znova' : 'Potiahnuť lano zvona', go: () => this.ring() }); }
    const [x, z] = this.cfg.oltar; if (g.homes.now?.c.id === 'kostol') { const d = dist2(h, { x, z }); if (d < 2.4) t(d * 0.55, { label: 'Prečítať nápis na oltári', go: () => { g.dialogue.play('oltar_napis', () => { if (!g.flags.oltar_napis) { g.raise('oltar_napis'); g.save(); } }); } }); }
  }
  /** Ynudu: najprv sa posťažuje, za vrátené holuby daruje holubiu zbroj. Vráti true, keď rozhovor prebral on. */
  offer(n) {
    const g = this.g, F = g.flags; if (n.id !== this.cfg.chovatel || F.holubia_zbroj) return false; const back = F.holuby_doma, id = back ? 'ynudu_dakuje' : 'ynudu_zatulane'; if (!back && F.ynudu_prosba) return false; n.talking = true;
    g.dialogue.play(id, () => { n.talking = false; if (!back) { g.raise('ynudu_prosba'); g.save(); return; } if (F.holubia_zbroj) return; g.raise('holubia_zbroj'); const item = this.cfg.odmena[g.hero.id]; g.bag.add(item); g.audio.play('quest'); g.fx.burst(n.pos.clone().setY(n.pos.y + 1.4), '#f4f6ff', 40, { up: 5 }); g.save(); g.foundLoot({ item, coins: 0, picks: 0 }, this.cfg.dar); }); return true;
  }
}
