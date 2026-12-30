import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import P from '../data/pust.json' with { type: 'json' };
import { CIELE, DNO, KOTUCE, STREDY, cierneZrkadlo, kluka, kotuce, luc, smer, voda, zmaz, zrkadlo } from '../world/risa.js';
import { ZRKADLA } from '../world/pust.js';
import { RISA } from '../world/paths.js';

const U = 'u_studna', H = 'u_hodiny', STUDNA = { x: RISA.studna[0], z: RISA.studna[1] }, PRIZRAKY = 'studna_prizraky', A = new THREE.Vector3(), B = new THREE.Vector3(), Z = P.zrkadla, C = P.hodiny;
const klesni = (c, w, dt) => { let d = (w - c) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return c + d * (1 - Math.exp(-6 * dt)); };
/** Koľko zrkadiel od slnka po sebe už mieri správne. Tri znamenajú, že lúč dopadol na dno. */
export const osvetlene = (L) => { let n = 0; while (n < 3 && L[n] % Z.smerov === 0) n++; return n; };
/** Sedí poradie znakov na troch kotúčoch? */
export const bezia = (L) => L.every((z, i) => z === C.riesenie[i]);

/** Dve hádanky púšte: zrkadlá nad Studňou predkov a slnečné hodiny pri Stĺpoch bez tieňa. */
export class Zrkadla {
  constructor(game) { this.g = game; }
  hotova(id) { const q = this.g.quests; return q.step > q.data.main.findIndex((m) => m.id === id); }
  get ide() { const q = this.g.quests; return this.tu && q.started && q.here?.id === U; }
  get hra() { return (this.g.life.zrkadla ??= [...Z.zaciatok]); }
  get kot() { return (this.g.life.hodiny ??= [...C.zaciatok]); }
  get posuva() { return this.tu && this.g.quests.side[H]?.state === 'active' && !this.g.flags.hodiny_bezia; }

  enter(id) {
    this.tu = id === 'pust'; if (!this.tu) return; const g = this.g, s = g.scene, map = g.zoneMap; this.rozbite = this.hotova(U) || !!g.flags.zrkadlo_rozbite; this.T = 0; this.naj = 0; this.duchovia = false;
    this.L = ZRKADLA.map((_, i) => ({ ...zrkadlo(s, i), ...((k) => ({ kl: k.g, col: k.col }))(kluka(s, map, i)), yaw: 0 })); this.L.forEach((z, i) => { z.yaw = this.uhol(i); }); this.luce = [0, 1, 2, 3].map(() => luc(s)); this.cierne = this.rozbite ? null : cierneZrkadlo(s); if (this.hotova(U)) this.tecie(1); this.K = kotuce(s, map); this.K.forEach((k, i) => { k.a = this.kot[i] * Math.PI / 3; }); this.obnov();
  }
  clear() { const s = this.g.scene; if (this.L) for (const z of this.L) { zmaz(s, z.g); zmaz(s, z.zem); zmaz(s, z.kl); } if (this.luce) for (const l of this.luce) { zmaz(s, l); l.material.dispose(); } zmaz(s, this.cierne); if (this.v) zmaz(s, this.v.g); this.K?.zrus(); this.L = this.luce = this.cierne = this.v = this.K = null; this.tu = false; }
  /** Zrkadlo bez svetla mieri tam, kam ho hrdina otočil; posledné sa skláňa k studni. */
  uhol(i) { return smer(i, this.rozbite ? 0 : this.hra[i]); }

