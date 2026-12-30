import { dist2, yawTo } from '../core/math.js';
import { Z } from './pokoj.js';

const T = Z.pestre, KOTUL = 'sudy', VIETOR = new Set(['listy_dejin', 'g_listy']), HLIADKA = 'vyhlasky', OHEN = 'ohniska', VLCI = 'ohen_vlci', STRAZ = 'vyhlasky_straz';
/** Zbieranie s nápadom: sudy sa kotúľajú preč, listy berie vietor, vyhlášky stráži hliadka a k ohňu prídu vlci. Ciele úloh ostali rovnaké. */
export class Pestre {
  constructor(game) { this.g = game; this.pohyb = []; }
  bind(b) { b.on('prop:used', ({ prop }) => { if (prop.tag === OHEN) this.vlci(prop); }); b.on('side:start', ({ quest }) => { if (quest.objective.tag === HLIADKA) this.stoji = false; }); }
  clear() { this.pohyb = []; this.stoji = false; this.caka = false; }
  raz(id, l) { const g = this.g; if (g.flags[`pestre_${id}`]) return; g.raise(`pestre_${id}`); g.tell('bark', l); }
  vlci(p) { const g = this.g; if (g.zone.id !== 'mraz') return; this.raz('vlci', T.vlci); for (let i = 0; i < 3; i++) { const a = g.hero.yaw + 2.2 + i * 0.9, e = g.spawnEnemy('vlk', p.x + Math.sin(a) * 13, p.z + Math.cos(a) * 13, VLCI); e.ai.awake = true; } this.caka = true; }
  tick(dt) {
    const g = this.g, h = g.hero.pos; if (this.caka && g.cleared(VLCI)) { this.caka = false; g.hud.toast(T.ubranene[1], T.ubranene[0]); }
    for (let i = this.pohyb.length; i--;) this.posun(this.pohyb[i], dt, i); if (g.zone.id !== 'mesto' && g.zone.id !== 'les') return;
    for (const p of g.props) {
      if (p.used || p.ide || !g.propNeeded(p.tag)) continue; if (p.tag === KOTUL || VIETOR.has(p.tag)) { if ((p.skoky ?? 0) >= (p.tag === KOTUL ? 1 : 2) || dist2(h, p) > 4.4) continue; this.ujdi(p); } else if (p.tag === HLIADKA && !this.stoji && dist2(h, p) < 42) this.hliadka();
    }
  }
  /** Hľadá smer od hrdinu, kde predmet nenarazí. Keď taký nie je, ostane ležať. */
  ujdi(p) {
    const g = this.g, sud = p.tag === KOTUL, D = sud ? 9 : 7; p.skoky = (p.skoky ?? 0) + 1; for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const a = yawTo(g.hero.pos, p) + o; if (g.zoneMap.blocked(p, a, D + 1, 0.6)) continue; const x = p.x + Math.sin(a) * D, z = p.z + Math.cos(a) * D, y = g.zoneMap.heightAt(x, z); if (Math.abs(y - p.group.position.y) > 2) continue; p.ide = { a, d: D, v: sud ? 5.5 : 4.5, sud, t: 0 }; this.pohyb.push(p); this.raz(sud ? 'sudy' : 'listy', sud ? T.sudy : T.listy); g.audio.play(sud ? 'step_drevo' : 'page', p, 0.9); return; }
  }
  posun(p, dt, i) {
    const m = p.ide, g = this.g; if (p.used) { p.ide = null; this.pohyb.splice(i, 1); return; } const s = Math.min(m.d, m.v * Math.min(1, m.d / 2 + 0.25) * dt); m.d -= s; m.t += dt; p.x += Math.sin(m.a) * s; p.z += Math.cos(m.a) * s; const y = g.zoneMap.heightAt(p.x, p.z), G = p.group; G.position.set(p.x, y + Math.sin(Math.min(1, m.d / 5) * Math.PI) * 0.9, p.z); if (m.sud) { const f = (m.f = (m.f ?? 0) - s / 0.35), Y = m.a + 1.571; G.rotation.order = 'YXZ'; G.rotation.y = Y; G.rotation.z = f; G.position.set(p.x + Math.sin(f) * 0.32 * Math.cos(Y), y + 0.33 - Math.cos(f) * 0.32, p.z - Math.sin(f) * 0.32 * Math.sin(Y)); } else G.rotation.y += dt * 5;
    if (m.d <= 0.02) { p.ide = null; this.pohyb.splice(i, 1); }
  }
  /** Dvaja vojaci pri vyhláškach. Kto sa zakradne, neviditeľný alebo zo strany, boju sa vyhne. */
  hliadka() { const g = this.g, L = g.props.filter((p) => p.tag === HLIADKA && !p.used).slice(0, 2); this.stoji = true; for (const p of L) { const a = yawTo(g.hero.pos, p), e = g.spawnEnemy('vojak', p.x + Math.sin(a) * 5, p.z + Math.cos(a) * 5, STRAZ); e.yaw = e.vy = a; e.ai.awake = false; } this.raz('hliadka', T.hliadka); }
}
