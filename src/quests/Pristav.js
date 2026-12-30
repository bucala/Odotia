import dalej from '../data/dalej.json' with { type: 'json' };
import { nextPortal } from '../world/route.js';

const E = dalej.epilog;
/** Hra po príbehu: prístav, maják, pašeráci a nepovinné ciele, keď sa hlavný príbeh skončil. */
export class Pristav {
  constructor(game) { this.g = game; }
  bind(b) { b.on('flag:set', ({ flag }) => { const g = this.g; if (flag === 'majak_svieti') this.svetlo(); if (flag === 'oliver_tu') { g.addNpcs(); this.duch(); } if (flag === 'oliver_hotovo') g.save(); g.hud.quest(); }); b.on('side:start', ({ quest }) => { if (quest.id === 'p_pasaci') this.pomoc(); }); for (const e of ['side:done', 'side:start']) b.on(e, () => this.g.hud.quest()); }
  get tu() { return this.g.zone?.id === 'pristav'; }
  enter() { const g = this.g; if (!this.tu) return; this.svetlo(); this.duch(); if (g.quests.side.p_pasaci?.state === 'active') this.pomoc(); if (!g.flags.pristav_uvod) { g.raise('pristav_uvod'); for (const l of E.uvod) g.tell('bark', l); } }
  svetlo() { for (const m of this.g.zone?.majak ?? []) m.visible = !!this.g.flags.majak_svieti; }
  duch() { const r = this.g.npcs.find((n) => n.id === 'oliver')?.rig; if (!r?.ghost) return; r.ghost(true); const u = r.material.userData.u; u.uFade.value = 0.42; u.uFlash.value.set('#2c5a78'); }
  /** Pri móle sa ukáže, koho si hrdina cestou získal a koho odohnal. */
  pomoc() { const g = this.g, f = g.flags, N = g.ext.nasledky; if (f.vargo_zije) N.spojenec('vargo'); else if (f.vargo_mrtvy) g.spawnGroup('pasaci_vargo'); if (f.morvan_zije) N.spojenec('morvan'); else if (f.morvan_vyhnany) g.spawnGroup('pasaci_morvan'); if (f.radko_pusteny) N.spojenec('radko'); }
  view(dt) { const m = this.tu && this.g.zone.majak?.[0]; if (m?.visible) this.g.ext.sireny.mieri(m) || (m.rotation.x = 0, m.rotation.y += dt * 0.55); }
  /** Najbližší nesplnený krok; vedľajšia úloha, ktorá práve beží, má vlastný riadok. */
  krok() { const g = this.g, Q = g.quests; if (!g.life.epilog) return null; return E.kroky.find((k) => (k.priznak ? !g.flags[k.priznak] : !['done', 'active', 'return'].includes(Q.side[k.flag]?.state))) ?? null; }
  bezi() { return this.g.quests.data.side.find((q) => q.zone === 'pristav' && ['active', 'return'].includes(this.g.quests.side[q.id]?.state)); }
  text() { const g = this.g, b = this.bezi(), k = this.krok(); if (b) return [b.title, g.quests.side[b.id].state === 'return' ? `Vráť sa po odmenu: ${g.nameOf(b.giver)}` : b.objective.text, g.data.zones.pristav.name]; return k ? [k.titul, k.text, g.data.zones.pristav.name] : E.koniec; }
  /** Kam ukazuje lúč, keď už niet hlavnej úlohy. */
  ciel() {
    const g = this.g, k = this.krok(), b = this.bezi(); if (!k && !b) return g.asideTarget(); if (!this.tu) { const p = nextPortal(g.data.zones, g.zone.id, 'pristav', (x) => g.isOpen(x)); return g.asideTarget() ?? (p ? { x: p.pos[0], z: p.pos[1], h: 4.5, beam: 1 } : null); }
    if (b) { if (g.quests.side[b.id].state === 'active' && b.objective.type === 'kill') { let n = null, d = 1e9; for (const c of g.combat.chars) if (c.active && b.objective.groups.includes(c.group)) { const q = Math.hypot(c.pos.x - g.hero.pos.x, c.pos.z - g.hero.pos.z); if (q < d) { d = q; n = c; } } return n && { x: n.pos.x, z: n.pos.z, h: 3, beam: 1 }; } return g.asideTarget(); }
    const n = g.npcs.find((x) => x.id === k.npc); return n ? { x: n.pos.x, z: n.pos.z, h: 2.5, beam: 1 } : null;
  }
}
