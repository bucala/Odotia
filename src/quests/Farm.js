import { damp, dist2, yawTo } from '../core/math.js';
import { Critter } from './Critter.js';
import { makeHen } from '../world/poultry.js';
import { makeCock, pripravKohuta } from '../world/kohut.js';
import { FARM } from '../world/farm.js';

/** Farmárka Helena so zverincom a poľovník Tomáš, ktorý je raz doma v meste a raz v lese. */
export class Farm {
  constructor(game) { this.g = game; this.list = []; }
  get cfg() { return this.g.data.life.farma; }
  *po(id) {
    const g = this.g, T = g.data.life.polovnik; if (!T[id]) return; if (!g.life.tomas || Math.random() < T.chance) g.life.tomas = g.life.tomas === 'mesto' ? 'les' : 'mesto'; if (g.life.tomas === id) g.addNpc({ ...T.npc, pos: T[id] }, { x: T[id][0], z: T[id][1] }); if (id !== 'mesto') return; yield;
    const C = this.cfg, add = (o) => { const c = new Critter(g, { keep: true, ...o }); this.list.push(c); return c; };
    for (const name of C.kravy) { add({ model: 'krava', name, home: FARM.pasture, speed: 0.55, radius: 0.8, push: 0.8, scale: 0.92, act: 'kravu', voice: 'krava', call: ['krava', 50, 130, 0.8] }); yield; }
    add({ model: 'prasa', name: C.prasa, home: FARM.pen, speed: 0.6, radius: 0.5, push: 0.55, act: 'prasa', voice: 'prasa', call: ['prasa', 30, 80, 0.6], reach: 1.6 }); yield;
    for (let i = 0; i < 4; i++) add({ make: () => makeHen(i), pose: peck, home: FARM.hens, speed: 0.75, run: 3.4, fear: 1.5, radius: 0.2, far: 55, call: ['hen', 45, 130, 0.55] }); yield;
    yield* pripravKohuta(); this.cock = add({ make: makeCock, pose: peck, home: FARM.hens, speed: 0.8, run: 3.6, fear: 1.3, radius: 0.22, far: 60 }); this.crowT = 12 + Math.random() * 20; this.grumble = 0;
    const H = g.npcs.find((n) => n.id === 'helena'); if (H) this.dog = add({ model: 'dunco', name: 'Dunča', at: [H.pos.x - 1.2, H.pos.z + 0.8], follow: () => [H.pos, 1.7], eats: false, speed: 1.1, run: 5, radius: 0.35, act: '', voice: 'dog', call: ['dog', 70, 170, 0.6], wag: 0.4 });
  }
  clear() { for (const c of this.list) c.dispose(); this.list = []; this.cock = this.dog = null; }
  near(t) { const g = this.g; if (g.fighting || g.hero.form) return; for (const c of this.list) { if (!c.name) continue; const d = dist2(c.pos, g.hero.pos) - (c.push ?? 0.2); if (d < (c.reach ?? 1.5)) t(d + 0.7, { at: c.body, label: `Pohladkať ${c.act ? `${c.act} ` : ''}${c.name}`, go: () => this.pet(c) }); } }
  pet(c) { const g = this.g, h = g.hero, P = this.cfg.hladkanie[c.model]; h.yaw = h.vy = yawTo(h.pos, c.pos); h.poseT2 = 2; h.pose2 = 'pet'; c.happy = 3; c.wait = 3; c.goal = null; g.audio.play(c.voice, c.pos, 0.8); for (let i = 0; i < 4; i++) g.romance.add({ pos: c.pos }, null, i * 0.2); if (P) g.bus.emit('bark', { ...P[(c.n = (c.n ?? -1) + 1) % P.length], now: true }); }
  tick(dt) {
    if (!this.cock) return; const g = this.g, C = this.cfg; for (const c of this.list) c.tick(dt); // kým sa farma stavia, zvieratá stoja
    if (this.dog) this.dog.wag = damp(this.dog.wag, this.dog.happy > 0 ? 1.4 : 0.4, 4, dt);
    const k = this.cock, d = dist2(k.pos, g.hero.pos); if (k.crow > 0) k.crow -= dt; if (d > 42 || (this.crowT -= dt) > 0) return; this.crowT = 55 + Math.random() * 70; k.crow = 2; k.wait = 2.6; k.goal = null; g.audio.play('kohut', k.pos, 0.9);
    const H = g.npcs.find((n) => n.id === 'helena'); if (H && !H.talking && !g.fighting && dist2(H.pos, g.hero.pos) < 15 && this.grumble++ % 3 === 0) { const L = C.kikirik; g.bus.emit('bark', L[(this.n = (this.n ?? -1) + 1) % L.length]); }
  }
  view(dt) { for (const c of this.list) c.view(dt); }
}
/** Sliepka kýve hlavou pri chôdzi a zobe v stoji; kohút má ohybný krk a pri kikiríkaní ho natiahne. */
function peck(o, dt) {
  this.ph = (this.ph ?? Math.random() * 9) + dt * (2 + this.v * 11); const w = Math.min(1, this.v * 2), s = Math.sin(this.ph), up = Math.min(1, Math.max(0, this.crow ?? 0) * 3); o.legs.forEach((l, i) => { l.rotation.x = s * (i ? -0.7 : 0.7) * w; });
  this.dip = damp(this.dip ?? 0, !up && w < 0.2 && Math.sin(this.ph * 0.35) > 0.1 ? 1 : 0, 7, dt); if (o.pohyb) { o.pohyb(this.dip, up, Math.sin(this.ph * 5), Math.abs(s) * w); return; }
  o.head.rotation.x = this.dip * (1.9 + Math.sin(this.ph * 5) * 0.25) - up * 0.75; o.head.position.z = 0.13 + Math.abs(s) * 0.035 * w + this.dip * 0.05; o.head.position.y = 0.34 - this.dip * 0.05 + up * 0.03; o.head.scale.y = 1 + up * 0.35;
}
