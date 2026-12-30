import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import { reached } from '../data/index.js';
import { nextSpot } from '../world/route.js';
import { casSkladby, spieva } from './Spev.js';

const EAR = 17, REST = 14;
/** Ray, Karol a Lucius: pouličná kapela. Ray spieva a hýbe pri tom ústami. Kapela hrá tri vlastné skladby a po návšteve sa presunie inam, podobne ako kupci. */
export class Band {
  constructor(game) { this.g = game; this.clear(); }
  get cfg() { return this.g.data.life.kapela; }
  get s() { return (this.g.life.kapela ??= { i: 0, n: 0 }); }
  get wedding() { return this.g.zone?.id === 'svadba'; }
  /** Pri odvete a zvonoch mesto na hudbu nemá náladu, v noci s Kradošom kapela spí. */
  get quiet() { const g = this.g; return this.cfg.nehraju.includes(g.quests.current?.id) || !!g.thief?.night; }
  clear() { this.here = null; this.song = null; this.wait = 3; }
  /** Kraj, v ktorom kapela práve hrá alebo sa tam chystá. */
  get miesto() { const s = this.s, L = this.cfg.spots, i = s.left ? nextSpot(L, s.i, this.g.quests.step) : s.i; return L[i]?.[0]; }
  members() { return this.g.npcs.filter((n) => this.cfg.clenovia[n.id]); }
  enter(zone) {
    this.clear(); if (zone === 'svadba') { this.here = { x: -10.4, z: 3.2 }; return; } const s = this.s, L = this.cfg.spots; if (s.left) this.move(); if (!reached(this.g.quests.step, L[s.i][4])) s.i = nextSpot(L, s.i, this.g.quests.step); if (L[s.i][0] === zone) this.build();
  }
  build() {
    const g = this.g, [, x, z, deg, , home] = this.cfg.spots[this.s.i], a = deg * Math.PI / 180; this.here = { x, z, home, visited: false }; for (const [id, m] of Object.entries(this.cfg.clenovia)) { const [q, w] = m.at, X = x + q * Math.cos(a) + w * Math.sin(a), Z = z - q * Math.sin(a) + w * Math.cos(a); g.addNpc({ id, name: m.name, model: m.model, pos: [X, Z, deg], home }, { x: X, z: Z }); }
  }
  leave() { for (const n of this.members()) this.g.dropNpc(n); this.here = null; this.stop(); }
  move() { const s = this.s, L = this.cfg.spots; s.i = nextSpot(L, s.i, this.g.quests.step); s.left = false; return L[s.i][0]; }
  stop() { this.song = null; this.wait = REST; }
  /** Kapelu počuť iba zblízka; v krčme iba tomu, kto je dnu. */
  get heard() { const g = this.g, T = this.here; if (!T || !this.song || g.fighting || g.boss) return null; if (!this.wedding && (T.home ?? null) !== (g.homes.now?.c.id ?? null)) return null; return this.wedding || Math.hypot(g.hero.pos.x - T.x, g.hero.pos.z - T.z) < EAR ? this.song.id : null; }
  start() {
    const g = this.g, L = this.cfg.piesne.filter((p) => reached(g.quests.step, p.after)), s = this.s, P = this.cfg; this.song = L[s.n % L.length]; s.n++; this.left = this.song.sec; g.hud.toast('Kapela hrá', this.song.name); if (!this.wedding) { this.here.visited = true; s.left = true; }
    if (this.song.id === 'kohut' && g.zone.id === 'mesto' && !s.helena) { s.helena = true; g.bus.emit('bark', { ...P.helena }); } if (this.song.id === 'macka' && !s.pirri) { s.pirri = true; g.bus.emit('bark', { ...P.pirri }); } g.save();
  }
  tick(dt) {
    const g = this.g, T = this.here; if (!T) return; const all = this.members(), d = Math.hypot(g.hero.pos.x - T.x, g.hero.pos.z - T.z); if (!all.length) { this.stop(); if (!g.thief?.night) this.build(); return; } // ráno po Kradošovej noci sa vrátia
    const near = this.wedding || (d < EAR - 3 && (T.home ?? null) === (g.homes.now?.c.id ?? null)); if (this.quiet || g.fighting) { if (this.song) this.stop(); }
    else if (this.song) { if ((this.left -= dt) <= 0) this.stop(); } else if (near && (this.wedding || !g.hud.speaking) && (this.wait -= dt) <= 0) this.start();
    const U = this.song ? spieva(this.song.id, casSkladby(g.audio, this.song.id, this.song.sec - this.left)) : null; for (const n of all) { if (n.id === 'ray') n.spev = U; n.pose = this.song || this.wedding ? this.cfg.clenovia[n.id].pose : null; if (this.song && d < 22 && Math.random() < dt * 0.5) g.fx.particle(n.pos.x, n.pos.y + 1.9, n.pos.z, (Math.random() - 0.5) * 0.5, 0.7, (Math.random() - 0.5) * 0.5, '#ffd98a', 0.07, 1.6, 0, 0, 0, 0.8); }
    if (!this.wedding && T.visited && !this.song && d > 30) { g.fx.dust(new THREE.Vector3(T.x, g.zoneMap.heightAt(T.x, T.z), T.z), 2, 14); this.leave(); const z = this.move(); g.hud.toast('Kapela sa presunula', { mesto: 'Hrajú inde v meste', les: 'Hrajú v lese pri mestskej bráne', hrad: 'Hrajú na dolnom nádvorí hradu' }[z]); if (z === g.zone.id) this.build(); g.save(); }
  }
}