  // ---- studňa ---------------------------------------------------------------
  popis(id) { if (id !== U || !this.ide) return null; const g = this.g; return !g.flags.idris_zadal ? 'Porozprávaj sa s Idrisom pri Studni predkov' : this.rozbite ? 'Zažeň prízraky zo studne' : null; }
  kamUlohy(q) {
    if (q.id === H) return this.posuva ? KOTUCE : null; if (q.id !== U || !this.ide) return null; const g = this.g; if (!g.flags.idris_zadal) return [[STUDNA.x + 4, STUDNA.z + 9]];
    if (this.rozbite) { const L = g.combat.chars.filter((c) => c.active && c.group === PRIZRAKY); return L.length ? L.map((c) => [c.pos.x, c.pos.z]) : [[STUDNA.x, STUDNA.z]]; } return ZRKADLA.map((z) => z.kluka);
  }
  near(t) {
    const g = this.g, h = g.hero.pos; if (!this.tu || g.fighting) return;
    if (this.ide && g.flags.idris_zadal && !this.rozbite) for (const [i, z] of ZRKADLA.entries()) { const d = Math.hypot(h.x - z.kluka[0], h.z - z.kluka[1]); if (d < 2.4) t(d * 0.3, { label: 'Otočiť zrkadlo', go: () => this.otoc(i) }); }
    if (this.posuva) for (const [i, [x, z]] of KOTUCE.entries()) { const d = Math.hypot(h.x - x, h.z - z); if (d < 3) t(d * 0.3, { label: `${C.nazvy[i]} kotúč: ${C.znaky[this.kot[i]]}. Posunúť`, go: () => this.posun(i) }); }
  }
  otoc(i) { const g = this.g, L = this.hra; L[i] = (L[i] + 1) % Z.smerov; g.audio.play('creak', null, 0.9, 0, 1.15); this.obnov(); const n = osvetlene(L); if (n > this.naj) { this.naj = n; this.T = 0; g.audio.play('crystal', null, 0.7, 0, 0.8 + n * 0.2); } if (n === 3) this.praskni = 1.1; g.save(); }
  /** Lúče podľa toho, kam zrkadlá práve mieria. Slnko svieti vždy iba na prvé. */
  obnov() {
    const L = this.luce; if (!L) return; for (const l of L) l.visible = false; const svieti = this.g.flags.idris_zadal || this.rozbite; if (!svieti || this.hotova(U)) return;
    A.copy(STREDY[0]); B.set(-16, 34, 20).add(A); L[3].userData.od(B, A, 0.9); const n = this.rozbite ? 3 : osvetlene(this.hra); for (let i = 0; i <= Math.min(2, n); i++) { if (n > i) B.copy(CIELE[i]); else { const a = smer(i, this.hra[i]); B.set(STREDY[i].x + Math.sin(a) * 15, STREDY[i].y - 1.6, STREDY[i].z + Math.cos(a) * 15); } L[i].userData.od(STREDY[i], B, 0.42 + i * 0.06); }
  }
  rozbi() {
    const g = this.g; this.rozbite = true; g.flags.zrkadlo_rozbite = true; g.scene.remove(this.cierne); zmaz(g.scene, this.cierne); this.cierne = null; g.audio.play('break'); g.audio.play('crystal', null, 1, 0, 0.6); g.fx.explosion(DNO.clone(), 2.6, '#ffd27a'); g.fx.debris(DNO.clone(), 30, '#1a1622', { speed: 9, size: 0.2, ice: true }); g.fx.pillar(DNO.clone(), 2.2, '#ffd27a', 1.6, 22); g.fx.shake(0.5); g.hud.toast('Zo studne niečo vylieza', 'Čierne zrkadlo prasklo'); this.obnov(); this.vypust(1.2); g.hud.quest(); g.save();
  }
  vypust(po = 0) { this.duchovia = true; this.vylez = po; }
  duchov() { const g = this.g; for (const [x, z] of Z.prizraky) { const e = g.spawnEnemy('piesocny', x, z, PRIZRAKY); e.ai.awake = true; g.fx.dust(e.pos.clone(), 1.4, 20, '#e8c080', { up: 3 }); } }
  tecie(u) { this.v ??= voda(this.g.scene); this.u = u; this.v.uroven(u); }

  // ---- hodiny ---------------------------------------------------------------
  posun(i) { const g = this.g, L = this.kot; L[i] = (L[i] + 1) % C.znaky.length; g.audio.play('kamen', null, 0.8); const [x, z] = KOTUCE[i]; g.fx.dust(A.set(x, g.zoneMap.heightAt(x, z) + 0.8, z).clone(), 0.8, 10, '#e0c090'); if (bezia(L)) { for (const [a, b] of KOTUCE) g.fx.pillar(A.set(a, g.zoneMap.heightAt(a, b), b).clone(), 1.1, '#ffd27a', 1.4, 12); g.audio.play('bell', null, 0.6, 0, 1.6); g.hud.toast('Tieň sa pohol', 'Hodiny bežia'); g.raise('hodiny_bezia'); } g.hud.quest(); g.save(); }

  tick(dt) {
    if (!this.tu) return; const g = this.g, h = g.hero.pos, F = g.flags;
    if (this.ide && !g.dialogue.active && !g.quests.busy) {
      if (!F.idris_zadal) { if (dist2(h, STUDNA) < 13 && !g.fighting) { F.idris_zadal = true; g.horse.off(); g.dialogue.play(U, () => { this.obnov(); g.hud.quest(); g.save(); }); } }
      else if (this.praskni > 0) { if ((this.praskni -= dt) <= 0) this.rozbi(); }
      else if (!this.rozbite) { if (osvetlene(this.hra) === 3) this.praskni = 0.6; else if (dist2(h, STUDNA) < 34 && !g.fighting && (this.T += dt) > P.rada.po) { this.T = 0; g.tell('bark', P.rada.slova); } }
      else if (!this.duchovia) this.vypust(0.8); else if (this.vylez > 0) { if ((this.vylez -= dt) <= 0) this.duchov(); } else if (g.cleared(PRIZRAKY)) { this.tecie(0); g.audio.play('step_voda', null, 1.4, 0, 0.6); g.raise('studna_volna'); this.obnov(); }
    }
    if (this.v && this.u < 1) { this.u = Math.min(1, this.u + dt * 0.14); this.v.uroven(this.u); }
  }
  view(dt) {
    if (!this.tu || !this.L) return; const g = this.g; for (const l of this.luce) if (l.visible) l.material.uniforms.uT.value = g.time;
    for (let i = 0; i < 3; i++) { const z = this.L[i], k = this.K[i]; z.yaw = klesni(z.yaw, this.uhol(i), dt); z.g.rotation.set(i === 2 ? 0.75 : 0, z.yaw, 0, 'YXZ'); const w = this.kot[i] * Math.PI / 3; k.a = klesni(k.a, w, dt); k.d.rotation.z = k.a; k.tien.visible = g.quests.side[H]?.state !== undefined || !!g.flags.hodiny_bezia; }
  }
}
