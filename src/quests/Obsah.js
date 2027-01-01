import { reached } from '../data/index.js';
import { makeBarrier, makeProp } from '../world/props.js';
import { Birds } from '../world/birds.js';
import { portal } from '../render/portaly.js';
import { spoj } from '../world/svet.js';

/** Všetko, čo v kraji žije: obyvatelia, poklady, predmety, prechody a nepriatelia. Pri vstupe cez oponu prebehne naraz, v otvorenom svete po častiach medzi snímkami (každé `yield` je miesto na prestávku). */
export function* obsah(g, id) {
  const z = g.zone, def = z.def;
  if (!g.flags.bazo_hotovo) delete g.flags.bazo_boj; g.escort.prepare(); yield; for (const n of g.zone.def.npcs) { g.addNpcs([n]); yield; } g.wedding.enter(); yield* g.treasure.po(id); yield; yield* g.homes.po(); yield; g.hrac.enter(); g.veza.enter(); yield; g.yeti.enter(id); yield; yield* g.witch.po(id); yield; g.thief.gather(id); g.traders.enter(id); yield; g.band.enter(id); g.beggar.enter(id); yield; yield* g.taj.po(id); yield* g.ext.po(id); g.thief.enter(id); g.unicorn.enter(id); yield; yield* g.farm.po(id); g.wild.enter(id); yield; g.horse.enter(id); yield;
  for (const [i, d] of def.props.entries()) { const p = makeProp(d, z.map, g.scene, z.lights); p.key = `${id}:${i}`; if (g.propDone(d.tag, d.who) || (g.usedProps[p.key] && !g.pending(d.tag))) p.use(true); g.props.push(p); yield; } for (const d of def.barriers ?? []) if (!reached(g.quests.step, d.after)) g.barriers.push(makeBarrier(d, z.map, g.scene));
  for (const d of def.portals) { const volny = !!spoj(id, d.to), m = portal(g, d, z, id, volny); g.scene.add(m); g.portals.push({ ...d, mesh: m, x: d.pos[0], z: d.pos[1], volny }); yield; }
  g.hud.bakeMap(id); g.hud.area(def.name); g.areaNow = new Set(); for (const [t, x, zz] of def.ambient) if (t !== 'ropusiak' || !g.flags.bazo_hotovo) { g.spawnEnemy(t, x, zz); yield; } for (const q of g.quests.data.side) { const s = g.quests.side[q.id]; if (q.zone === id && s?.state === 'active') { s.n = 0; if (q.objective.guards) for (const x of q.objective.groups) { g.spawnGroup(x); yield; }; if (q.objective.type === 'kill' || q.objective.clear) for (const x of q.objective.groups) { g.spawnGroup(x); yield; }; } }
  g.escort.enter(); yield* Birds.priprav(id); if (Birds.at(id)) g.birds = new Birds(g.scene, g, id);
}
