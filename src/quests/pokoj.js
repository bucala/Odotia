import zivot from '../data/zivot.json' with { type: 'json' };
import { reached } from '../data/index.js';

/** Údaje živého sveta: šepot, ohne, príhody na cestách, mesto, sirény, pyramída a činy. */
export const Z = zivot;
/** Pokojná chvíľa: nič nebeží, čo by príhoda mohla prerušiť. */
export const pokoj = (g) => g.state === 'play' && !g.fighting && !(g.preteky || g.hero?.vode) && !g.boss && !g.dialogue.active && !g.quests.busy && !g.moving && !g.homes.now && !g.hud.speaking && !g.flags.final && !g.thief.night && !g.wedding.here && !g.yeti.angry && !g.veza.in;
/** Prvá platná replika podľa príbehu a volieb hráča, ktorá ešte nezaznela. */
export const vyber = (L, step, flags, bolo) => L.filter((s) => !bolo.includes(s.id) && reached(step, s.od) && (!s.ked || flags[s.ked]));
/** Voľné miesto okolo hrdinu vo vzdialenosti `r`, prednostne pred ním. Bez neho príhoda počká. */
export function volne(g, r, sirka = 1.6) {
  const h = g.hero, m = g.zoneMap, B = g.zone.def.bounds; for (let i = 0; i < 14; i++) { const a = h.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42, p = { x: h.pos.x + Math.sin(a) * r, z: h.pos.z + Math.cos(a) * r }; if (B.r ? Math.hypot(p.x, p.z) > B.r - 8 : Math.abs(p.x) > (B.x ?? 1e3) - 8 || Math.abs(p.z) > (B.z ?? 1e3) - 8) continue; const y = m.heightAt(p.x, p.z); if (Math.abs(y - h.pos.y) > 3 || y < -0.2) continue; const q = m.resolve({ ...p }, sirka); if (Math.hypot(q.x - p.x, q.z - p.z) > 0.05 || g.portals.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 12) || g.npcs.some((n) => Math.hypot(n.pos.x - p.x, n.pos.z - p.z) < 7)) continue; return { x: p.x, z: p.z, y }; } return null;
}
