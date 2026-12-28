/** Beží v stránke: vojde do každého domu v hre, poobzerá sa kamerou, vyjde von a nájde domy bez vnútra. Zamknuté najprv odomkne. */
export function domy() {
  const g = odotia, zle = [], N = 1 / 30; let n = 0; g.raise('klony_porazene'); g.raise('kompas_dany');
  for (const [z, def] of Object.entries(g.data.zones)) {
    g.setZone(z); for (let i = 0; i < 80 && g.dialogue.active; i++) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance();
    const P = g.hero.pos, r = g.hero.radius, sadni = () => { g.zoneMap.resolve(P, r); g.zoneMap.ground(P); };
    for (const h of g.homes.list) {
      n++; if (h.locked) h.unlock(); P.set(h.outside.x, 0, h.outside.z); sadni(); const posun = Math.hypot(P.x - h.outside.x, P.z - h.outside.z); for (let i = 0; i < 20; i++) h.update(N, P);
      const chod = (to) => { for (let i = 0; i < 120; i++) { const dx = to.x - P.x, dz = to.z - P.z, d = Math.hypot(dx, dz); if (d < 0.35) return true; const v = Math.min(4.5 * N, d); P.x += dx / d * v; P.z += dz / d * v; sadni(); h.update(N, P); } return false; };
      const dnu = chod(h.porch()) && h.inside; let kam = 0; g.homes.now = h; if (dnu) for (let i = 0; i < 8; i++) { const L = P.clone().setY(P.y + 1.5), f = P.clone().set(Math.sin(i * Math.PI / 4), 0.7, Math.cos(i * Math.PI / 4)).normalize(); let t = 0; while (t < 5 && !g.camHit(L, f, t)) t += 0.2; if (t > 0.6) kam++; }
      const von = chod(h.outside) && !h.inside; g.homes.now = null; if (!dnu || !von || kam < 5 || posun > 0.6) zle.push(`${z}/${h.c.id}: dnu ${dnu}, von ${von}, kamera ${kam}/8, pred dverami ${posun.toFixed(1)}`);
    }
    for (const k of g.zone.map.statics) if (k.strecha && !def.homes?.some((h) => Math.hypot(h.pos[0] - k.x, h.pos[1] - k.z) < Math.max(...h.size))) zle.push(`${z}: dom bez vnútra [${k.x}, ${k.z}]`);
  }
  return { n, zle };
}
