import * as THREE from 'three';
import { damp } from '../core/math.js';
import { reached } from '../data/index.js';
import G from '../data/gladiotia.json' with { type: 'json' };
import { DLANE, DVERE, KRESBA, TRUHLA, dvere, truhlica } from '../world/chodba.js';

const C = G.chodba, DOLE = -3.7;
/** Tajná chodba z trónnej siene hradu do Kamennej siene Gladiotie. Otvára sa z hradnej strany a dvere v strede pustia iba dvoch. */
export class Chodba {
  constructor(game) { this.g = game; this.t = [0, 0]; }
  get otvorena() { return !!this.g.flags.chodba_otvorena; }
  enter(id) {
    this.tu = id === 'chodba'; this.hrad = id === 'hrad'; this.gl = id === 'gladiotia'; const g = this.g; this.t = [0, 0]; if (!this.tu) return; this.d = dvere(g.scene); this.tr = truhlica(g.scene); g.zoneMap.add({ x: TRUHLA[0], z: TRUHLA[1], r: 0.7, h: 1 }); if (this.otvorena) this.d.position.y = DOLE; else this.col = g.zoneMap.add({ x: 0, z: DVERE, hx: 2, hz: 0.4, rot: 0, h: 5 }); this.tr.veko.rotation.x = g.flags.chodba_poklad ? -1.9 : 0; if (!g.flags.chodba_vstup) { g.raise('chodba_vstup'); g.tell('bark', C.prvy); }
  }
  clear() { for (const o of [this.d, this.tr?.g]) if (o) { this.g.scene.remove(o); o.traverse((m) => m.geometry?.dispose()); } this.d = this.tr = this.col = null; this.tu = this.hrad = this.gl = false; }
  near(t) {
    const g = this.g; if (g.fighting) return; const h = g.hero.pos, D = (x, z) => Math.hypot(h.x - x, h.z - z);
    if (this.hrad) { if (!g.flags.taj_chodba && reached(g.quests.step, 'm17')) { const d = D(...C.odtlacok); if (d < 2.6) t(d * 0.7, { label: C.label, go: () => this.najdi() }); } return; } if (!this.tu) return;
    if (!this.otvorena) for (const [i, p] of DLANE.entries()) { const d = D(...p); if (d < 2.4 && !(this.t[i] > 0)) t(d * 0.5, { label: C.dlan, go: () => this.dlan(i) }); }
    const k = D(...KRESBA); if (k < 2.3) t(k * 0.6, { label: C.kresba, go: () => { g.audio.play('page', null, 0.6); g.dialogue.play('napis', null, C.kresbaText); } });
    const d = D(...TRUHLA); if (this.otvorena && d < 2.4 && !g.flags.chodba_poklad) t(d * 0.4, { label: C.truhla, go: () => this.poklad() });
  }
  najdi() { const g = this.g; g.raise('taj_chodba'); g.audio.play('quake'); g.fx.shake(0.35); g.fx.dust(new THREE.Vector3(C.odtlacok[0], 0.4, C.odtlacok[1]), 1.4, 20); g.hud.toast(C.najdena[1], C.najdena[0]); g.save(); }
  dlan(i) { const g = this.g; this.t[i] = C.okno; g.audio.play('crystal', { x: DLANE[i][0], z: DLANE[i][1] }, 1, 0, i ? 1.2 : 0.9); g.fx.burst(new THREE.Vector3(DLANE[i][0] * 0.96, 1.5, DLANE[i][1]), i ? '#8ab8ff' : '#ffb070', 26, { up: 2 }); if (this.t[0] > 0 && this.t[1] > 0) this.otvor(); else g.hud.toast(C.este[1], C.este[0]); }
  otvor() { const g = this.g; this.t = [0, 0]; g.raise('chodba_otvorena'); if (this.col) g.zoneMap.removeStatic(this.col); this.col = null; g.audio.play('quake', this.d.position); g.fx.shake(0.4); g.fx.dust(new THREE.Vector3(0, 0.2, DVERE), 1.8, 26); g.hud.toast(C.otvorene[1], C.otvorene[0]); g.gainXp(160); g.save(); }
  poklad() { const g = this.g; g.raise('chodba_poklad'); g.audio.play('creak'); g.fx.burst(new THREE.Vector3(TRUHLA[0], 1, TRUHLA[1]), '#ffd25e', 40, { up: 5 }); g.ext.nasledky.dar(C.dar); g.dialogue.play('napis', () => { g.hud.toast(C.daj[1], C.daj[0]); g.save(); }, C.list); }
  /** Valgard dostane list svojho priateľa. */
  odkaz() { const g = this.g, n = g.npcs.find((x) => x.id === 'valgard'); if (!n || n.go || n.silent) return; n.go = () => { n.talking = true; g.dialogue.play('list', () => { n.talking = false; n.go = undefined; g.raise('chodba_hotovo'); g.gainXp(260); g.prog.points++; g.hud.toast(C.hotovo[1], C.hotovo[0]); g.audio.play('quest'); g.save(); }, C.odkaz); }; }
  tick(dt) { const g = this.g; if (this.gl && g.flags.chodba_poklad && !g.flags.chodba_hotovo) this.odkaz(); if (!this.tu || this.otvorena) return; for (let i = 0; i < 2; i++) if (this.t[i] > 0 && (this.t[i] -= dt) <= 0) { g.audio.play('low', null, 0.6); g.hud.toast(C.zhasla, 'Ticho'); } }
  view(dt) { if (!this.tu || !this.d) return; if (this.otvorena && this.d.position.y > DOLE) this.d.position.y = Math.max(DOLE, this.d.position.y - dt * 1.1); const v = this.tr.veko; v.rotation.x = damp(v.rotation.x, this.g.flags.chodba_poklad ? -1.9 : 0, 4, dt); }
}
