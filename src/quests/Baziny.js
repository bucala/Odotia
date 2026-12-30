import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import { LAVKA, opravLavku } from '../world/lavka.js';
import { Critter } from './Critter.js';

const ZBOR = 'b_zbor', ZUB = 'b_zub', LAV = 'b_lavka', PRISTAV = { x: 2, z: 64 }, SPEVACI = [[-1.6, 66.4], [0.4, 67.4], [2.4, 66.6]], TON = [0.8, 1, 1.26], D = new THREE.Vector3();
const beh = (h) => !!h.ride || !!h.fly || (h.speedNow ?? 0) > h.def.stats.speed * 1.2;
/** Tri úlohy bažín: stratení speváci žabieho zboru, zub bahniaka Hlba a lávka ku Rosničkinej kuchyni. */
export class Baziny {
  constructor(game) { this.g = game; this.zaby = []; }
  stav(id) { return this.g.quests.side[id]?.state; }
  uloha(id) { return this.g.data.quests.side.find((q) => q.id === id); }
  /** Poradie žiab, ktoré už sú v prístave. Ostane uložené, aj keď hrdina z bažín odíde. */
  get doma() { return (this.g.life.zbor ??= []); }
  get dosky() { const g = this.g; let n = 0; for (const [i, p] of g.data.zones.baziny.props.entries()) if (p.tag === 'dosky' && g.usedProps[`baziny:${i}`]) n++; return n; }

  enter(id) { this.tu = id === 'baziny'; if (!this.tu) return; this.nove = true; this.spev = 6; if (this.g.flags.lavka_hotova) this.postav(); this.zbor(); }
  clear() { for (const z of this.zaby) z.dispose(); this.zaby = []; if (this.most) { this.g.scene.remove(this.most); this.most.traverse((o) => o.geometry?.dispose()); this.most = null; } this.tu = false; }
  bind(b) {
    b.on('side:start', ({ quest }) => { if (!this.tu) return; if (quest.id === ZBOR) this.zbor(); if (quest.id === LAV) this.pocitaj(); });
    b.on('prop:used', ({ prop }) => { if (prop.tag === 'kopy') this.hrab(prop); else if (prop.tag === 'dosky') { this.pocitaj(); this.g.hud.quest(); this.g.save(); } });
  }
  pocitaj() { const g = this.g, z = g.quests.side[ZBOR], l = g.quests.side[LAV]; if (z?.state === 'active') z.n = this.doma.length; if (l?.state === 'active') l.n = this.dosky; }

  popis(id) { return id === LAV && this.stav(LAV) === 'active' && this.dosky >= 3 ? 'Oprav lávku ku kuchyni' : null; }
  kamUlohy(q) {
    if (this.stav(q.id) !== 'active') return null; if (q.id === LAV) return this.dosky >= 3 ? [LAVKA.od, LAVKA.do] : null;
    if (q.id !== ZBOR) return null; if (!this.zaby.length) return q.objective.miesta.filter((_, i) => !this.doma.includes(i)); if (this.zaby.some((z) => z.ide)) return [[PRISTAV.x, PRISTAV.z]]; return this.zaby.filter((z) => !z.doma).map((z) => [z.pos.x, z.pos.z]);
  }

