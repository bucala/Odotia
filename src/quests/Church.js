import * as THREE from 'three';
import { Kit } from '../world/kit.js';

/** Cesty babiek: od domu Hedvigy a z uličky pri dome Hedvigy ku dverám kostola. Miesta v laviciach sú v súradniciach kostola. */
const DOOR = [-31.8, -25.6], IN = [-36.2, -25.6], WAY = { hedviga: [[-30.6, 0], [-26.1, -0.6], [-26.1, -17], DOOR] }, SEAT = { hedviga: [-41.9, -21], genoveva: [-41.9, -22.3], kornelia: [-41.9, -26.1], margita: [-43.4, -21.8] };
/** Udalosť v kostole: farár Peter raz za čas zavolá babky, tie prídu, posedia a vrátia sa domov. */
export class Church {
  constructor(game) { this.g = game; this.clear(); }
  get cfg() { return this.g.data.life.kostol; }
  clear() { this.state = null; this.walk = []; this.t = 0; }
  get free() { const g = this.g; return g.zone.id === 'mesto' && !g.fighting && !g.boss && !g.thief?.night && !g.yeti?.angry && !g.dialogue?.active && !this.cfg.nie.includes(g.quests.current?.id); }
  tick(dt) {
    const g = this.g; if (g.zone.id !== 'mesto') return; if (this.state && g.thief.night) { this.scatter(); return; }
    if (!this.state) { if (!this.free) return; const L = g.life; L.kostol = (L.kostol ?? 0) + dt; if (L.kostol >= this.cfg.kazdych) this.call(); return; }
    this.t += dt; if (this.ring > 0 && (this.beat -= dt) <= 0) { this.ring--; this.toll(); }
    for (const w of this.walk) this.go(w, dt);
    if (this.state === 'idu' && (this.walk.every((w) => w.sat) || this.t > 120)) { for (const w of this.walk) if (!w.sat) this.sit(w); this.state = 'sedia'; this.t = 0; } else if (this.state === 'sedia' && this.t > this.cfg.sedia) { this.state = 'domov'; this.t = 0; for (const w of this.walk) this.stand(w); } else if (this.state === 'domov' && (this.walk.every((w) => w.home) || this.t > 120)) { for (const w of this.walk) if (!w.home) this.arrive(w); this.clear(); }
  }
  /** Kým mestské zvony mlčia alebo má kostolný obviazané srdce, má Peter iba ručný zvonček. */
  get velky() { const g = this.g; return g.veza.volny && g.quests.step > g.data.quests.main.findIndex((q) => q.id === 't_zvony'); }
  toll() { const g = this.g, big = this.velky; this.beat = big ? 1.9 : 0.42; g.audio.play('bell', { x: -34.5, y: 2, z: -24 }, big ? 0.9 : 0.4, 0, big ? 0.8 : 2.7); }
  call() {
    const g = this.g, big = this.velky; g.life.kostol = 0; this.state = 'idu'; this.t = 0; this.ring = big ? 5 : 9; this.beat = 0; g.hud.toast(big ? 'Zvoní kostolný zvon' : 'Peter zvoní ručným zvončekom', 'Babky idú do kostola');
    this.walk = this.cfg.babky.map((id, i) => { let n = g.npcs.find((x) => x.id === id); if (!n) return null; const def = g.zone.def.npcs.find((x) => x.id === id); if (id === 'hedviga') { g.dropNpc(n); const [x, z] = WAY.hedviga[0]; n = g.addNpc({ ...def, home: undefined, pose: undefined, pos: [x, z, 90] }, { x, z }); } if (n.col) { g.zoneMap.removeStatic(n.col); n.col = null; } n.speed = 1.15 - i * 0.07; n.rest = i * 0.8; return { n, id, def, way: [...(WAY[id]?.slice(1) ?? [DOOR]), IN, [IN[0] - 1, -24], [SEAT[id][0], -24]], sat: false, home: false }; }).filter(Boolean);
  }
  go(w) {
    const n = w.n, g = this.g; if (w.sat || w.home || !w.way.length || n.talking) return; const [x, z] = w.way[0]; if (n.goal !== w.way[0]) { n.goal = w.way[0]; n.path = [[x, z]]; n.leg = 0; } n.rest = Math.min(n.rest ?? 0, 3);
    const inside = n.pos.x < -34 && n.pos.x > -51 && Math.abs(n.pos.z + 24) < 4.5, home = inside ? 'kostol' : undefined; if (n.home !== home) { n.home = home; g.audio.play('creak', n.pos, 0.4); }
    if (Math.hypot(n.pos.x - x, n.pos.z - z) < 0.45) { w.way.shift(); n.rest = 0; if (!w.way.length) (this.state === 'domov' ? this.arrive(w) : this.sit(w)); }
  }
  put(n, x, z, deg) { n.path = null; n.goal = null; n.v = 0; n.pos.set(x, 0, z); this.g.zoneMap.ground(n.pos); n.yaw = n.yaw0 = deg * Math.PI / 180; n.rig.group.position.copy(n.pos); }
  sit(w) { const [x, z] = SEAT[w.id]; this.put(w.n, x, z, 270); w.n.home = 'kostol'; w.n.pose = 'mumble'; w.sat = true; }
  stand(w) { const n = w.n, back = WAY[w.id] ? [...WAY[w.id]].reverse() : [DOOR, [w.def.pos[0], w.def.pos[1]]]; w.sat = false; n.pose = undefined; this.put(n, SEAT[w.id][0], -24, 90); n.rest = this.walk.indexOf(w) * 1.1; w.way = [[IN[0] - 1, -24], IN, ...back]; }
  /** Doma zasa čaká pri svojom, Hedviga nad ponožkami. */
  arrive(w) { const g = this.g; w.home = true; g.dropNpc(w.n); g.addNpc(w.def, { x: w.def.pos[0], z: w.def.pos[1] }); }
  /** Noc s Kradošom udalosť preruší. */
  scatter() { const g = this.g; for (const w of this.walk) if (g.npcs.includes(w.n)) g.dropNpc(w.n); this.clear(); const h = g.zone.def.npcs.find((n) => n.id === 'hedviga'); if (!g.npcs.some((n) => n.id === 'hedviga')) g.addNpc(h, { x: h.pos[0], z: h.pos[1] }); }
}
/** Malý drevený koník, aký má Lujza. */
export function pony(k, s = 1) {
  const e = (x, y, z, a, b, c, col = '#c89058', rx = 0) => k.add('flag', new THREE.SphereGeometry(1, 14, 10).scale(a * s, b * s, c * s), x * s, y * s, z * s, rx, 0, 0, col); e(0, 0.34, 0, 0.1, 0.105, 0.2); e(0, 0.46, 0.17, 0.052, 0.13, 0.07, '#c89058', 0.5); e(0, 0.565, 0.25, 0.045, 0.05, 0.095, '#c89058', 0.35); e(0, 0.5, 0.115, 0.018, 0.12, 0.045, '#8a4a2a', 0.5); e(0, 0.33, -0.22, 0.02, 0.09, 0.03, '#8a4a2a', -0.4); for (const a of [1, -1]) { e(a * 0.022, 0.62, 0.21, 0.012, 0.03, 0.012); e(a * 0.041, 0.585, 0.265, 0.008, 0.008, 0.008, '#2a1a14'); }
  for (const a of [1, -1]) { for (const z of [0.12, -0.12]) k.box('flag', a * 0.06 * s, 0.05 * s, z * s, 0.036 * s, 0.26 * s, 0.036 * s, '#b87c48'); k.add('flag', new THREE.TorusGeometry(0.42 * s, 0.016 * s, 6, 18, 1.5).rotateZ(-Math.PI / 2 - 0.75).rotateY(Math.PI / 2), a * 0.065 * s, 0.45 * s, 0, 0, 0, 0, '#a83a2a'); }
}
/** Prázdna stolička s koníkom na mieste, kde mala na svadbe stáť Lujza. */
export function emptyChair(scene) {
  const k = new Kit({ add() {} }, 4); k.box('flag', 0, 0.42, 0, 0.5, 0.06, 0.48, '#e8dcc4'); for (const a of [1, -1]) for (const b of [1, -1]) k.box('flag', a * 0.21, 0, b * 0.2, 0.055, b < 0 ? 1.05 : 0.42, 0.055, '#d8c8a8'); for (const y of [0.68, 0.92]) k.box('flag', 0, y, -0.2, 0.42, 0.09, 0.04, '#d8c8a8'); k.at(0, 0.48, 0.02, 0, () => pony(k, 0.72)); return k.finish(scene);
}
