/** Kde sa ktorá úloha odohráva a ako ju označiť. Číta iba údaje, nič nekreslí: používa to mapa, minimapa aj značky vo svete. */
import { reached } from '../data/index.js';
import { nextPortal } from '../world/route.js';
import { kraj } from './Quests.js';

/** Všetky miesta úlohy v súradniciach jej kraja. */
export function miesta(zones, q) {
  const o = q.objective, z = zones[o.zone ?? q.zone], xz = (p) => (p ? [[p[0], p[1]]] : []); if (!z) return []; if (o.miesta) return o.miesta; if (o.type === 'waves') return xz(Object.values(z.areas)[0].pos);
  if (o.type === 'reach') return xz(z.areas[o.area]?.pos); if (o.type === 'talk') return xz(z.npcs.find((n) => n.id === o.npc)?.pos);
  if (o.type === 'kill') { const L = o.groups.flatMap((g) => z.groups[g] ?? []); if (!L.length) return xz(z.areas[o.area]?.pos); const [x, y] = L.reduce(([a, b], e) => [a + e[1], b + e[2]], [0, 0]); return [[x / L.length, y / L.length]]; }
  if (o.type === 'escort') return z.props.filter((p) => p.tag === o.tag).map((p) => [p.pos[0], p.pos[1]]);
  if (o.type === 'flag' && o.tag) return z.props.filter((p) => p.tag === o.tag).map((p) => [p.pos[0], p.pos[1]]);
  if (o.type === 'flag') return xz(z.npcs.find((n) => n.until === o.flag || n.raise === o.flag)?.pos ?? (o.flag === 'kompas_dany' ? z.areas.bosorka?.pos : null) ?? Object.entries(z.groups).find(([g]) => o.flag.startsWith(`${g}_`))?.[1][0].slice(1));
  return z.props.filter((p) => p.tag === o.tag).map((p) => [p.pos[0], p.pos[1]]);
}
/** Kraje, ktoré by prezradili záver. Ich úlohy čakajú bez mena pri vchode do podsvetia, kým sa k nim príbeh nedostane. */
export const ZAHALENE = new Set(['ticho', 'svadba', 'rad']);
/** Hlavné úlohy pre mapu: { q, i, stav: 'hotova' | 'teraz' | 'buduca', tajna }. */
export const hlavne = (Q) => Q.data.main.map((q, i) => ({ q, i, stav: i < Q.step ? 'hotova' : q === Q.current ? 'teraz' : 'buduca', tajna: i > Q.step && (ZAHALENE.has(q.zone) || !!q.needs) }));
/** Znak úlohy: rozhovor, boj, zbieranie, použitie, cesta. Kto má hotovo, vracia sa po odmenu. */
export const typ = (q, s) => (s?.state === 'return' ? 'odmena' : q.objective.type);
export const rozrobene = (Q) => Q.data.side.filter((q) => ['active', 'return'].includes(Q.side[q.id]?.state));

export class Ukazovatele {
  constructor(game) { this.g = game; }
  /** Vedľajšia úloha, ktorú si hráč pripol na mape. Skončená sa odopne sama. */
  get pripnuta() { const g = this.g, id = g.life.sleduj; if (!id) return null; const q = g.data.quests.side.find((x) => x.id === id); if (q && ['active', 'return'].includes(g.quests.side[id]?.state)) return q; delete g.life.sleduj; return null; }
  pripni(id) { const g = this.g; if (g.life.sleduj === id) delete g.life.sleduj; else g.life.sleduj = id; g.save(); g.hud.quest(); }
  /** Zostávajúce miesta úlohy: v tomto kraji podľa skutočného stavu, inde podľa údajov. */
  zostava(q) {
    const g = this.g, s = g.quests.side[q.id], o = q.objective; if (s?.state === 'return') return this.zadavatel(q);
    const m = g.ext?.kde(q); if (m) return m;
    if ((o.zone ?? q.zone) === g.zone?.id) { if (o.type === 'collect' || o.type === 'interact') return g.props.filter((p) => p.tag === o.tag && !p.used).map((p) => [p.x, p.z]); if (o.type === 'kill') { const L = g.combat.chars.filter((c) => c.active && o.groups.includes(c.group)); if (L.length) return [[L.reduce((n, c) => n + c.pos.x, 0) / L.length, L.reduce((n, c) => n + c.pos.z, 0) / L.length]]; } if (o.type === 'escort' && s?.free?.length) { const a = g.zone.def.areas[o.area]; return [[a.pos[0], a.pos[1]]]; } if (o.type === 'talk') { const n = g.npcs.find((x) => x.id === o.npc); if (n) return [[n.pos.x, n.pos.z]]; } }
    else if (s && (o.type === 'collect' || o.type === 'interact')) { const z = g.data.zones[q.zone], L = z.props.filter((p, i) => p.tag === o.tag && !g.usedProps[`${q.zone}:${i}`]); if (L.length) return L.map((p) => [p.pos[0], p.pos[1]]); }
    return miesta(g.data.zones, q);
  }
  zadavatel(q) { const g = this.g, n = q.zone === g.zone?.id ? g.npcs.find((x) => x.id === q.giver) : null; if (n) return [[n.pos.x, n.pos.z]]; const d = g.data.zones[q.zone].npcs.find((x) => x.id === q.giver); return d ? [[d.pos[0], d.pos[1]]] : []; }
  /** Kto má pre hrdinu novú úlohu, v ktoromkoľvek kraji. */
  ponuky() { const g = this.g, Q = g.quests; return g.data.quests.side.filter((q) => { if (Q.side[q.id] || !Q.moze(q)) return false; const n = g.data.zones[q.zone].npcs.find((x) => x.id === q.giver); return !!n && reached(Q.step, n.after) && !(n.gone && g.flags[n.gone]) && (!n.when || !!g.flag(n.when)); }); }

  /** Kam ukazuje šípka a lúč. Pripnutá úloha má prednosť pred hlavnou, v inom kraji vedie k prechodu. Do `druh` a `znak` zapíše, čo to je. */
  ciel() {
    const g = this.g, q = this.pripnuta; if (!g.hero) return null; const e = g.thief.target() ?? g.witch.target() ?? g.escort.target(); if (e) return this.co(e, 'vedlajsia', 'ciel');
    if (q) { const h = g.hero.pos, z = kraj(q, g.quests.side[q.id]), t = typ(q, g.quests.side[q.id]); if (z !== g.zone.id) { const p = nextPortal(g.data.zones, g.zone.id, z, (x) => g.isOpen(x)); if (p) return this.co({ x: p.pos[0], z: p.pos[1], h: 4.5, beam: 1 }, 'vedlajsia', 'prechod'); } else { let b = null, d = 1e9; for (const [x, y] of this.zostava(q)) { const k = Math.hypot(x - h.x, y - h.z); if (k < d) { d = k; b = [x, y]; } } if (b) return this.co({ x: b[0], z: b[1], h: 2.5, beam: 1 }, 'vedlajsia', t); } }
    const c = g.quests.current, t = g.findTarget(); if (!t) return null; if (!c) return this.co(t, 'hlavna', 'ciel'); if (c.zone === g.zone.id) return this.co(t, 'hlavna', c.objective.type); const v = g.asideTarget(); return v ? this.co(t, 'vedlajsia', typ(g.quests.activeSide[0], g.quests.side[g.quests.activeSide[0].id])) : this.co(t, 'hlavna', 'prechod');
  }
  co(t, druh, znak) { this.druh = druh; this.znak = znak; return t; }
}
