import { H, zivaAdresa } from './hra.js';

/** Rozpracovaný návrh ladenia. Ukladá sa v tomto prehliadači pod vlastným menom a hráčom hry sa neukáže, kým sa nevydá. */
const KDE = 'odotia-admin-navrh', NIC = { verzia: 1 }; let spat = [], vpred = [];
export const N = { L: citaj() ?? structuredClone(NIC), ziva: structuredClone(NIC), zmena: new Set() };
function citaj() { try { const v = JSON.parse(localStorage.getItem(KDE)); return v && typeof v === 'object' ? v : null; } catch { return null; } }
export const mam = () => citaj() !== null;
function pouzi(L) { N.L = H.L ? H.L.uplatni(L, H.g) : L; try { localStorage.setItem(KDE, JSON.stringify(N.L)); } catch { /* návrh ostane do zatvorenia karty */ } for (const f of N.zmena) f(); }
/** Zmení návrh. `hotovo: false` je priebežný ťah posuvníka: vidno ho hneď, ale do krokov späť sa zapíše až celý. */
let pred = null;
export function zmen(fn, hotovo = true) { pred ??= JSON.stringify(N.L); const L = structuredClone(N.L); fn(L); pouzi(L); if (hotovo) { if (pred !== JSON.stringify(N.L)) { spat.push(pred); if (spat.length > 100) spat.shift(); vpred = []; } pred = null; for (const f of N.zmena) f(true); } }
export const daj = (o, cesta, v) => { let x = o; for (const k of cesta.slice(0, -1)) x = x[k] ??= {}; x[cesta.at(-1)] = v; };
export const krokov = () => [spat.length, vpred.length];
export function krok(dozadu) { const [a, b] = dozadu ? [spat, vpred] : [vpred, spat]; if (!a.length) return; b.push(JSON.stringify(N.L)); pouzi(JSON.parse(a.pop())); for (const f of N.zmena) f(true); }
export async function nacitajTest() { const r = await fetch(`${zivaAdresa.replace('ladenie.json', 'ladenie-skuska.json')}?${Date.now()}`, { cache: 'no-store' }); return r.ok ? (N.test = H.L.over(await r.json())) : null; }
export async function nacitajZivu() { const r = await fetch(`${zivaAdresa}?${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error('Živé ladenie sa nepodarilo načítať.'); const v = await r.json(); N.ziva = H.L ? H.L.over(v) : v; for (const f of N.zmena) f(true); return N.ziva; }
export const obnov = () => pouzi(N.L);
