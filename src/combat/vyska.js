import { damp } from '../core/math.js';

/** Skok a let hrdinu. Lieta sa, iba kým hráč drží tlačidlo letu; po pustení hrdina aj drak klesá na rozprestretých krídlach. Zem, strechy a nábytok nájde `map.floorAt`, strop oblasti `map.strop`. */
export const VYSKA = { gravitacia: 17, skok: 6.4, let: 5.4, start: 12, spotreba: 6, klz: -3.2, strop: 14 };

/** Stlačenie skoku: zo zeme odraz, vo vzduchu vzlet. Lieta drak a kto má na sebe holubiu zbroj. */
export function skoc(c, w) {
  if (!c.active || c.up || c.stunT > 0 || c.ai.zakaz || c.vode || (c.air && c.bezSil)) return false;
  if (c.hover) { if (c.fly) return false; c.air = c.fly = true; c.vup = 3; w.fx.sound('kridla', c.pos); return true; }
  if (!c.air) { c.air = true; c.fly = false; c.vup = VYSKA.skok; w.fx.sound('skok', c.pos); return true; }
  if (!c.wings || c.fly) return false;
  if (c.mana < VYSKA.start) { w.fx.text(c, 'Málo sily na let', 'info'); return false; }
  c.fly = true; c.vup = 4.2; w.fx.sound('kridla', c.pos); w.fx.burst(c.pos, '#eef2ff', 14, { up: 2 }); return true;
}

/** Zvislý pohyb. `y` je výška nôh pred krokom; vodorovný pohyb už prebehol. */
export function stupaj(c, dt, w, y) {
  const m = w.map, p = c.pos, dno = m.floorAt(p, y), nad = m.hladina ? m.hladina(p.x, p.z) - (c.ponor ?? 1.4) : -99, zem = Math.max(dno, nad), plava = nad > dno + 0.02; if (!plava || c.air) c.vode = false;
  if (!c.air) { if (y - zem < 0.55 || !c.active) { p.y = zem; c.vode = plava; return; } c.air = true; c.fly = !!c.hover; c.vup = 0; }
  if (c.fly && (!c.active || c.bezSil)) c.fly = false;
  if (c.fly) {
    const maha = c.hore && (c.hover || c.mana > 0); if (!c.hover) { if (maha) c.mana = Math.max(0, c.mana - VYSKA.spotreba * dt); c.restT = Math.max(c.restT ?? 0, 0.3); }
    c.vup = damp(c.vup, maha ? VYSKA.let : c.dole ? -VYSKA.let * 1.4 : VYSKA.klz, !maha && c.vup > 0 ? 16 : 5, dt); c.flapT = (c.flapT ?? 0) - dt; if (maha && c.flapT < 0) { c.flapT = c.hover ? 1.15 : 0.62; w.fx.sound('kridla', p); }
  } else c.vup -= VYSKA.gravitacia * dt;
  p.y = y + c.vup * dt; const strop = Math.max(m.heightAt(p.x, p.z), m.hladina ? m.hladina(p.x, p.z) : -99) + (m.strop?.(p) ?? VYSKA.strop); if (p.y > strop) { p.y = Math.max(strop, y - 6 * dt); c.vup = Math.min(0, c.vup); }
  if (p.y > zem || (c.fly && c.vup > 0)) { if (p.y < zem) p.y = zem; return; }
  p.y = zem; if (plava) { w.fx.sound('step_voda', p); w.fx.burst(p.clone().setY(nad + 1.5), '#d8f0f4', 22, { up: 4, speed: 3 }); c.vode = true; } else if (!c.hover && c.vup < -3) { w.fx.sound('dopad', p); if (c.vup < -7) w.fx.burst(p, '#c8b8a0', 8, { up: 1.5, speed: 2 }); } c.air = c.fly = false; c.vup = 0;
}

/** Výška nôh nad tým, čo je pod postavou. */
export const nadZemou = (c, m) => (c.air ? c.pos.y - m.heightAt(c.pos.x, c.pos.z) : 0);
/** Spodok a vrch tela vo svete, aj pri drakovi a pri postave na metle. */
export const spodok = (c) => c.pos.y + (c.hover ? 1.2 * c.scale : c.def.lift ?? 0);
export const vrch = (c) => spodok(c) + (c.hover ? 4.4 * c.scale : c.height * 1.2);
/** O koľko metrov bod `y` míňa telo hore alebo dole. */
export const minie = (c, y) => { const a = spodok(c), b = vrch(c); return y < a ? a - y : y > b ? y - b : 0; };
