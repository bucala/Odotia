import * as THREE from 'three';
import { angDiff, clamp, damp, dist2, yawTo } from '../core/math.js';
import { dopad, hlasitost, vyskaTonu, KROKY } from '../core/kroky.js';
import { roomAt } from '../world/route.js';
import { kridla } from '../render/kridla.js';
import { POMOC, UHOL, zameraj } from './mier.js';
import { VYSKA, nadZemou, skoc } from './vyska.js';
import { zona } from './zasah.js';

/** Ako vysoko sa dá v oblasti vystúpiť. Pod strechou menej, nad hradom a krajinou sa lieta voľne. */
const STROP = { podsvetie: 5, priepast: 7, komnata: 4.5, hviezdy: 4, kaplnka: 3.6, vyhna: 4.5, pivnica: 1.3, hrbol: 1.1, ticho: 7, svadba: 9, arena: 7, pyramida: 5.4, chodba: 3.4, tunel: 5, jaskyna: 6 }, SALY = { siena: 7, hodovna: 4.6, kralovnina: 4.6, kupele: 4.6, kuchyna: 4.6, zbrojnica: 4.6, hudobna: 4.6, hrobka: 4.6, kniznica: 5 };
const SAM = new Set(['buff', 'shield', 'heal']), ZBLIZKA = new Set(['melee', 'combo', 'smash', 'nova', 'dashkick', 'charge']), JUMP = ['ControlLeft', 'ControlRight', 'KeyC'];
const D = new THREE.Vector3(), O = new THREE.Vector3(), S = new THREE.Vector3();

/** Ruky hráča: pohyb, mierenie zameriavačom, skok a let. Boj sám nepozná kameru ani klávesy. */
export class Hrac {
  constructor(game) { this.g = game; this.ciel = null; this.bod = new THREE.Vector3(); this.boj = 0; this.el = document.getElementById('zamer'); }
  static skok(k) { return JUMP.includes(k); }
  /** Hrdina prišiel do novej oblasti: stojí na zemi a oblasť povie, kde má strop. */
  enter() { const g = this.g, h = g.hero, id = g.zone.id, R = g.zone.def.rooms; h.air = h.fly = !!h.hover; h.vup = 0; this.ciel = h.mieri = null; g.zoneMap.strop = (p) => (g.homes.now ? 1.3 : id === 'hrad' ? SALY[roomAt(R, p)] ?? VYSKA.strop : STROP[id] ?? VYSKA.strop); }
  /** Výška nad zemou, z ktorej sa už nedá rozprávať ani zbierať. */
  get vysoko() { const h = this.g.hero; return h.air && nadZemou(h, this.g.zoneMap) > 1.6; }
  skoc() { const g = this.g, h = g.hero; if (g.state !== 'play' || g.dialogue.active || g.horse.rodeo || h.pillion || g.veza.in) return; const lieta = h.wings; if (g.horse.on || g.homes.now) h.wings = false; skoc(h, g.combat); h.wings = lieta; }

  /** Smer pohľadu kamery v uhloch, ktoré nastavuje hráč. */
  smer(v) { const P = this.g.camPitch, c = Math.cos(P); return v.set(Math.sin(this.g.camYaw) * c, -Math.sin(P), Math.cos(this.g.camYaw) * c); }
  mierime() {
    const g = this.g, h = g.hero, cam = g.camera; cam.getWorldDirection(D); O.copy(cam.position); S.copy(h.pos).sub(O).setY(0); const min = Math.max(0.3, S.x * D.x + S.z * D.z) / Math.max(0.3, Math.hypot(D.x, D.z)) * 0.9;
    this.ciel = zameraj(g.combat, h, O, D, { min: Math.abs(D.y) > 0.95 ? 0.5 : min, dosah: 48, pomoc: g.pad.on ? POMOC.pad : g.input.touch ? POMOC.dotyk : POMOC.mys, out: this.bod }); h.mieri = this.ciel;
  }

