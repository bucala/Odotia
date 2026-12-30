import * as THREE from 'three';
import { angDiff, dist2, yawTo } from '../core/math.js';
import { Kit } from '../world/kit.js';
import { makeRig } from '../render/models.js';
import { animateBeast } from '../render/anim.js';
import { reached } from '../data/index.js';
import { nextSpot } from '../world/route.js';

const dummy = { add() {} }, WHO = ['xavier', 'dzafar'], STILL = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null };
const CALL = { somar: ['somar', 1], koza: ['koza', 1], cap: ['koza', 0.78] }, KINDS = Object.keys(CALL);
const IN = { mesto: 'do mesta', les: 'do lesa', hrad: 'na hradné nádvoria', baziny: 'do bažín', mraz: 'do mrazivého kraja', pust: 'do Záharu' };

function wheel(k, x, z) { k.add('wood', new THREE.TorusGeometry(0.52, 0.065, 8, 26), x, 0.56, z, 0, Math.PI / 2, 0, '#6a4628'); k.add('metal', new THREE.TorusGeometry(0.585, 0.022, 6, 26), x, 0.56, z, 0, Math.PI / 2, 0, '#5a5854'); k.add('wood', new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12), x, 0.56, z, 0, 0, Math.PI / 2, '#8a6238'); for (let i = 0; i < 5; i++) k.add('wood', new THREE.BoxGeometry(0.05, 1.02, 0.06), x, 0.56, z, (i / 5) * Math.PI, 0, 0, '#8a6238'); }
/** Krytý voz; os z smeruje dopredu k zvieratám. */
function wagon(scene, who) {
  const X = who === 'xavier', k = new Kit(dummy, X ? 21 : 22), wood = X ? '#9a7048' : '#8a5236', cloth = X ? '#2f6a5a' : '#8a2c50', gold = X ? '#d8b860' : '#ffd070';
  for (const s of [1, -1]) for (const z of [-0.95, 0.95]) wheel(k, s * 0.98, z); k.box('wood', 0, 0.72, 0, 1.62, 0.14, 3.1, wood); for (const s of [1, -1]) { k.box('wood', s * 0.78, 0.86, 0, 0.08, 0.62, 3.1, wood); k.box('wood', s * 0.82, 1.44, 0, 0.1, 0.08, 3.16, gold); } for (const s of [1, -1]) k.box('wood', 0, 0.86, s * 1.52, 1.62, 0.62, 0.08, wood);
  for (const s of [1, -1]) k.add('wood', new THREE.CylinderGeometry(0.045, 0.045, 1.9, 8), s * 0.42, 0.8, 2.35, Math.PI / 2 - 0.05, 0, 0, '#6a4628');
  // plachta na oblúkoch
  const arc = new THREE.CylinderGeometry(0.95, 0.95, 2.9, 22, 8, true, -Math.PI / 2, Math.PI), p = arc.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 - Math.abs(Math.sin(p.getY(i) * 3.25)) * 0.045; p.setX(i, p.getX(i) * q * 0.88); p.setZ(i, p.getZ(i) * q); } arc.rotateX(-Math.PI / 2); arc.computeVertexNormals(); k.add('flag', arc, 0, 1.5, 0, 0, 0, 0, cloth, { ao: 0.2 }); for (let i = 0; i < 4; i++) k.add('flag', new THREE.TorusGeometry(0.955, 0.035, 6, 24, Math.PI).scale(0.88, 1, 1), 0, 1.5, -1.42 + i * 0.945, 0, 0, 0, gold); k.add('flag', new THREE.CircleGeometry(0.9, 24, 0, Math.PI).scale(0.88, 1, 1), 0, 1.5, 1.2, 0, 0, 0, X ? '#214a40' : '#5a1a34');
  k.box('wood', 0, 1.3, 1.35, 1.2, 0.1, 0.4, '#7a5432'); k.add('metal', new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), 0.95, 2.1, 1.5, 0, 0, 0.7, '#4a4440'); k.box('metal', 1.2, 1.75, 1.5, 0.2, 0.28, 0.2, '#5a5048'); k.box('glow', 1.2, 1.79, 1.5, 0.13, 0.2, 0.13, '#ffb050');
  if (X) { for (let i = 0; i < 9; i++) k.add('flag', new THREE.CylinderGeometry(0.055, 0.055, 0.95, 9), -0.45 + (i % 5) * 0.22, 1.12 + Math.floor(i / 5) * 0.12, -1.35, 0.75, 0, 0, ['#efe2c0', '#dcc89a', '#f4ead0'][i % 3]); const m = (x, y, z, ry, w) => { k.box('wood', x, y, z, ry ? 0.04 : w, w * 0.78, ry ? w : 0.04, '#7a5432'); k.box('flag', x + (ry ? Math.sign(x) * 0.025 : 0), y + 0.04, z, ry ? 0.02 : w - 0.1, w * 0.78 - 0.08, ry ? w - 0.1 : 0.02, '#f0e2bc'); for (let i = 0; i < 6; i++) k.box('flag', x + Math.sign(x) * 0.037, y + 0.12 + (i % 3) * 0.17, z - w * 0.32 + i * w * 0.125, 0.006, 0.05, 0.11, ['#3a7ab0', '#5a8a3a', '#b0482a'][i % 3]); }; m(0.88, 0.9, -0.55, 1, 0.8); m(0.88, 0.9, 0.5, 1, 0.8); m(-0.88, 0.9, -0.55, 1, 0.8); m(-0.88, 0.9, 0.5, 1, 0.8); k.add('metal', new THREE.TorusGeometry(0.2, 0.03, 8, 24), 0, 2.72, 0.2, 0, 0, 0, '#d8b860'); k.add('metal', new THREE.SphereGeometry(0.15, 16, 12), 0, 2.72, 0.2, 0, 0, 0, '#3a7ab0'); }
  else { const c = ['#d8801a', '#b8341c', '#e8c030', '#5a7a2a', '#8a4a1a', '#f0e0c0']; for (let i = 0; i < 6; i++) { const x = i < 3 ? 1.12 : -1.12, z = (i % 3) * 0.62 - 0.6; k.cyl('flag', x, 0.98, z, 0.2, 0.24, 0.36, '#c8a878', 12); k.add('flag', new THREE.ConeGeometry(0.22, 0.24, 14), x, 1.44, z, 0, 0, 0, c[i]); k.box('wood', x * 0.88, 0.92, z, 0.5, 0.05, 0.5, '#6a4628'); } for (let i = 0; i < 12; i++) k.add('flag', new THREE.ConeGeometry(0.05, 0.2, 5), Math.sin(-1.3 + i * 0.236) * 0.9, 1.45 + Math.cos(-1.3 + i * 0.236) * 0.92, 1.5, Math.PI, 0, 0, i % 2 ? '#ffd070' : '#2a8a9a'); for (const s of [1, -1]) { k.cyl('metal', s * 0.3, 1.44, 1.5, 0.09, 0.05, 0.22, '#e0b040', 12); k.add('metal', new THREE.TorusGeometry(0.06, 0.014, 6, 12), s * 0.42, 1.56, 1.5, 0, 0, 0, '#e0b040'); } }
  return k.finish(scene);
}

