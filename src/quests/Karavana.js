import { naraz } from '../world/kit.js';
import { dist2, yawTo } from '../core/math.js';
import P from '../data/pust.json' with { type: 'json' };
import { Critter } from './Critter.js';
import { DLZKA, naTrase } from './trasa.js';

const K = P.karavana, U = 'u_karavana', LUPICI = 'karavana_lupici';
const V = { x: 0, z: 0 }, ODSTUP = 4.2, ZACIATOK = [[-84.6, 25.4], [-76, 25], [-86.6, 32.6]], OAZA = [[-41.5, 45], [-37.5, 54.4], [-24.4, 55.4]];
/**
 * Karavána ide po ceste sama, hrdina ju iba sprevádza. Dvakrát ju prepadnú lupiči a jedna ťava sa pritom splaší.
 * Ťavy nemajú životy, takže sa úloha nedá prehrať; postup je v `life.karavana`.
 */
export class Karavana {
  constructor(game) { this.g = game; this.tavy = []; }
  get ide() { const q = this.g.quests; return this.tu && q.started && q.here?.id === U; }
  get stav() { return (this.g.life.karavana ??= { s: 0, n: 0 }); }

  enter(id) { naraz(this.po(id)); }
  *po(id) {
    this.tu = id === 'pust'; if (!this.tu) return; const g = this.g, hotovo = g.quests.step > g.quests.data.main.findIndex((q) => q.id === U), S = this.stav; this.boj = this.placha = this.vodkyna = null;
    for (const [i, model] of ['tava', 'halva', 'tava'].entries()) {
      if (model === 'halva' && g.flags.halva_moja) continue; const at = hotovo ? OAZA[i] : S.s > 0 ? Object.values(naTrase(S.s - ODSTUP * (i + 1), V)) : ZACIATOK[i];
      const t = Object.assign(new Critter(g, { model, id: model === 'halva' ? 'halva' : `tava${i}`, at, home: [...at, 2.2], speed: 0.8, run: 6.5, radius: 0.8, push: 0.8, keep: true, far: 95, call: ['tava', 22, 60, 0.7] }), { i, bod: { x: 0, z: 0 } }); t.yaw = hotovo ? i * 1.9 : 1.2; this.tavy.push(t); yield;
    }
    if (hotovo) return; const p = S.s > 0 ? naTrase(S.s, V) : { x: K.cesta[0][0], z: K.cesta[0][1] }, d = g.zone.def.npcs.find((n) => n.id === 'zubaida'); this.vodkyna = g.addNpc({ ...d, pos: [p.x, p.z, -60] }, p); if (this.vodkyna.col) g.zoneMap.removeStatic(this.vodkyna.col); this.vodkyna.col = null;
  }
  clear() { for (const t of this.tavy) t.dispose(); this.tavy = []; this.vodkyna = null; this.tu = false; }
  bind(b) { b.on('flag:set', ({ flag }) => { if (flag !== 'halva_moja') return; const t = this.tavy.find((x) => x.id === 'halva'); if (!t) return; this.tavy.splice(this.tavy.indexOf(t), 1); t.dispose(); }); }

  popis(id) { return id !== U || !this.ide ? null : this.boj ? 'Ochráň karavánu pred lupičmi' : this.placha ? 'Upokoj splašenú ťavu' : null; }
  kamUlohy(q) {
    if (q.id !== U || !this.ide) return null; if (this.boj) { const L = this.g.combat.chars.filter((c) => c.active && c.group === LUPICI); if (L.length) return L.map((c) => [c.pos.x, c.pos.z]); }
    if (this.placha) return [[this.placha.pos.x, this.placha.pos.z]]; const n = this.vodkyna; return n && dist2(n.pos, this.g.hero.pos) > K.caka * 0.7 ? [[n.pos.x, n.pos.z]] : null;
  }
  near(t) { const z = this.placha; if (!z || this.boj || this.g.fighting) return; const d = dist2(z.pos, this.g.hero.pos); if (d < 3.6) t(d * 0.2, { label: 'Upokojiť ťavu', go: () => this.upokoj() }); }
  upokoj() { const g = this.g, z = this.placha; this.placha = null; z.happy = 3; z.rear = 0; g.audio.play('tava', z.pos, 0.6, 0, 0.85); g.fx.burst(z.pos.clone().setY(z.pos.y + 2.2), '#ffe0a0', 16, { up: 2 }); g.hud.toast('Karavána ide ďalej', 'Ťava je pokojná'); g.hud.quest(); g.save(); }

