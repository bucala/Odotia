import P0 from '../data/voda.json' with { type: 'json' };

const P = P0.plavba, MIESTA = [[0, -0.35], [-0.42, 0.75], [0.42, 0.75], [0, 1.5]];
/** Kvakova loďka: jediná cesta na Opičí ostrov. Pri príchode doveslujú až k pláži, inak loďka čaká pri brehu. */
export class Plavba {
  /** `dielna` vyrába loďku a prievozníka; bez nej sa dá skúšať aj mimo prehliadača. */
  constructor(game, dielna) { this.g = game; this.D = dielna; this.lod = null; this.t = -1; }
  *po(id) {
    const g = this.g, odkial = this.bola; this.bola = id; this.t = -1; if (!this.D || (id !== 'ostrov' && id !== 'baziny')) return;
    const na = id === 'ostrov'; this.lod = this.D(g.scene, na); yield; const [x, z, y] = na ? [...P.do, P.yaw] : P.bazinyClnok; this.kam = { x, z, yaw: y }; this.postav(x, z, y); if (na && odkial === 'baziny' && !g.fast) this.vypln();
  }
  clear() { if (this.lod) { this.lod.zrus(); this.lod = null; } if (this.t >= 0) this.dopluli(); }
  postav(x, z, yaw) { const G = this.lod.g, t = this.g.time ?? 0; G.position.set(x, this.g.zoneMap.hladina?.(x, z) > -9 ? this.g.zoneMap.hladina(x, z) - 0.06 + Math.sin(t * 1.3) * 0.05 : -0.6, z); G.rotation.set(Math.sin(t * 0.9) * 0.025, yaw, Math.sin(t * 1.1) * 0.035); }
  vypln() { this.t = 0; this.g.preteky = true; this.g.hud.toast(P.label, 'Opičí ostrov na obzore'); }
  get pluje() { return this.t >= 0; }
  tick(dt) {
    const g = this.g; for (const p of g.portals) if (p.lod) p.mesh.material.visible = false; if (!this.lod) return; if (this.t < 0) { this.postav(this.kam.x, this.kam.z, this.kam.yaw); this.lod.vesluj(0, dt); return; }
    if (!g.moving) { this.t += dt; g.input.setEnabled(false); } const u = Math.min(1, this.t / P.sekund), s = 1 - (1 - u) ** 1.7, x = P.od[0] + (P.do[0] - P.od[0]) * s, z = P.od[1] + (P.do[1] - P.od[1]) * s, smer = Math.atan2(P.do[0] - P.od[0], P.do[1] - P.od[1]); this.postav(x, z, smer); this.lod.vesluj(u < 0.92 ? 1 : 0, dt);
    const c = Math.cos(smer), n = Math.sin(smer), y = this.lod.g.position.y; g.party.forEach((h, i) => { const [a, b] = MIESTA[h === g.hero ? 0 : i || 3]; h.pos.set(x + a * c + b * n, y + 0.54, z - a * n + b * c); h.move.set(0, 0, 0); h.yaw = smer; h.speedNow = 0; h.air = h.vode = false; if (h.id !== 'pirri') { h.pose2 = 'sit'; h.poseT2 = 0.2; } });
    if (u >= 1) { this.dopluli(); this.kam.yaw = smer; this.vystup(); }
  }
  dopluli() { this.t = -1; this.g.preteky = false; this.g.input.setEnabled(true); }
  vystup() { const g = this.g, [x, z] = g.zone.def.spawn; g.party.forEach((h, i) => { h.pos.set(x + (h === g.hero ? 0 : Math.sin(i * 2.1) * 1.5), 0, z + (h === g.hero ? 0 : 1 + Math.cos(i * 2.1))); g.zoneMap.resolve(h.pos, h.radius); g.zoneMap.ground(h.pos); h.vup = 0; }); g.audio.play('step_voda', null, 1); }
}