/** Xavier a Džafar: dvaja kupci, ktorí si nevedia prísť na meno. Po každej návšteve odtiahnu voz inam. */
export class Traders {
  constructor(game) { this.g = game; this.here = []; }
  get cfg() { return this.g.data.life.traders; }
  s(id) { return ((this.g.life.traders ??= {})[id] ??= { i: 0, n: 0 }); }

  enter(zone) {
    for (const id of WHO) { const s = this.s(id), spots = this.cfg[id].spots; if (s.left) this.move(id); if (!reached(this.g.quests.step, spots[s.i][4])) s.i = nextSpot(spots, s.i, this.g.quests.step); if (spots[s.i][0] === zone) this.build(id); }
  }
  build(id) {
    const g = this.g, C = this.cfg[id], [, x, z, deg] = C.spots[this.s(id).i], map = g.zoneMap, yaw = deg * Math.PI / 180, S = Math.sin(yaw), K = Math.cos(yaw), at = (a, b) => [x + a * K + b * S, z - a * S + b * K], y = map.heightAt(x, z), cart = wagon(g.scene, id); cart.position.set(x, y, z); const f = at(0, 1.5), b = at(0, -1.5), l = at(1, 0), r = at(-1, 0); cart.rotation.order = 'YXZ'; cart.rotation.set(-Math.atan2(map.heightAt(...f) - map.heightAt(...b), 3), yaw, Math.atan2(map.heightAt(...l) - map.heightAt(...r), 2));
    const cols = [{ x, z, hx: 1.2, hz: 1.7, rot: yaw, h: 2.4 }]; const beasts = C.animals.map(([model, label], i) => { const n = C.animals.length, [bx, bz] = at(n > 1 ? (i ? -0.48 : 0.48) : 0, 2.95), rig = makeRig(model), pos = new THREE.Vector3(bx, map.heightAt(bx, bz), bz); rig.group.position.copy(pos); rig.group.rotation.y = yaw; g.scene.add(rig.group); cols.push({ x: bx, z: bz, r: 0.52, h: 1.2 }); return { model, label, rig, pos, yaw, time: i * 2 }; });
    cols.forEach((c) => map.add(c)); const [nx, nz] = at(1.95, 1.1), npc = g.addNpc({ id, name: C.name, model: C.model, pos: [nx, nz, deg + 70] }, { x: nx, z: nz }); npc.go = () => this.talk(id); this.here.push({ id, x, z, cart, cols, beasts, npc, visited: false, bye: false });
  }
  drop(T) { const g = this.g; g.scene.remove(T.cart); T.cart.traverse((o) => o.geometry?.dispose()); for (const b of T.beasts) { g.scene.remove(b.rig.group); b.rig.dispose(); } for (const c of T.cols) g.zoneMap?.removeStatic(c); this.here = this.here.filter((q) => q !== T); }
  clear() { for (const T of [...this.here]) this.drop(T); }
  move(id) { const s = this.s(id), spots = this.cfg[id].spots; s.i = nextSpot(spots, s.i, this.g.quests.step); s.left = false; return spots[s.i][0]; }

