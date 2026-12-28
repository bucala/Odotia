import { dist2, yawTo } from '../core/math.js';
import { nadZemou } from './vyska.js';

/**
 * Spoločný plán nepriateľov. Pol sekundy platí jedno rozhodnutie: kto práve útočí, kto obkľučuje a kto sa kryje.
 * `def.taktika`: "clovek" (vlny, kamene, ústup, úkroky), "strelec" (kryje sa za prekážky), "zver" (iba obkľučuje).
 */
export const PLAN = { krok: 0.5, vlna: 6, oddych: 3.2, kruh: 5.6, kryt: 11, ustup: 0.3, kamen: { look: 'rock', color: '#a89880', speed: 17, range: 24, damage: 7, size: 0.5, knock: 0.6, type: 'projectile' } };
/** Koľkí smú naraz dorážať na jeden cieľ. */
export const naraz = (skill) => 2 + Math.round(skill * 2);
const zblizka = (e) => e.def.taktika && !e.def.keepDistance && !e.form;

export function rozdel(w) {
  w.planT = w.time + PLAN.krok; const by = new Map();
  for (const e of w.chars) if (e.team === 'enemy' && e.active && e.ai.awake && zblizka(e) && e.ai.target?.active) { const l = by.get(e.ai.target); if (l) l.push(e); else by.set(e.ai.target, [e]); }
  for (const [t, L] of by) {
    const max = naraz(L[0].mods.skill), cakaju = L.length > max;
    for (const e of L) { const A = e.ai; if (A.utok && cakaju && w.time - A.odkedy > PLAN.vlna) { A.utok = false; A.oddych = w.time + PLAN.oddych; } if (A.ustup > w.time) A.utok = false; }
    let n = L.filter((e) => e.ai.utok).length; const volni = L.filter((e) => !e.ai.utok && !(e.ai.ustup > w.time) && !(cakaju && e.ai.oddych > w.time)).sort((a, b) => dist2(a.pos, t.pos) - dist2(b.pos, t.pos));
    for (const e of volni) { if (n >= max) break; e.ai.utok = true; e.ai.odkedy = w.time; n++; }
    // čakajúci sa rozostúpia po kruhu; každý dostane miesto najbližšie k tomu, kde už stojí
    const kruh = L.filter((e) => !e.ai.utok).sort((a, b) => yawTo(t.pos, a.pos) - yawTo(t.pos, b.pos)), k = kruh.length; if (k) { const a0 = yawTo(t.pos, kruh[0].pos); kruh.forEach((e, i) => { e.ai.uhol = a0 + (i / k) * Math.PI * 2 + w.time * 0.12; }); }
  }
}

/** Najbližšia prekážka, za ktorú sa dá schovať pred cieľom. Vráti miesto za ňou. */
export function kryt(c, t, w) {
  let best = null, s = Infinity; const m = w.map, seen = kryt.seen ??= new Set(); seen.clear();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of m.near(c.pos.x + i * 8, c.pos.z + j * 8)) {
    if (seen.has(o) || o.h < 1.5 || (o.r ?? Math.max(o.hx, o.hz)) > 2.6) continue; seen.add(o); const d = dist2(o, c.pos), D = dist2(o, t.pos); if (d > PLAN.kryt || D < 5 || D > 22) continue;
    const g = yawTo(t.pos, o), R = (o.r ?? Math.hypot(o.hx, o.hz)) + c.radius + 0.35, x = o.x + Math.sin(g) * R, z = o.z + Math.cos(g) * R; if (d >= s) continue; const q = { x, y: m.heightAt(x, z) + 1, z }; if (m.solidAt(q)) continue; s = d; best = { x, z };
  }
  return best;
}

const kamen = (c, t, w) => { const A = c.ai; if ((A.kamenT ?? 0) > w.time || dist2(c.pos, t.pos) > 20 || w.map.rayBlocked(c.pos, t.pos)) return; A.kamenT = w.time + 3.4 + w.random() * 3 - c.mods.skill; c.yaw = yawTo(c.pos, t.pos); c.playAnim('throw', 0.8, 0.35); c.lockT = 0.75; c.after(0.35, () => { w.strela(c, PLAN.kamen, t); w.fx.sound('throw', c.pos); }); };

/** Príkaz pre jedného nepriateľa: `null` je bežný boj, `{ go, v }` presun, `{ stoj }` krytie. */
export function rozkaz(c, t, d, w) {
  const T = c.def.taktika, A = c.ai; if (!T || c.form) return null; if (!(w.planT > w.time)) rozdel(w); const s = c.mods.skill, vo = t === w.hero && nadZemou(t, w.map) > 2.4;
  // úkrok pred mierením hrdinu
  if (T !== 'zver' && w.hero && w.hero.mieri === c && w.hero.anim && w.hero.anim.t < 0.12 && dist2(c.pos, w.hero.pos) > 4 && !((A.ukrokT ?? 0) > w.time)) { A.ukrokT = w.time + 3.5; if (w.random() < 0.12 + s * 0.4) { const g = yawTo(c.pos, w.hero.pos) + (w.random() < 0.5 ? 1 : -1) * Math.PI / 2; if (!w.map.blocked(c.pos, g, 2.2, c.radius, c.team)) { c.dash = { dir: c.pos.clone().set(Math.sin(g), 0, Math.cos(g)), speed: 8.5, t: 0.26 }; return { stoj: true }; } } }
  // zranený sa raz stiahne ku krytu alebo za spojencov
  if (T !== 'zver' && !A.bolUstup && c.hp < c.maxHp * PLAN.ustup && w.random() < 0.3 + s) { A.bolUstup = true; if (w.chars.some((o) => o !== c && o.team === c.team && o.active && dist2(o.pos, c.pos) < 14)) { A.ustup = w.time + 3; const k = kryt(c, t, w), g = yawTo(t.pos, c.pos); A.utek = k ?? { x: c.pos.x + Math.sin(g) * 8, z: c.pos.z + Math.cos(g) * 8 }; } }
  if (A.ustup > w.time) return { go: A.utek, v: 1.1, stop: 0.6 };
  if (T === 'strelec') {
    if (A.skryT > w.time && A.skrysa) return { go: A.skrysa, v: 0.95, stop: 0.35, tvar: true };
    if (A.vystrelil) { A.vystrelil = false; if (w.random() < 0.45 + s * 0.4 && (A.skrysa = kryt(c, t, w))) A.skryT = w.time + 1.5 + w.random() * 1.1; }
    return null;
  }
  if (vo) { if (T === 'clovek') kamen(c, t, w); const g = A.uhol ?? c.uid; return { go: { x: t.pos.x + Math.sin(g + w.time * 0.2) * 7.5, z: t.pos.z + Math.cos(g + w.time * 0.2) * 7.5 }, v: 0.8, stop: 0.8, tvar: true }; }
  if (A.utok || A.utok === undefined) return null;
  if (T === 'clovek' && d > 3.4) kamen(c, t, w); const R = PLAN.kruh + (c.uid % 3) * 0.7, g = A.uhol ?? 0; return { go: { x: t.pos.x + Math.sin(g) * R, z: t.pos.z + Math.cos(g) * R }, v: 0.62, stop: 0.7, tvar: true };
}