  control(dt) {
    const g = this.g, h = g.hero, i = g.input, w = g.combat, K = i.keys; h.dodgeCd = Math.max(0, (h.dodgeCd ?? 0) - dt); if (!h.active || g.horse.rodeo) { h.move.set(0, 0, 0); return; }
    h.hore = i.hore || JUMP.some((k) => K.has(k)); h.dole = h.fly && (i.dole || K.has('Space')); if (h.hore && h.air && !h.fly && h.wings && h.vup < 0 && h.mana >= VYSKA.start) this.skoc(); // podržaný skok prejde do letu
    const d = g.moveDir(), fight = w.chars.some((c) => c.team === 'enemy' && c.active && c.ai.awake && dist2(c.pos, h.pos) < 22); g.fighting = fight; let v = h.def.stats.speed * h.stat('speed') * h.mods.speed * (h.fly ? 1.3 : h.vode ? 0.5 : 1); const plne = Math.hypot(i.stick.x, i.stick.y) > 0.95, sp = K.has('ShiftLeft') || K.has('ShiftRight') || i.run; let sprint = false;
    if (sp || (!fight && plne)) { if (!fight) v *= 1.45; else if (h.mana > 1) { v *= 1.3; h.mana -= 14 * dt; h.restT = Math.max(h.restT, 0.4); sprint = true; } }
    h.move.copy(d).multiplyScalar(v); if (g.horse.on) g.horse.steer(dt, d, sp || plne); else g.veza.schody(d, v, dt); this.mierime(); const mys = !i.touch && !g.pad.on;
    // v boji je hrdina otočený za zameriavačom a chodí aj nabok a dozadu; na úteku sa otočí za pohybom
    this.boj = fight ? 1.2 : Math.max(0, this.boj - dt); h.ai.face = this.boj > 0 && !sprint && !g.horse.on; if (h.ai.face && h.lockT <= 0 && !h.dash) { const t = this.ciel ?? (mys ? null : w.softTarget(h, g.camYaw, 14, 1.2)); h.yaw += angDiff(h.yaw, t ? yawTo(h.pos, t.pos) : mys || d.lengthSq() < 0.05 ? g.camYaw : Math.atan2(d.x, d.z)) * (1 - Math.exp(-14 * dt)); }
    let s = null; const q = g.queued; if (q) { s = q.s; q.t -= dt; if (q.t <= 0) g.queued = null; } if (!s || !h.canUse(s)) for (const k of ['a1', 'a2', 'a3']) if (i.held.has(k) && h.canUse(k)) { s = k; break; }
    if (!s || !h.canUse(s)) return; g.horse.off(); const a = h.ability(s); if (h.use(s, this.aim(a, mys), w)) { if (!SAM.has(a.type)) this.boj = 1.6; if (g.queued?.s === s) g.queued = null; }
  }
  /** Rana letí tam, kam ukazuje zameriavač. Pri ovládači a prste sa v núdzi chytí najbližší nepriateľ pred hrdinom. */
  aim(a, mys) {
    const g = this.g, h = g.hero, w = g.combat; if (SAM.has(a.type)) return { yaw: h.yaw }; const blizko = ZBLIZKA.has(a.type), R = a.range ? a.range + 2 : 12; let t = this.ciel, point = this.bod.clone();
    if (t && blizko && dist2(t.pos, h.pos) - t.radius > R) t = null; if (!t) { t = w.softTarget(h, g.camYaw, R, blizko ? (mys ? 0.9 : 1.5) : mys ? 0 : g.pad.on ? 0.5 : 1.1); if (t && (blizko || !mys)) point = null; else t = null; }
    return { yaw: t ? yawTo(h.pos, t.pos) : point && dist2(point, h.pos) > 0.8 && !blizko ? yawTo(h.pos, point) : g.camYaw, target: t, point: blizko && !t ? undefined : point ?? undefined };
  }

  /** Zameriavač: v pokoji iba bodka, na nepriateľovi sčervenie a na hlave sa zovrie. */
  znacka() {
    const g = this.g, e = this.el; if (!e) return; const on = g.state === 'play' && !g.dialogue.active && !g.homes.now && !g.wedding.on && g.hero.active, t = this.ciel, k = !on ? 'hidden' : t ? (zona(t, this.bod.y) === 'hlava' ? 'na hlava' : 'na') : this.boj > 0 || g.hero.fly ? 'boj' : ''; if (k !== this.stav) { this.stav = k; e.className = k; e.hidden = k === 'hidden'; }
    if (!on) return; g.camera.getWorldDirection(D); const s = g.project(S.copy(g.camera.position).addScaledVector(D, 20)), x = Math.round(s.x), y = Math.round(s.y); if (x !== this.px || y !== this.py) { this.px = x; this.py = y; e.style.transform = `translate(${x}px,${y}px)`; }
  }

  /** Póza vo vzduchu, naklonenie v lete a krídla holubej zbroje. */
  view(o, r, dt) {
    const h = this.g.hero, let_ = h.fly && !h.hover, G = r.group; if (h.air && !h.hover && !h.ride) { o.speed = 0; o.pose = let_ ? 'let' : 'skok'; } if (h.vode && !h.hover) { o.speed = 0; o.pose = Math.sin(this.g.time * 5) > 0 ? 'plav' : 'plav2'; } if (r.kind !== 'dragon') { const v = let_ ? clamp((h.speedNow ?? 0) / 9, 0, 1) : 0; this.sklon = damp(this.sklon ?? 0, v * 0.62 - (let_ ? clamp(h.vup * 0.05, -0.3, 0.25) : 0), 5, dt); G.rotation.order = 'YXZ'; G.rotation.x = this.sklon; }
    else G.rotation.x = 0; o.tilt = h.ai.face || h.anim ? clamp(-this.g.camPitch, -1.2, 1.2) : 0; const k = r.kridla ?? (let_ ? (r.kridla = kridla(r)) : null); if (k) k.update(dt, let_, h.hore);
  }

  /** Kroky všetkých postáv podľa pohybu ich nôh. */
  kroky(dt) {
    const g = this.g, a = g.audio, H = g.hero;
    for (const c of g.combat.chars) {
      const v = c.speedNow ?? 0, r = c.view; if (c.ride && g.horse.hoof(c, v, dt)) continue; if (!r || !c.active || c.air || c.hover || c.def.lift || c.dash || c.id === 'pirri' || v < 0.8 || (c !== H && dist2(c.pos, H.pos) > KROKY.dosah)) { c.noha = undefined; continue; } if (!dopad(c, r.phase)) continue;
      const mine = c === H, obor = (c.scale ?? 1) > 1.5, zem = r.kind === 'wolf' ? 'paw' : obor ? 'stomp' : g.surface(c.pos), vol = hlasitost(c, v, mine) * (obor ? KROKY.obor / KROKY.ine : 1); a.play(zem, mine ? null : c.pos, vol, 0, vyskaTonu(c, v));
      if (g.brnenie(c) && Math.random() < KROKY.brnenie) a.play('clank', mine ? null : c.pos, vol * 0.4); if (mine && zem === 'step_trava' && (g.zone.id === 'les' || g.zone.id === 'baziny') && a.nature.brush(v > 6 ? 2 : 1.1)) a.play('krik', null, 0.3);
    }
  }
}
export { UHOL };
