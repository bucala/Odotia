import { surfaceAt } from './surface.js';

const KROK = 2, OKOLIE = 25, STROMOV = 20;
/** Všetky stromy kraja aj s palmami. Kraj ich nesie na sieťach, ktoré z nich postavil. */
export const stromyKraja = (zona) => (zona.meshes ?? []).flatMap((m) => m.userData?.stromy ?? []);
/** Je v okruhu 25 metrov aspoň 20 stromov? */
export function medziStromami(stromy, x, z, kolko = STROMOV) { let n = 0; for (const s of stromy) if ((s[0] - x) ** 2 + (s[2] - z) ** 2 <= OKOLIE * OKOLIE && ++n >= kolko) return true; return false; }

/** Miesta, kam sa dá od hrdinu dôjsť pešo, v mriežke po dvoch metroch. */
export const dostupne = (map, od, r) => { const G = dostupneKroky(map, od, r); let k; do k = G.next(); while (!k.done); return k.value; };
/** To isté po kúskoch, aby hľadanie v celom kraji nezdržalo jednu snímku. */
export function* dostupneKroky(map, od, r = 0.8) {
  const videl = new Set(['0,0']), rad = [[0, 0]], out = [], p = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < rad.length && i < 9000; i++) {
    if (i % 150 === 149) yield;
    const [a, b] = rad[i]; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const A = a + u, B = b + v, k = `${A},${B}`; if (videl.has(k)) continue; videl.add(k); const x = od.x + A * KROK, z = od.z + B * KROK; p.x = x; p.z = z; map.resolve(p, r); if (Math.hypot(p.x - x, p.z - z) > 0.05) continue;
      if (Math.abs(map.heightAt(x, z) - map.heightAt(od.x + a * KROK, od.z + b * KROK)) > 2.4) continue; rad.push([A, B]); out.push([x, z]);
    }
  } return out;
}
/** Náhodné miesto pre jednorožca, alebo null. V lese stačí, že sa tam dá stáť; inde musí byť medzi stromami. */
export function miestoVPrirode({ id, zona, map, hrdina, les, brany = [], ludia = [], domy = [], body }, rnd = Math.random) {
  const stromy = les ? null : stromyKraja(zona); if (stromy && stromy.length < STROMOV) return null; const L = body ?? dostupne(map, hrdina);
  for (let n = 0; n < 160 && L.length; n++) {
    const i = Math.floor(rnd() * L.length), [x, z] = L[i]; L[i] = L.at(-1); L.pop(); const od = (q, d) => Math.hypot(q[0] - x, q[1] - z) > d;
    if ((!map.bounds?.spoj || Math.hypot(x, z) < map.bounds.r) && od([hrdina.x, hrdina.z], 18) && brany.every((q) => od(q, 14)) && ludia.every((q) => od(q, 6)) && domy.every((d) => od(d.pos, Math.max(...d.size) / 2 + 3)) && surfaceAt(id, x, z, { height: map.heightAt(x, z) }) !== 'voda' && (!stromy || medziStromami(stromy, x, z))) return [x, z];
  } return null;
}
