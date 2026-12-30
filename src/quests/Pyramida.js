import * as THREE from 'three';
import { damp } from '../core/math.js';
import { SARKOFAG, STENA, TRUHLA, kamen, truhla } from '../world/pyramida.js';
import { Z } from './pokoj.js';

const P = Z.pyramida, STRAZ = 'straz_pyramida';
/** Vnútro Laftovej pyramídy: tri nápisy odsunú kameň, za ním sú strážcovia, sarkofág a odkaz, na ktorý Lafta čaká. */
export class Pyramida {
  constructor(game) { this.g = game; }
  enter(id) {
    this.tu = id === 'pyramida'; this.pust = id === 'pust'; const g = this.g; if (!this.tu) return; this.k = kamen(g.scene); this.t = truhla(g.scene); g.zoneMap.add({ x: TRUHLA[0], z: TRUHLA[1], r: 0.7, h: 1 }); this.otvorene = !!g.flags.pyramida_otvorena; if (this.otvorene) { this.k.position.y = -3.7; if (!g.flags.pyramida_straz) g.spawnGroup(STRAZ); } else this.col = g.zoneMap.add({ x: 0, z: STENA, hx: 1.6, hz: 0.4, rot: 0, h: 6 }); this.t.veko.rotation.x = g.flags.pyramida_dar ? -1.9 : 0;
  }
  clear() { for (const o of [this.k, this.t?.g]) if (o) { this.g.scene.remove(o); o.traverse((m) => m.geometry?.dispose()); } this.k = this.t = this.col = null; this.tu = this.pust = false; this.n = null; }
  near(t) {
    if (!this.tu || this.g.fighting) return; const g = this.g, h = g.hero.pos, D = (x, z) => Math.hypot(h.x - x, h.z - z); for (const [i, n] of P.napisy.entries()) { const d = D(n.pos[0], n.pos[1]); if (d < 2.4) t(d * 0.6, { label: P.label, go: () => this.citaj(i) }); }
    if (!g.flags.pyramida_straz) return; const s = D(...SARKOFAG); if (s < 3.4 && !g.flags.pyramida_odkaz) t(s * 0.4, { label: P.sarkofag, go: () => this.odkaz() }); const d = D(...TRUHLA); if (d < 2.4 && !g.flags.pyramida_dar) t(d * 0.4, { label: P.truhla, go: () => this.dar() });
  }
  citaj(i) { const g = this.g; g.audio.play('low', null, 0.6); g.dialogue.play('napis', () => { g.raise(`pyramida_napis_${i}`); if (!this.otvorene && P.napisy.every((_, j) => g.flags[`pyramida_napis_${j}`])) this.otvor(); g.save(); }, P.napisy[i].text); }
  otvor() { const g = this.g; this.otvorene = true; g.raise('pyramida_otvorena'); g.zoneMap.removeStatic(this.col); this.col = null; g.audio.play('quake', this.k.position); g.fx.shake(0.4); g.fx.dust(new THREE.Vector3(0, 0.2, STENA), 1.6, 26); g.hud.toast(P.otvorene[1], P.otvorene[0]); g.tell('bark', P.dvere); g.tell('bark', P.straz); g.spawnGroup(STRAZ); }
  odkaz() { const g = this.g; g.audio.play('low', null, 0.8); g.dialogue.play('sarkofag', () => { g.raise('pyramida_odkaz'); g.hud.toast(P.titul[1], P.titul[0]); g.audio.play('quest'); g.save(); }, P.zaver); }
  dar() { const g = this.g; g.raise('pyramida_dar'); g.audio.play('creak'); g.fx.burst(new THREE.Vector3(TRUHLA[0], 1, TRUHLA[1]), '#ffd25e', 40, { up: 5 }); g.ext.nasledky.dar(P.dar); g.save(); }
  tick() {
    const g = this.g; if (this.tu && this.otvorene && !g.flags.pyramida_straz && g.cleared(STRAZ)) { g.raise('pyramida_straz'); g.save(); }
    if (this.pust && g.flags.pyramida_odkaz && !g.flags.pyramida_hotovo) { const n = (this.n ??= g.npcs.find((x) => x.id === 'lafta')); if (n && !n.go) n.go = () => { n.talking = true; g.dialogue.play('odkaz', () => { n.talking = false; n.go = undefined; g.raise('pyramida_hotovo'); g.gainXp(260); g.prog.points++; g.hud.toast(P.hotovo[1], P.hotovo[0]); g.audio.play('quest'); g.save(); }, P.odkaz); }; }
  }
  view(dt) { if (!this.tu) return; if (this.otvorene && this.k.position.y > -3.7) this.k.position.y = Math.max(-3.7, this.k.position.y - dt * 0.9); const v = this.t.veko; v.rotation.x = damp(v.rotation.x, this.g.flags.pyramida_dar ? -1.9 : 0, 4, dt); }
}