  /** Rozhovor: zakaždým iné ohováranie, potom otvorí obchod. */
  talk(id) {
    const T = this.here.find((q) => q.id === id); if (this.g.thief.talk(id, T.npc)) return; const g = this.g, C = this.cfg[id], s = this.s(id); T.npc.talking = true;
    g.dialogue.play(`kupec_${id}`, () => { T.npc.talking = false; T.visited = true; s.n++; s.left = true; g.save(); g.openTrader(id); }, C.say[s.n % C.say.length].map((l) => ({ ...l })));
  }
  owns(zone) { return !!this.g.life.mapy?.includes(zone); }
  /** Mapa kraja; každú stačí kúpiť raz. */
  buyMap(zone) { const g = this.g, m = this.cfg.xavier.maps.find((q) => q.zone === zone); if (!m || this.owns(zone) || g.bag.coins < m.price) return false; g.bag.coins -= m.price; (g.life.mapy ??= []).push(zone); g.audio.play('coin'); g.audio.play('page'); g.save(); return true; }
  count(id) { return this.g.life.koreniny?.[id] ?? 0; }
  /** Korenie ide do vrecka; každý kus sa dá použiť iba raz. */
  buySpice(id) { const g = this.g, m = this.cfg.dzafar.spices.find((q) => q.id === id); if (!m || g.bag.coins < m.price) return false; g.bag.coins -= m.price; (g.life.koreniny ??= {})[id] = this.count(id) + 1; g.audio.play('coin'); g.save(); return true; }
  useSpice(id) {
    const g = this.g, h = g.hero, m = this.cfg.dzafar.spices.find((q) => q.id === id); if (!m || !this.count(id) || !h.active) return false; g.life.koreniny[id]--; if (m.buff) h.addBuff(`korenie_${id}`, m.buff, m.time, m.color);
    else { for (const c of g.party) if (c.active) { c.hp = c.maxHp; g.fx.healing(c.pos.clone(), m.color); } } if (m.buff?.recharge) for (const s of ['a1', 'a2', 'a3']) if (h.cooldowns[s]) h.cooldowns[s].t = 0;
    const hot = id === 'peklo', p = h.pos.clone().setY(h.pos.y + 1.4); if (hot) g.fx.fire(p, 0.4, 26, '#ff7a2a', { up: 4 }); else g.fx.burst(p, m.color, 34, { up: 4 }); g.audio.play(hot ? 'fire' : 'buff'); g.hud.toast(m.toast, m.name); g.save(); return true;
  }
  near(t) { const g = this.g; if (g.hero.form) return; for (const T of this.here) for (const b of T.beasts) t(dist2(g.hero.pos, b.pos) + 0.3, { label: b.label, go: () => this.pet(b) }); }
  pet(b) {
    const g = this.g, h = g.hero, p = (g.life.pohladkane ??= {}); h.yaw = h.vy = yawTo(h.pos, b.pos); h.poseT2 = 2.4; h.pose2 = 'pet'; b.happy = 3.2; const [name, rate] = CALL[b.model]; g.audio.play(name, b.pos, 0.8, 0, rate); for (let i = 0; i < 7; i++) g.romance.add({ pos: b.pos }, null, i * 0.16);
    const first = !p[b.model]; p[b.model] = (p[b.model] ?? 0) + 1; if (first) { g.bus.emit('bark', { ...this.cfg.pet[KINDS.indexOf(b.model)] }); if (KINDS.every((k) => p[k])) { g.gainXp(60); g.hud.toast('Somár, koza aj cap sú tvoji kamaráti', 'Zvierací priateľ'); } g.save(); }
  }
  tick(dt) {
    const g = this.g, h = g.hero; for (const T of [...this.here]) { const d = Math.hypot(h.pos.x - T.x, h.pos.z - T.z); if ((T.callT = (T.callT ?? 15 + Math.random() * 40) - dt) <= 0) { T.callT = 60 + Math.random() * 90; const b = T.beasts[Math.floor(Math.random() * T.beasts.length)]; if (b && !g.fighting) g.audio.play(CALL[b.model][0], b.pos, 0.6, 0, CALL[b.model][1]); } if (!T.visited || g.thief.holds) continue; if (d > 8 && !T.bye) { T.bye = true; if (!g.fighting) g.bus.emit('bark', { ...this.cfg[T.id].bye[0] }); } if (d > 30) { g.fx.dust(new THREE.Vector3(T.x, g.zoneMap.heightAt(T.x, T.z), T.z), 3, 24); g.dropNpc(T.npc); this.drop(T); const z = this.move(T.id); g.hud.toast(`Presťahoval sa ${IN[z]}`, this.cfg[T.id].name.split(',')[0]); if (z === g.zone.id) this.build(T.id); g.save(); } }
  }
  /** Zvieratá sa nudia, otáčajú za hrdinom hlavu a po pohladení sa natešene mrvia. */
  view(dt) {
    const g = this.g, h = g.hero; for (const T of this.here) for (const b of T.beasts) { const d = dist2(b.pos, h.pos), r = b.rig; r.group.visible = d < 60; if (d > 40) continue; b.happy = Math.max(0, (b.happy ?? 0) - dt); let look = d < 7 ? angDiff(b.yaw, yawTo(b.pos, h.pos)) : 0; if (Math.abs(look) > 1.6) look = 0; b.look = (b.look ?? 0) + (look - (b.look ?? 0)) * Math.min(1, dt * 3); animateBeast(r, STILL, dt, { speed: 0, idle: 0, look: b.look }); b.time += dt; const k = b.happy > 0 ? Math.min(1, b.happy) : 0; r.b.neck.rotation.y += b.look * 0.5 + Math.sin(b.time * 7) * 0.16 * k; r.b.neck.rotation.x += 0.12 * k + (Math.sin(b.time * 0.42) > 0.7 ? 0.5 : 0) * (1 - k) * Math.min(1, d / 6); r.b.tail1.rotation.y += Math.sin(b.time * 13) * 0.5 * k; }
  }
}