  prepad(n) {
    const g = this.g, h = g.hero.pos; this.boj = n + 1; naTrase(this.stav.s + 13, V); const cx = V.x, cz = V.z;
    K.tlupy[n].forEach((t, i) => { const a = (i / K.tlupy[n].length) * 6.28 + 0.6, x = cx + Math.sin(a) * 4, z = cz + Math.cos(a) * 4, e = g.spawnEnemy(t, x, z, LUPICI); e.yaw = yawTo(e.pos, h); e.ai.awake = true; g.fx.dust(e.pos.clone(), 1.2, 14, '#e0b878', { up: 2 }); }); g.audio.play('horn');
    const z = this.tavy[(n + 1) % this.tavy.length], k = z.i % 2 ? 1 : -1, y = yawTo(z.pos, { x: cx, z: cz }) + Math.PI / 2 * k; this.placha = z; z.ciel = { x: z.pos.x + Math.sin(y) * 7, z: z.pos.z + Math.cos(y) * 7 }; z.utek = 2.4; g.audio.play('tava', z.pos, 1, 0, 1.2); g.hud.toast('Jedna ťava sa splašila', 'Lupiči!'); g.hud.quest();
  }
  tick(dt) {
    if (!this.tu) return; const g = this.g, S = this.stav, n = this.vodkyna, h = g.hero.pos, ide = this.ide && !g.dialogue.active; let v = 0;
    if (n && ide) {
      if (this.boj && g.cleared(LUPICI)) { S.n = this.boj; this.boj = null; g.hud.quest(); g.save(); }
      let d = dist2(n.pos, h); for (const t of this.tavy) d = Math.min(d, dist2(t.pos, h));
      if (!this.boj && !this.placha && !g.fighting && d < K.caka) { v = K.rychlost; S.s += v * dt; if (S.n < K.prepady.length && S.s > DLZKA * K.prepady[S.n]) { this.prepad(S.n); v = 0; } else if (S.s >= DLZKA) { this.dosli(); v = 0; } }
      else if (d >= K.caka && !this.cakaT) { this.cakaT = true; g.hud.toast('Vráť sa k nej', 'Karavána na teba čaká'); } if (d < K.caka) this.cakaT = false;
    }
    if (n && S.s > 0 && !n.talking && this.vodkyna) { naTrase(S.s, V); if (v > 0) { n.yaw0 = Math.atan2(V.x - n.pos.x, V.z - n.pos.z) || n.yaw0; n.pose = 'ide'; } else n.pose = null; n.pos.x = V.x; n.pos.z = V.z; g.zoneMap.ground(n.pos); } if (n) n.v = v;
    for (const t of this.tavy) {
      if (this.vodkyna && t === this.placha) { t.utek = Math.max(0, (t.utek ?? 0) - dt); t.follow = t.utek > 0 ? (t.kam ??= () => [t.ciel, 0.6]) : (t.stoj ??= () => [t.pos, 1]); t.speed = 4; t.rear = t.utek > 0 ? 0 : 0.12 + 0.1 * Math.sin(g.time * 9); }
      else if (this.vodkyna && S.s < ODSTUP * (t.i + 1)) t.follow = t.stoj ??= () => [t.pos, 1]; /* vyrazia jedna za druhou */
      else if (this.vodkyna) { naTrase(S.s - ODSTUP * (t.i + 1), t.bod); t.speed = 1.6; t.rear = 0; t.follow = t.trasa ??= () => [t.bod, 0.5]; }
      t.eats = !(t.id === 'halva' && this.lezi); t.tick(dt);
    }
  }
  dosli() {
    const g = this.g, n = this.vodkyna; this.vodkyna = null; n.pose = null; n.v = 0; n.col = g.zoneMap.add({ x: n.pos.x, z: n.pos.z, r: 0.45, h: 1.8 });
    for (const t of this.tavy) { t.follow = null; t.rear = 0; t.speed = 0.8; t.home = [...OAZA[t.i], 2.2]; t.goal = { x: OAZA[t.i][0], z: OAZA[t.i][1] }; t.wait = 0; } g.bus.emit('quest:bring', { tag: 'karavana' });
  }
  /** Halva po príchode do oázy leží a čaká na datle. */
  get lezi() { return !this.vodkyna && !!this.tu; }
  view(dt) {
    for (const t of this.tavy) { const lez = t.id === 'halva' && this.lezi && t.v < 0.1 && !t.goal; t.lez = (t.lez ?? 0) + ((lez ? 1 : 0) - (t.lez ?? 0)) * Math.min(1, dt * 2.5); if (lez) { t.wait = 9; t.v = 0; } t.view(dt); if (t.lez > 0.01 && t.group.visible) lahni(t.rig, t.lez, t.group); }
  }
}
const NOHY = [['legFL', 'lowFL', 1], ['legFR', 'lowFR', 1], ['legBL', 'lowBL', -1], ['legBR', 'lowBR', -1]];
/** Ťava si kľakne: nohy zloží pod seba a telo klesne na zem. */
function lahni(r, k, g) { for (const [a, b, s] of NOHY) { if (r.b[a]) r.b[a].rotation.x = -1.25 * k * (s > 0 ? 1 : 0.9); if (r.b[b]) r.b[b].rotation.x = 2.3 * k * s; } g.position.y -= 1.02 * k; }
