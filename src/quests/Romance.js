import * as THREE from 'three';
import { dist2 } from '../core/math.js';

const HEARTS = 14;
/** Srdiečko nakreslené do textúry, spoločnej pre všetky pusinky. */
function heartTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(24, 22, 3, 32, 32, 34); g.addColorStop(0, '#ffd0dc'); g.addColorStop(0.4, '#ff5a86'); g.addColorStop(1, '#c81848');
  x.fillStyle = g; x.beginPath(); x.moveTo(32, 56); x.bezierCurveTo(4, 36, 4, 10, 20, 9); x.bezierCurveTo(28, 9, 32, 16, 32, 20); x.bezierCurveTo(32, 16, 36, 9, 44, 9); x.bezierCurveTo(60, 10, 60, 36, 32, 56); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Láska Belle a Gadina: od polovice príbehu, v piatich stupňoch. Rozvíja sa, iba ak hráč hrá za jedného z nich. Srdiečka používajú aj zvieratá. */
export class Romance {
  constructor(game) { this.g = game; this.calm = 0; this.t = 50; this.pool = []; }
  get cfg() { return this.g.data.romance; }
  get s() { return (this.g.life.love ??= { seen: 0, kisses: 0, n: 0 }); }
  /** Mussuh je priateľ a starý čarodej, v jeho príbehu sa láska nespustí. */
  get on() { return ['belle', 'gadin'].includes(this.g.hero?.id); }
  get other() { return this.on ? this.g.party.find((c) => c.id === (this.g.hero.id === 'belle' ? 'gadin' : 'belle')) : undefined; }
  /** Koľko stupňov už príbeh dovolil. */
  get open() { const g = this.g; return !this.on ? 0 : this.cfg.stages.filter((s) => g.data.reached(g.quests.step, s.after)).length; }
  /** Príbeh sa ponáhľa: čaká viac scén naraz alebo sa blíži finále. Vyznanie sa nesmie dať minúť. */
  get late() { return this.on && (this.open - this.s.seen > 1 || this.open === this.cfg.stages.length); }
  get partner() { return this.on && this.s.seen >= 3 ? this.g.data.characters.gadin.name : null; }