  // ---- zbor -----------------------------------------------------------------
  zbor() {
    const s = this.stav(ZBOR); if (!s || this.zaby.length) return; const g = this.g;
    for (const [i, m] of this.uloha(ZBOR).objective.miesta.entries()) { const doma = s !== 'active' || this.doma.includes(i), at = doma ? SPEVACI[i] : m; this.zaby.push(Object.assign(new Critter(g, { model: 'zabka', id: `zabka${i}`, at, home: [...at, doma ? 0.4 : 1.6], speed: 1.3, run: 9, radius: 0.3, push: 0.3, scale: 0.5 + i * 0.05, far: 80, keep: true, eats: false }), { i, doma })); }
  }
  chod(z, ide) { z.ide = ide; z.follow = ide ? () => [this.g.hero.pos, 1.7 + z.i * 0.9] : null; z.goal = null; z.wait = 1; }
  zaba(z, dt) {
    const g = this.g, h = g.hero, d = dist2(z.pos, h.pos); if (z.doma) return;
    if (z.ide) {
      z.boj = beh(h) ? (z.boj ?? 0) + dt : 0; if (z.boj > 0.35 || d > 15) { this.chod(z, false); z.boji = 1.2; z.home = [z.pos.x, z.pos.z, 1]; g.audio.play('kvak', z.pos, 0.9, 0, TON[z.i] * 1.2); if (!this.rada) { this.rada = true; g.hud.toast('Choď k nej a pomaly', 'Žaba sa zľakla behu'); } return; }
      if (d > 6 && z.stuck > 0.8) { z.pos.x += (h.pos.x - z.pos.x) * 0.45; z.pos.z += (h.pos.z - z.pos.z) * 0.45; z.stuck = 0; g.fx.burst(z.pos.clone(), '#8ad070', 10, { up: 3 }); }
      if (dist2(z.pos, PRISTAV) < 7.5) this.dosla(z); return;
    }
    if ((z.boji = Math.max(0, (z.boji ?? 0) - dt)) > 0 || beh(h) || d > 3.6) return; this.chod(z, true); z.boj = 0; g.audio.play('kvak', z.pos, 1, 0, TON[z.i]); g.fx.burst(z.pos.clone().setY(z.pos.y + 0.8), '#c8f090', 12, { up: 2 });
  }
  dosla(z) { const g = this.g, [x, q] = SPEVACI[z.i]; z.doma = true; z.ide = false; z.home = [x, q, 0.4]; z.follow = () => [D.set(x, 0, q), 0.5]; if (!this.doma.includes(z.i)) this.doma.push(z.i); g.audio.play('pickup'); this.spev = 0.4; { const q = g.quests.side[ZBOR]; if (q?.state === 'active') q.n = this.doma.length - 1; } g.bus.emit('quest:bring', { tag: 'zbor' }); this.pocitaj(); g.hud.quest(); g.save(); }
  /** Kto je v prístave, ten spieva: jeden hlas, dva hlasy, zbor. */
  spievaj(dt) { if ((this.spev -= dt) > 0) return; const g = this.g, L = this.zaby.filter((z) => z.doma); this.spev = 0.55; if (!L.length || dist2(g.hero.pos, PRISTAV) > 26 || g.dialogue.active) { this.spev = 2; return; } this.takt = ((this.takt ?? 0) + 1) % 8; if (this.takt > 4) return; const z = L[this.takt % L.length]; g.audio.play('kvak', z.pos, 0.35, 0, TON[z.i] * (this.takt === 4 ? 0.75 : 1)); }

  // ---- zub a lávka ----------------------------------------------------------
  hrab(p) {
    const g = this.g, K = g.props.filter((x) => x.tag === 'kopy'), i = K.indexOf(p); g.life.zub ??= Math.floor(Math.random() * 3); g.audio.play('step_blato', g.hero.pos, 1.4); g.fx.dust(D.set(p.x, g.zoneMap.heightAt(p.x, p.z) + 0.5, p.z), 1.4, 22, '#6a4e30', { up: 2.2 });
    if (i === g.life.zub || K.every((x) => x.used)) { g.hud.toast('Obrovský, žltý a celkom zdravý', 'Hlbov zub'); g.raise('zub_mas'); g.hud.quest(); g.save(); return; }
    const c = g.spawnEnemy('ropusiak', p.x + 1.4, p.z + 1.2); c.ai.awake = true; g.hud.toast('Bola to jeho posteľ', 'Vyrušený ropušiak'); g.save();
  }
  near(t) {
    const g = this.g; if (!this.tu || this.stav(LAV) !== 'active' || g.flags.lavka_hotova || this.dosky < 3 || g.fighting) return; const h = g.hero.pos; for (const [x, z] of [LAVKA.od, LAVKA.do]) { const d = Math.hypot(h.x - x, h.z - z); if (d < 3.6) t(d * 0.3, { label: 'Opraviť lávku', go: () => this.oprav() }); }
  }
  postav() { const m = opravLavku(this.g.zoneMap, this.g.scene); if (m) this.most = m.g; return m; }
  oprav() { const g = this.g, m = this.postav(); if (!m) return; for (let i = 0; i < 4; i++) setTimeout(() => g.audio.play('hammer', g.hero.pos, 1, 0, 0.9 + i * 0.06), i * 260); g.fx.dust(m.stred.clone(), 3, 30, '#d0b080', { up: 2 }); g.hud.toast('Skratka medzi prístavom a kuchyňou', 'Lávka je opravená'); g.raise('lavka_hotova'); g.hud.quest(); g.save(); }

  tick(dt) {
    if (!this.tu) return; if (this.nove) { this.nove = false; for (const p of this.g.props) if ((p.tag === 'dosky' || p.tag === 'kopy') && !p.used && this.g.usedProps[p.key]) p.use(true); this.pocitaj(); this.g.hud.quest(); } // postup oblasť vynuluje až po tomto súbore
    const st = this.stav(ZBOR); for (const z of this.zaby) { if (st === 'active') this.zaba(z, dt); z.tick(dt); if (z.ide || z.v > 0.4) { z.skok = (z.skok ?? z.i) + dt * 7; } else z.skok = 0; } this.spievaj(dt);
  }
  view(dt) { if (this.tu) for (const z of this.zaby) { z.view(dt); if (z.skok) z.group.position.y += Math.abs(Math.sin(z.skok)) * 0.32; } }
}
