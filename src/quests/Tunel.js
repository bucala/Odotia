import * as THREE from 'three';
import { angDiff, damp, yawTo } from '../core/math.js';
import D from '../data/bezmena.json' with { type: 'json' };
import { BRANA, CISAR, KNIHA, RADY, TRUHLICA, branaSiene, hlineny, truhlica } from '../world/tunel.js';

const T = D.tunel, CIEL = { x: CISAR[0] - 7.4, z: CISAR[1] + 0.4 }, DOLE = -4.8, STRAZ = 'tunel_ninja';
/** Smer, ktorým má vojak hľadieť na cisára. */
export const smer = (i) => yawTo({ x: RADY[i][0], z: RADY[i][1] }, CIEL);
/** Hlinený tunel z pyramídy do paláca: dvanásť vojakov prisahalo, že nespustia oči z cisára. Traja klamali. */
export class Tunel {
  constructor(game) { this.g = game; this.V = []; }
  get otvoreny() { return !!this.g.flags.tunel_otvoreny; }
  get opravene() { return (this.g.life.tunel ??= []); }
  /** Klamári hľadia bokom: každý o iný uhol, všetci dosť na to, aby sa to dalo zbadať. */
  uhol(i) { const k = T.falosni.indexOf(i); return smer(i) + (k < 0 || this.otvoreny || this.opravene.includes(i) ? 0 : [1.25, -1.05, 1.5][k]); }
  enter(id) {
    this.tu = id === 'tunel'; this.pyr = id === 'pyramida'; this.mesto = id === 'bezmena'; const g = this.g; if (!this.tu) return; this.V = RADY.map(([x, z], i) => { const o = hlineny(g.scene, i); o.position.set(x, 0, z); o.rotation.y = this.uhol(i); g.zoneMap.add({ x, z, r: 0.55, h: 2.2 }); return o; });
    this.d = branaSiene(g.scene); this.tr = truhlica(g.scene); g.zoneMap.add({ x: TRUHLICA[0], z: TRUHLICA[1], r: 0.75, h: 1 }); if (this.otvoreny) this.d.position.y = DOLE; else this.col = g.zoneMap.add({ x: 0, z: BRANA, hx: 2.9, hz: 0.4, rot: 0, h: 5 }); this.tr.veko.rotation.x = g.flags.tunel_poklad ? -1.7 : 0; if (!g.flags.tunel_vstup) { g.raise('tunel_vstup'); g.tell('bark', T.prvy); }
  }
  clear() { for (const o of [...this.V, this.d, this.tr?.g]) if (o) { this.g.scene.remove(o); o.traverse((m) => m.geometry?.dispose()); } this.V = []; this.d = this.tr = this.col = null; this.tu = this.pyr = this.mesto = false; }
  near(t) {
    const g = this.g, F = g.flags; if (g.fighting) return; const h = g.hero.pos, L = (x, z) => Math.hypot(h.x - x, h.z - z); if (this.pyr) { if (F.pyramida_straz && !F.taj_tunel) { const d = L(...T.zrkadlo); if (d < 2.4) t(d * 0.5, { label: T.label, go: () => this.najdi() }); } return; } if (!this.tu) return;
    const n = L(...T.napis); if (n < 2.4) t(n * 0.6, { label: T.citaj, go: () => { g.audio.play('low', null, 0.6); g.dialogue.play('napis', () => { g.raise('cit_vojsko'); g.save(); }, T.text); } });
    if (!this.otvoreny) { for (const [i, [x, z]] of RADY.entries()) { const d = L(x, z); if (d < 1.9 && !this.opravene.includes(i)) t(d * 0.7, { label: T.otoc, go: () => this.otoc(i) }); } return; }
    const k = L(...KNIHA), d = L(...TRUHLICA); if (k < 2.4) t(k * 0.6, { label: T.kniha, go: () => { g.audio.play('page', null, 0.6); g.dialogue.play('napis', null, T.knihaText); } }); if (d < 2.4 && !F.tunel_poklad) t(d * 0.4, { label: T.truhla, go: () => this.poklad() });
  }
  najdi() { const g = this.g; g.raise('taj_tunel'); g.audio.play('crystal'); g.fx.dust(new THREE.Vector3(T.zrkadlo[0], 1, T.zrkadlo[1] - 0.6), 1, 16); g.hud.toast(T.najdeny[1], T.najdeny[0]); g.save(); }
  otoc(i) {
    const g = this.g, [x, z] = RADY[i], p = new THREE.Vector3(x, 1, z); if (!T.falosni.includes(i)) { g.audio.play('clang', p, 0.8, 0, 0.6); g.fx.dust(p, 0.8, 14, '#b8663c'); g.hud.toast(T.zobudeny[1], T.zobudeny[0]); const a = yawTo({ x, z }, g.hero.pos), e = g.spawnEnemy('terakot', x + Math.sin(a) * 1.5, z + Math.cos(a) * 1.5, STRAZ); e.ai.awake = true; return; }
    this.opravene.push(i); g.audio.play('quake', p, 0.5); g.fx.dust(p.setY(0.2), 0.7, 12, '#b8663c'); if (T.falosni.every((f) => this.opravene.includes(f))) this.otvor(); else g.hud.toast(T.otoceny[1], T.otoceny[0]); g.save();
  }
  otvor() { const g = this.g; g.raise('tunel_otvoreny'); if (this.col) g.zoneMap.removeStatic(this.col); this.col = null; g.audio.play('quake', this.d.position); g.fx.shake(0.4); g.fx.dust(new THREE.Vector3(0, 0.2, BRANA), 2.2, 30); g.hud.toast(T.otvorene[1], T.otvorene[0]); g.gainXp(160); g.save(); }
  poklad() { const g = this.g; g.raise('tunel_poklad'); g.audio.play('creak'); g.fx.burst(new THREE.Vector3(TRUHLICA[0], 1, TRUHLICA[1]), '#ffd25e', 40, { up: 5 }); g.ext.nasledky.dar(T.dar); g.dialogue.play('napis', () => { g.hud.toast(T.daj[1], T.daj[0]); g.save(); }, T.list); }
  /** Cisár dostane list svojho posledného pisára. */
  odkaz() { const g = this.g, n = g.npcs.find((x) => x.id === 'tong'); if (!n || n.go || n.silent) return; n.go = () => { n.talking = true; g.dialogue.play('list', () => { n.talking = false; n.go = undefined; g.raise('tunel_hotovo'); g.gainXp(260); g.prog.points++; g.hud.toast(T.hotovo[1], T.hotovo[0]); g.audio.play('quest'); g.save(); }, T.odkaz); }; }
  tick() { const F = this.g.flags; if (this.mesto && F.tunel_poklad && !F.tunel_hotovo) this.odkaz(); }
  view(dt) { if (!this.tu || !this.d) return; if (this.otvoreny && this.d.position.y > DOLE) this.d.position.y = Math.max(DOLE, this.d.position.y - dt * 1.2); for (const [i, o] of this.V.entries()) { const a = angDiff(o.rotation.y, this.uhol(i)); if (Math.abs(a) > 0.002) o.rotation.y += Math.sign(a) * Math.min(Math.abs(a), dt * 0.9); } const v = this.tr.veko; v.rotation.x = damp(v.rotation.x, this.g.flags.tunel_poklad ? -1.7 : 0, 4, dt); }
}