  tick(dt) {
    this.fly(dt); if (!this.on) return; const g = this.g, p = this.other; if (this.hold > 0) { this.hold -= dt; p.yaw = Math.atan2(g.hero.pos.x - p.pos.x, g.hero.pos.z - p.pos.z); if (this.hold <= 0 || g.fighting || dist2(p.pos, g.hero.pos) > 1.5) { this.hold = 0; p.goal = null; } } if (!p || g.hero.form || !this.open || g.thief?.night) return; const free = !g.wedding.on && !g.fighting && !(g.preteky || g.hero?.vode) && !g.boss && !g.dialogue.active && !g.hud.speaking && !g.yeti.angry && !g.homes.now && p.active && g.zone.id !== 'priepast'; this.calm = free ? this.calm + dt : 0; this.rest = Math.max(0, (this.rest ?? 0) - dt); if (!free) return;
    if (this.s.seen < this.open && this.calm > (this.late ? 2 : 6) && !this.rest) return this.scene(this.s.seen);
    if (this.s.seen && (this.t -= dt) <= 0 && this.calm > 4 && dist2(p.pos, g.hero.pos) < 9) this.whisper();
  }
  /** Rozhovor nového stupňa. Zaľúbení stoja pri sebe, ostatní im nechajú miesto. */
  scene(i) {
    const g = this.g, h = g.hero, p = this.other, q = this.cfg.pairs.gadin.scenes[i]; this.s.seen = i + 1; this.t = 60; this.calm = 0; this.rest = this.late ? 20 : 45;
    for (const a of [0, 0.6, -0.6, 1.4, -1.4, 3.1]) { const x = { x: h.pos.x + Math.sin(h.yaw + a) * 1.05, y: 0, z: h.pos.z + Math.cos(h.yaw + a) * 1.05 }; g.zoneMap.resolve(x, p.radius); if (Math.abs(dist2(x, h.pos) - 1.05) > 0.25) continue; p.pos.set(x.x, 0, x.z); g.zoneMap.ground(p.pos); break; }
    for (const c of g.party) if (c !== h && c !== p && dist2(c.pos, h.pos) < 2) { const a = Math.atan2(h.pos.x - p.pos.x, h.pos.z - p.pos.z); c.pos.set(h.pos.x + Math.sin(a + (c.immortal ? 0.7 : -0.6)) * 2.2, 0, h.pos.z + Math.cos(a + (c.immortal ? 0.7 : -0.6)) * 2.2); g.zoneMap.resolve(c.pos, c.radius); g.zoneMap.ground(c.pos); }
    h.yaw = Math.atan2(p.pos.x - h.pos.x, p.pos.z - h.pos.z); p.yaw = h.yaw + Math.PI; p.vy = p.yaw; h.vy = h.yaw; g.hud.toast(this.cfg.stages[i].name, `${g.data.characters.gadin.name} a Belle`);
    g.dialogue.play(`laska_${i}`, () => { if (i >= 3) this.kiss(); g.save(); }, q);
  }
  /** Nežná narážka počas cesty; od druhého stupňa k nej občas priletí pusinka. */
  whisper() { const g = this.g, st = this.s.seen, L = this.cfg.pairs.gadin.barks, i = Math.min(L.length, st) - 1, set = this.s.n % 3 === 2 && i > 0 ? L[i - 1] : L[i]; this.t = Math.max(55, 130 - st * 14) + Math.random() * 40; for (const l of set[this.s.n % set.length]) g.bus.emit('bark', l); if (st >= 2 && this.s.n % 2 === 0) this.blow(); this.s.n++; }
  /** Pusinka na diaľku: srdiečko preletí od jedného k druhému. */
  blow() { const a = this.other, b = this.g.hero; this.s.kisses++; this.add(a, b, 0); this.g.audio.play('pusa', a.pos, 0.8); }
  kiss() {
    if (!this.on) return;
    const g = this.g, h = g.hero, p = this.other; this.s.kisses++; for (const c of [h, p]) c.poseT2 = 2.6; const x = { x: h.pos.x + Math.sin(h.yaw) * 0.62, z: h.pos.z + Math.cos(h.yaw) * 0.62 };
    if (!g.zoneMap.solidAt({ x: x.x, y: h.pos.y + 1, z: x.z })) { p.pos.set(x.x, 0, x.z); g.zoneMap.ground(p.pos); p.yaw = p.vy = h.yaw + Math.PI; p.goal = x; this.hold = 2.6; }
    g.audio.play('pusa', null, 0.9); for (let i = 0; i < 9; i++) this.add(g.hero, null, i * 0.12); g.save();
  }
  /** Hráč pošle pusinku sám; milovaný ju o chvíľu vráti. */
  send() { const g = this.g; this.s.kisses++; this.add(g.hero, this.other, 0); this.add(this.other, g.hero, 0.9); g.audio.play('pusa', null, 0.8); g.hero.poseT2 = 0; this.t = Math.max(this.t, 25); this.cd = 6; }
  near(t) { if (!this.on) return; const g = this.g, p = this.other; if (!p?.active || this.s.seen < 2 || g.fighting || g.hero.form || (this.cd ?? 0) > 0 || (g.hero.idleT ?? 0) < 1.5) return; const d = dist2(p.pos, g.hero.pos); if (d < 4.5) t(3, { at: p, label: `Poslať pusinku: ${p.name}`, go: () => this.send() }); }

  add(a, b, delay) {
    if (!this.map) this.map = heartTexture(); let m = this.pool.find((q) => !q.on); if (!m) { if (this.pool.length >= HEARTS) return; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, transparent: true, depthWrite: false })); m = { sp }; this.pool.push(m); } this.g.scene.add(m.sp);
    Object.assign(m, { on: true, t: -delay, a, b, q: Math.random() * 6.28, r: 0.15 + Math.random() * 0.35 }); m.sp.visible = false;
  }
  fly(dt) {
    this.cd = Math.max(0, (this.cd ?? 0) - dt); for (const m of this.pool) { if (!m.on) continue; m.t += dt; if (m.t < 0) continue; const D = m.b ? 1.2 : 1.9, u = m.t / D; if (u >= 1) { m.on = false; this.g.scene.remove(m.sp); if (m.b) this.g.fx.burst(m.sp.position, '#ff7a9a', 9, { up: 2, speed: 1.5 }); continue; }
      const y0 = m.a.pos.y + 1.55, P = m.sp.position; if (m.b) P.lerpVectors(m.a.pos, m.b.pos, u).setY(y0 + (m.b.pos.y - m.a.pos.y) * u + Math.sin(u * Math.PI) * 0.55); else P.set(m.a.pos.x + Math.sin(m.q + u * 2) * m.r, y0 + u * 1.2, m.a.pos.z + Math.cos(m.q + u * 2) * m.r); m.sp.visible = true; m.sp.scale.setScalar(0.2 * Math.min(1, u * 6) * (1 + Math.sin(m.t * 14) * 0.12)); m.sp.material.opacity = Math.min(1, (1 - u) * 3); }
  }
  clear() { for (const m of this.pool) { m.on = false; this.g.scene.remove(m.sp); } this.calm = 0; }
}
