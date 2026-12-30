import * as THREE from 'three';
import { angDiff, clamp, damp, dist2, yawTo } from '../core/math.js';
import { makeRig } from '../render/models.js';
import { animateBeast } from '../render/anim.js';
import { balance, openAir } from './ride.js';
import { GLADES } from '../world/forest.js';
import { Critter } from './Critter.js';
import pust from '../data/pust.json' with { type: 'json' };

const STILL = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null };
/** Kone družiny; hrdina sedí na mustangovi. */
const COATS = { gadin: 'vranik', mussuh: 'sivko', belle: 'ryzak' }, SEAT = 0.6, SEDLO = 0.98, WALK = 10.4, RUN = 13.8;

/** Mustang: naháňanie na pláni, skrotenie, privolanie a jazda celej družiny. */
export class Horse {
  constructor(game) { this.g = game; this.on = false; this.mounts = new Map(); this.k = 0; this.v = 0; }
  get cfg() { return this.g.data.life.mustang; }
  get owned() { return !!this.g.life.kon || this.halvina; }
  get halvina() { return !!this.g.flags.halva_moja; }
  /** Na kom sa jazdí: v púšti príde Halva sama, inde iba keď si ju hráč vyberie vo výbave alebo keď ešte nemá mustanga. */
  get zviera() { const g = this.g; return this.halvina && (!g.life.kon || (g.life.jazda ? g.life.jazda === 'halva' : g.zone?.id === 'pust')) ? 'halva' : 'mustang'; }
  hlas(v, at = null, tava = this.zviera === 'halva') { if (tava) this.g.audio.play('tava', at, v); else this.g.audio.play('rzanie', at, v); }
  vyber(kto) { const g = this.g; g.life.jazda = kto; this.off(true); this.drop(this.free); this.free = null; g.save(); this.call(); }
  /** Vonku: pod holým nebom, nie v dome, na nádvoriach hradu áno, v sieňach nie. */
  get outside() { return openAir(this.g); }

  enter(id) {
    const g = this.g, keep = this.keep; this.keep = false; this.last = null; if (keep && this.owned && this.outside) this.mount(null, true); if (id !== 'les' || this.g.life.kon) return; const [x, z, r] = GLADES.mustang;
    this.wild = new Critter(g, { model: 'mustang', id: 'mustang', home: [x, z, r - 6], speed: 1.2, run: 11, radius: 0.8, push: 0, keep: true, far: 110, call: ['frkanie', 25, 70, 0.8] }); this.runs = 0; this.tired = 0;
  }
  clear() { this.off(true); this.drop(this.free); this.free = null; this.wild?.dispose(); this.wild = null; }
  drop(m) { if (m) { this.g.scene.remove(m.rig.group); m.rig.dispose(); } }
  make(model) { const rig = makeRig(model); rig.group.rotation.order = 'YXZ'; this.g.scene.add(rig.group); return { rig, pos: new THREE.Vector3(), yaw: 0, v: 0 }; }
  say(l, now) { this.g.bus.emit('bark', { ...l, now }); }

