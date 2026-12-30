import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { reached } from '../data/index.js';
import { Z } from './pokoj.js';

const M = Z.mesto;
/** Mesto pod hradom sa po oslobodení zmení: namiesto uzurpátorových zástav modré, nové stánky a deti v uliciach. */
export class Mesto {
  constructor(game) { this.g = game; }
  get volne() { return reached(this.g.quests.step, M.od); }
  /** Počas nočných a bojových úloh deti na ulici nie sú. */
  get deti() { const id = this.g.quests.current?.id; return this.volne && !M.nie.includes(id); }
  bind(b) { b.on('quest:complete', ({ quest }) => { if (quest.id === M.od && this.tu) this.prerob = 2; else if (this.tu) this.ludia(); }); }
  enter(id) { this.tu = id === 'mesto'; if (this.tu) { this.postav(); this.ludia(); } }
  clear() { this.zbor(); this.tu = false; this.male = []; }
  zbor() { const g = this.g; if (!this.k) return; g.scene.remove(this.k); this.k.traverse((o) => o.geometry?.dispose()); for (const c of this.cols) g.zoneMap?.removeStatic(c); this.k = null; }
  postav() {
    const g = this.g, map = g.zoneMap, pred = map.statics.length, k = new Kit(map, 95), F = this.volne ? '#2c56a8' : '#7a161a'; this.zbor();
    for (const [x, z, a] of M.brany) k.banner(x, 7.2, z, a * Math.PI / 180, F); // v bráne mesta visia zástavy toho, kto práve vládne
    for (const [x, z, a] of M.zastavy) k.at(x, map.heightAt(x, z), z, a * Math.PI / 180, () => { k.cyl('stone', 0, -0.1, 0, 0.32, 0.26, 0.4, '#a8a096', 10); k.cyl('wood', 0, 0.2, 0, 0.07, 0.05, 4.9, '#5a4030', 8); k.box('wood', 0, 4.75, 0.08, 1.4, 0.07, 0.07, '#5a4030'); k.banner(0, 4.72, 0.14, 0, F); k.solid(0, 0, 0.3, 4); });
    if (this.volne) for (const [x, z, a, c] of M.stanky) k.at(0, map.heightAt(x, z), 0, 0, () => k.stall(x, z, a * Math.PI / 180, c)); this.k = k.finish(g.scene); this.cols = map.statics.slice(pred);
  }
  ludia() {
    const g = this.g, chce = this.deti; if (chce === !!this.male?.length) return; if (!chce) { for (const n of this.male) if (g.npcs.includes(n)) g.dropNpc(n); this.male = []; return; }
    this.male = M.deti.map(([model, speed, path], i) => g.addNpc({ id: `dieta${i}`, name: 'Dieťa', model, silent: true, speed, path, beh: true, scale: 0.74, pos: [...path[0], 0] }, { x: path[0][0], z: path[0][1] }));
  }
  tick(dt) {
    const g = this.g; if (!this.tu) return; if (this.prerob > 0 && !g.fighting && !g.dialogue.active && (this.prerob -= dt) <= 0) { this.postav(); this.ludia(); g.hud.toast(M.titul[1], M.titul[0]); g.audio.play('quest'); }
    if (this.male?.length && !g.flags.mesto_deti && !g.fighting && !g.dialogue.active) { const p = this.male[0].pos, h = g.hero.pos; if (Math.hypot(p.x - h.x, p.z - h.z) < 9) { g.raise('mesto_deti'); for (const l of M.slova) g.tell('bark', l); } }
  }
}