  // ---- naháňanie a skrotenie -------------------------------------------------
  hunt(dt) {
    const w = this.wild, g = this.g, h = g.hero, C = this.cfg; if (!w) return; const d = dist2(w.pos, h.pos); if (this.rodeo) return this.buck(dt); if (!this.seen && d < 30) { this.seen = true; this.say(C.vidim[0]); g.audio.play('rzanie', w.pos, 0.8); }
    if (d > 60 && this.runs) { this.runs = 0; this.tired = 0; }
    if (this.tired) { w.goal = null; w.wait = 2; w.flee = 0; w.graze = Math.min(w.graze, 0.45); if ((this.puff = (this.puff ?? 0) - dt) < 0) { this.puff = 1.6; if (Math.random() < 0.3) g.audio.play('frkanie', w.pos, 0.7); g.fx.dust(w.pos.clone().add(new THREE.Vector3(Math.sin(w.yaw) * 1.5, 1.2, Math.cos(w.yaw) * 1.5)), 0.2, 4, '#e8e8e8'); } w.tick(dt); return; }
    if (!this.dash && d < (h.invisible ? 3 : 9.5) && !h.form) { // odbehne na druhý koniec pláne, vždy ďalej od hrdinu
      const [x, z, r] = GLADES.mustang, from = yawTo(h.pos, w.pos); let best = null, bs = -1e9; for (let i = 0; i < 12; i++) { const a = i * 0.524, q = { x: x + Math.sin(a) * (r - 3), z: z + Math.cos(a) * (r - 3) }, s = dist2(q, h.pos) - Math.abs(angDiff(from, yawTo(w.pos, q))) * 5; if (s > bs && dist2(q, w.pos) > 8) { bs = s; best = q; } }
      this.dash = { to: best, t: 4 }; this.runs++; g.audio.play('rzanie', w.pos, 0.9); this.say(C.utek[Math.min(this.runs, C.utek.length) - 1]);
    }
    if (this.dash) { const q = this.dash; w.goal = q.to; w.wait = 0; w.flee = 0; const sp = w.speed; w.speed = 11.5; w.tick(dt); w.speed = sp; if ((q.t -= dt) <= 0 || dist2(w.pos, q.to) < 1.4) { this.dash = null; w.goal = null; w.wait = 3; if (this.runs >= C.runs) { this.tired = 1; this.say(C.unaveny); } } if ((this.step = (this.step ?? 0) + w.v * dt) > 1.7) { this.step = 0; g.audio.play('kopyto', w.pos, 0.8); } return; }
    w.tick(dt);
  }
  leap() { const g = this.g, w = this.wild, h = g.hero; if (!w || this.rodeo || !this.tired) return; this.rodeo = { t: 0, b: 0, v: 0, seed: Math.random() * 6, a: w.yaw, turn: 1 }; h.ride = 1; this.k = 0; h.queue = []; h.lockT = 0; h.anim = null; g.audio.play('rzanie', w.pos, 1); this.say(this.cfg.rodeo, true); this.gauge(true); }
  /** Divý kôň sa točí a vyhadzuje, kým hrdina drží rovnováhu. */
  buck(dt) {
    const g = this.g, w = this.wild, h = g.hero, R = this.rodeo, r = balance(R, g.dialogue.active ? 0 : g.input.axis().x, dt, this.cfg.hold), [x, z, q] = GLADES.mustang; if ((R.turnT = (R.turnT ?? 0) - dt) <= 0) { R.turnT = 1 + Math.random(); R.turn = (Math.random() - 0.5) * 3.4; }
    const p = w.pos, far = dist2(p, { x, z }) > q - 5; if (far) R.turn = clamp(angDiff(w.yaw, yawTo(p, { x, z })) * 3, -3, 3); w.yaw += R.turn * dt; const v = 5 + Math.sin(R.t * 2) * 2; p.x += Math.sin(w.yaw) * v * dt; p.z += Math.cos(w.yaw) * v * dt; g.zoneMap.resolve(p, 0.8); g.zoneMap.ground(p); w.v = v; w.graze = 0; w.rear = Math.max(0, Math.sin(R.t * 2.6)) ** 3 * 0.75;
    h.pos.copy(p); h.move.set(0, 0, 0); h.yaw = h.vy = w.yaw; h.speedNow = 0; if ((this.step = (this.step ?? 0) + v * dt) > 1.6) { this.step = 0; g.audio.play('kopyto', null, 0.9); g.fx.dust(p.clone(), 0.8, 4); g.fx.shake(0.07, p); }
    const el = this.el; if (el) { el.firstChild.lastChild.style.left = `${50 + R.b * 46}%`; el.firstChild.classList.toggle('zle', Math.abs(R.b) > 0.62); el.lastChild.firstChild.style.width = `${Math.min(100, R.t / this.cfg.hold * 100)}%`; }
    if (r < 0) this.thrown(); else if (r > 0) this.tame();
  }
  endRodeo() { const h = this.g.hero, w = this.wild; this.rodeo = null; if (h) { h.ride = 0; if (h.view) h.view.group.rotation.x = h.view.group.rotation.z = 0; } if (w) w.rear = 0; this.gauge(false); }
  thrown() { const g = this.g, h = g.hero, w = this.wild, C = this.cfg, a = w.yaw + 1.6; this.endRodeo(); h.pos.x += Math.sin(a) * 1.3; h.pos.z += Math.cos(a) * 1.3; g.zoneMap.resolve(h.pos, h.radius); h.push(new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), 9); h.stunT = 0.8; g.fx.dust(h.pos.clone(), 1.2, 16); g.fx.shake(0.35, h.pos); g.audio.play('grunt', h.pos, 0.6); this.tired = 0; this.runs = C.runs - 1; this.falls = (this.falls ?? -1) + 1; this.say(C.pad[this.falls % C.pad.length], true); }
  tame() { const g = this.g, w = this.wild, C = this.cfg, yaw = w.yaw; this.endRodeo(); g.life.kon = 1; w.dispose(); this.wild = null; g.hero.yaw = g.hero.vy = yaw; g.audio.play('levelup'); g.audio.play('rzanie', null, 0.9); g.fx.ring(g.hero.pos, 5, '#ffe08a', 0.9); g.fx.burst(g.hero.pos.clone().setY(g.hero.pos.y + 1.5), '#ffe08a', 50, { up: 7 }); g.hud.toast(g.input.touch ? 'Privoláš ho ikonou podkovy alebo vo výbave' : 'Privoláš ho klávesom H alebo vo výbave', 'Mustang je tvoj'); this.say(C.mam, true); this.mount(null, true); const m = g.party.find((c) => c !== g.hero && c.active && (c.id === 'gadin' || c.id === 'belle')); if (m) this.say(m.id === 'gadin' ? C.druzina : C.druzina2); g.save(); }
  gauge(on) { this.el?.remove(); this.el = null; if (!on) return; const e = (this.el = document.createElement('div')), a = document.createElement('div'), b = document.createElement('div'); e.id = 'rodeo'; a.className = 'vaha'; a.append(document.createElement('i')); b.className = 'cas'; b.append(document.createElement('i')); e.append(a, b); document.getElementById('hud').append(e); }

  // ---- privolanie a jazda ----------------------------------------------------
  toggle() { if (this.rodeo || this.g.state !== 'play' || this.g.dialogue.active) return; if (this.on) this.off(); else this.call(); }
  call() {
    const g = this.g, h = g.hero, model = this.zviera; if (!this.owned) { if (g.zone.id === 'les') g.hud.toast('Pasie sa na pláni na východe', 'Mustanga treba najprv chytiť'); return; } if (this.on || this.free?.come || !h.active || h.form || g.dialogue.active) return; if (!this.outside) { g.hud.toast('Skús to vonku', 'Sem kôň nemôže'); return; }
    g.audio.play('piskanie'); if (!this.free) { const f = (this.free = this.make(model)), a = g.camYaw + Math.PI + (Math.random() - 0.5); f.pos.set(h.pos.x + Math.sin(a) * 20, 0, h.pos.z + Math.cos(a) * 20); g.zoneMap.resolve(f.pos, 0.8); g.zoneMap.ground(f.pos); f.yaw = yawTo(f.pos, h.pos); f.v = 8; } this.free.come = 1; this.free.t = 0; setTimeout(() => this.free?.come && this.hlas(0.8, this.free.pos), 500);
  }
  /** Voľný kôň: na zapískanie dobehne, po zosadnutí chvíľu čaká. */
  loose(dt) {
    const f = this.free, g = this.g, h = g.hero; if (!f) return; const d = dist2(f.pos, h.pos); f.t += dt; let want = 0; if (f.come) { if (!this.outside || h.form || !h.active) f.come = 0; else if (d < 2.1) { this.mount(f); return; } else { want = Math.min(13, 4 + d); f.yaw += angDiff(f.yaw, yawTo(f.pos, h.pos)) * (1 - Math.exp(-7 * dt)); if (f.t > 3.2 || (f.slow = f.v > 2 && f.moved < f.v * 0.35 ? (f.slow ?? 0) + dt : 0) > 0.6) { const a = g.camYaw + Math.PI; f.t = 1.5; f.slow = 0; f.pos.set(h.pos.x + Math.sin(a) * 4, 0, h.pos.z + Math.cos(a) * 4); g.zoneMap.resolve(f.pos, 0.6); g.fx.dust(f.pos.clone(), 1.2, 12); if (dist2(f.pos, h.pos) > 6) f.pos.copy(h.pos); } } } else if (d > 48 || f.t > 90) { this.drop(f); this.free = null; return; }
    f.v = damp(f.v, want, 5, dt); const x = f.pos.x, z = f.pos.z; f.pos.x += Math.sin(f.yaw) * f.v * dt; f.pos.z += Math.cos(f.yaw) * f.v * dt; if (f.v > 0.1) g.zoneMap.resolve(f.pos, 0.7); g.zoneMap.ground(f.pos); f.moved = Math.hypot(f.pos.x - x, f.pos.z - z) / dt; if ((f.step = (f.step ?? 0) + f.moved * dt) > 1.7) { f.step = 0; g.audio.play('kopyto', f.pos, 0.8); }
    const S = 0.75 + h.radius; if (!f.come && d < S && d > 0.01) { h.pos.x = f.pos.x + (h.pos.x - f.pos.x) / d * S; h.pos.z = f.pos.z + (h.pos.z - f.pos.z) / d * S; }
  }
  mount(f, quiet) {
    const g = this.g, h = g.hero; if (this.on || !h?.active || h.form) return; this.on = true; this.heading = h.yaw; this.v = f?.v ?? 0; this.k = quiet ? 1 : 0; h.queue = []; h.lockT = 0; h.anim = null; h.dash = null; if (f) { h.yaw = this.heading = f.yaw; h.pos.copy(f.pos); this.free = null; } this.mounts.set(h, f ?? this.make(this.zviera)); h.ride = 1; if (!quiet) { g.audio.play('dodge'); this.hlas(0.5); } this.team();
  }
  /** Družina má vlastné kone; v boji zosadne a bojuje pešo. */
  team() {
    const g = this.g, h = g.hero; for (const c of g.party) { if (c === h) continue; const want = this.on && c.active && !g.fighting && !c.form && !c.goal; if (c.immortal) { c.pillion = this.on && c.active; continue; } if (want && !this.mounts.has(c) && dist2(c.pos, h.pos) < 40) { const m = this.make(COATS[c.id] ?? 'vranik'); m.k = 0; this.mounts.set(c, m); c.ride = 2.05; g.fx.dust(c.pos.clone(), 1.3, 12); } else if (!want && this.mounts.has(c)) this.down(c); }
  }
  down(c) { const m = this.mounts.get(c); this.mounts.delete(c); c.ride = 0; if (c.view) c.view.group.rotation.x = c.view.group.rotation.z = 0; if (!m) return; this.g.fx.dust(c.pos.clone(), 1.3, 12); this.drop(m); }
  /** Zosadnutie. Mustang ostane stáť, kým od neho hrdina neodíde. */
  off(gone) {
    if (this.rodeo) { this.endRodeo(); this.tired = 0; } if (!this.on) return; this.on = false; const g = this.g, h = g.hero, m = this.mounts.get(h); this.mounts.delete(h); for (const c of [...this.mounts.keys()]) this.down(c); for (const c of g.party ?? []) c.pillion = false; if (!h) return; h.ride = 0; h.move.set(0, 0, 0); if (h.view) h.view.group.rotation.x = h.view.group.rotation.z = 0; if (!m) return; if (gone || !g.zoneMap) { this.drop(m); return; }
    m.pos.copy(h.pos); m.yaw = h.vy ?? h.yaw; m.v = 0; m.t = 0; m.come = 0; m.rig.group.rotation.x = m.rig.group.rotation.z = 0; const inn = g.homes.now?.outside; if (inn) { m.pos.x = inn.x; m.pos.z = inn.z; } else { const a = h.yaw + Math.PI / 2; h.pos.x += Math.sin(a) * 1.15; h.pos.z += Math.cos(a) * 1.15; g.zoneMap.resolve(h.pos, h.radius); g.zoneMap.ground(h.pos); } const p = g.party.find((c) => c.immortal); if (p?.active) { p.pos.set(h.pos.x - Math.sin(h.yaw), 0, h.pos.z - Math.cos(h.yaw)); g.zoneMap.resolve(p.pos, p.radius); g.zoneMap.ground(p.pos); } this.free = m; g.audio.play(g.surface(h.pos), null, 0.8);
  }
  /** Riadenie: kôň sa nezatočí na mieste, zrýchľuje a spomaľuje postupne. */
  steer(dt, dir, run) {
    const h = this.g.hero, n = Math.min(1, dir.length()), top = (run ? RUN : WALK) * h.stat('speed') * n * (this.mounts.get(h)?.rig.kind === 'tava' ? (this.g.zone.id === 'pust' ? pust.halva.pust : pust.halva.inde) : 1); this.v = damp(this.v, top, top > this.v ? 1.9 : 3.2, dt); if (n > 0.08) { const a = angDiff(this.heading, Math.atan2(dir.x, dir.z)), rate = 5.2 - Math.min(2.4, this.v * 0.17); this.heading += clamp(a, -rate * dt, rate * dt); this.turn = damp(this.turn ?? 0, clamp(a, -1, 1), 5, dt); if (Math.abs(a) > 1.9) this.v = Math.min(this.v, 4); } else this.turn = damp(this.turn ?? 0, 0, 5, dt);
    if (h.speedNow < this.v * 0.4 && this.v > 5 && this.k >= 1) this.v = damp(this.v, 2.5, 7, dt); h.move.set(Math.sin(this.heading) * this.v, 0, Math.cos(this.heading) * this.v);
  }
  near(t) {
    const g = this.g, h = g.hero, w = this.wild; if (h.form || g.fighting) return; if (w && this.tired && !this.rodeo) { const d = dist2(w.pos, h.pos); if (d < 3.4) t(d * 0.3, { at: w.body, label: 'Vyskočiť na mustanga', go: () => this.leap() }); }
    const f = this.free; if (f && !f.come && this.outside) { const d = dist2(f.pos, h.pos); if (d < 2.6) t(Math.max(0.6, d), { label: 'Nasadnúť', go: () => this.mount(f) }); }
  }
  /** Zo sedla sa dá prejsť bránou kraja, na všetko ostatné treba zosadnúť. */
  wrap(b) { if (this.rodeo) return null; if (b) return b.ride ? b : { ...b, go: () => { this.off(); b.go(); } }; return this.v < 1.2 ? { label: 'Zosadnúť', go: () => this.off() } : null; }

  tick(dt) {
    const g = this.g, h = g.hero; this.hunt(dt); this.loose(dt); if (this.rodeo) this.k = Math.min(1, this.k + dt * 3.2); if (!this.on) return; this.k = Math.min(1, this.k + dt * 3.2);
    if (!h.active || h.form || h.stunT > 0 || g.wedding.here) return this.off(); if (!this.outside) { const night = g.thief.night, home = g.homes.now; this.off(); if (!night && !home) g.hud.toast(this.zviera === 'halva' ? 'Halva počká vonku' : 'Kôň počká vonku', 'Do siene sa nejazdí'); return; } this.team();
  }
  /** Výška sedla a hojdanie; volá sa pri kreslení každej postavy. */
  sit(c, o) {
    const g = c.view.group; if (c.pillion && this.on) { const h = this.g.hero, y = h.vy ?? h.yaw, m = this.mounts.get(h); g.position.set(h.pos.x - Math.sin(y) * 0.62, h.pos.y + 1.4 * this.k + this.bob(m), h.pos.z - Math.cos(y) * 0.62); g.rotation.y = y; o.speed = 0; o.idle = 9; o.look = undefined; return; }
    const wild = this.rodeo && c === this.g.hero, m = wild ? this.wild : this.mounts.get(c); if (!m) return; const k = c === this.g.hero ? this.k : (m.k = Math.min(1, (m.k ?? 1) + 0.05)); o.speed = 0; o.ride = o.saddle = true; g.rotation.order = 'YXZ'; const rear = wild ? this.wild.rear ?? 0 : 0; g.position.y += (m.rig?.kind === 'tava' ? SEDLO : SEAT) * k + Math.sin(k * Math.PI) * 0.7 + this.bob(m) + rear * 0.35; g.rotation.x = -rear * 0.4 + (wild ? 0 : clamp((c.speedNow ?? 0) * 0.011, 0, 0.14)); g.rotation.z = wild ? -this.rodeo.b * 0.75 : 0;
  }
  bob(m) { return m?.rig ? Math.abs(Math.sin(m.rig.phase)) * 0.05 * Math.min(1, (m.pace ?? 0) / 4) : 0; }
  view(dt) {
    const g = this.g; this.wild?.view(dt); const f = this.free, show = !g.show;
    for (const [c, m] of this.mounts) { const r = m.rig, G = r.group, v = g.dialogue.active ? 0 : c.speedNow ?? 0; G.visible = show && (c === g.hero || c.view.group.visible || dist2(c.pos, g.camera.position) < 40); if (!G.visible) continue; G.position.copy(c.pos); G.rotation.y = c.vy ?? c.yaw; G.rotation.z = c === g.hero ? -(this.turn ?? 0) * 0.1 * Math.min(1, v / 8) : 0; m.pace = damp(m.pace ?? 0, Math.min(v * 0.55, 6.6), 6, dt); animateBeast(r, STILL, dt, { speed: m.pace, idle: 0 }); if (v > 9) r.b.neck.rotation.x += 0.16; r.ghost(c.invisible); r.material.userData.u.uFade.value = c.invisible ? 0.25 : 1; }
    if (f) { f.rig.group.visible = show; f.rig.group.position.copy(f.pos); f.rig.group.rotation.y = f.yaw; animateBeast(f.rig, STILL, dt, { speed: g.dialogue.active ? 0 : Math.min(f.v * 0.55, 6.6), idle: 0, graze: f.come ? 0 : clamp(f.t - 5, 0, 1) * (Math.sin(g.time * 0.3) > -0.2 ? 1 : 0) }); }
  }
  /** Zvuk kopýt podľa prejdenej dráhy. */
  hoof(c, v, dt) { const m = this.mounts.get(c); if (!m) return false; if ((m.step = (m.step ?? 0) + v * dt) > (v > 8 ? 1.9 : 1.2)) { m.step = 0; const me = c === this.g.hero; this.g.audio.play('kopyto', me ? null : c.pos, me ? 0.85 : 0.45); } return true; }
}
