/** Lávka cez dve kaluže medzi Žabím prístavom a Rosničkinou kuchyňou. Kým ju hrdina neopraví, chýbajú v nej tri úseky a prejsť sa nedá. */
import * as THREE from 'three';
import { Kit } from './kit.js';

const dummy = { add() {} }, A = [13.4, 59.6], B = [36.4, 45.2], DL = Math.hypot(B[0] - A[0], B[1] - A[1]), S = (B[0] - A[0]) / DL, C = (B[1] - A[1]) / DL, YAW = Math.atan2(S, C), PALUBA = 0.16, SIRKA = 1.05;
const DIERY = [[5.2, 8.4], [12, 15.6], [19.4, 22.4]], KROK = 0.5, diera = (d) => DIERY.some(([a, b]) => d > a && d < b);
/** Kde sa lávka opravuje, a kaluže, ponad ktoré vedie. */
export const LAVKA = { od: [A[0] - S * 1.6, A[1] - C * 1.6], do: [B[0] + S * 1.6, B[1] + C * 1.6], vody: [[22, 58], [30, 50]] };
const pozdlz = (x, z) => (x - A[0]) * S + (z - A[1]) * C, bokom = (x, z) => (x - A[0]) * C - (z - A[1]) * S;
export const naLavke = (x, z, r = 0) => { const d = pozdlz(x, z); return d > -r && d < DL + r && Math.abs(bokom(x, z)) < SIRKA + r; };
const dosky = (k, plna, farba) => { for (let i = 0; i < DL / KROK; i++) { const d = i * KROK; if (diera(d) !== plna) continue; k.box('wood', ((i * 7) % 5 - 2) * 0.02, PALUBA - 0.09, d, 2 + ((i * 3) % 4) * 0.05, 0.09, KROK - 0.06, farba[i % 3], ((i * 5) % 7 - 3) * 0.012); } };

/** Zanedbaná lávka, ktorá v bažinách stojí od začiatku. */
export function lavka(map, k) {
  map.oprava = false; for (const c of map.statics) if (LAVKA.vody.some(([x, z]) => c.x === x && c.z === z)) c.most = (p) => map.oprava && naLavke(p.x, p.z, 0.4);
  const h = map.heightAt; map.heightAt = (x, z) => { const y = h(x, z); return map.oprava && y < PALUBA && naLavke(x, z) ? PALUBA : y; };
  k.at(A[0], 0, A[1], YAW, () => { dosky(k, false, ['#8a7256', '#7c664c', '#948064']); for (let i = 0; i <= 6; i++) for (const s of [1, -1]) k.cyl('wood', s * (SIRKA + 0.02), -2, i * DL / 6, 0.1, 0.08, 2.9 + ((i * 3) % 4) * 0.07, '#5e4834', 7); for (const s of [1, -1]) k.box('wood', s * 0.8, PALUBA - 0.22, DL / 2, 0.12, 0.13, DL, '#5e4834'); });
}
/** Opravená lávka: nové dubové dosky, zábradlie a voľná cesta ponad vodu. */
export function opravLavku(map, scene) {
  if (map.oprava) return null; const k = new Kit(dummy, 5); k.at(A[0], 0, A[1], YAW, () => { dosky(k, true, ['#b08a58', '#a47e4e', '#ba9664']); for (const s of [1, -1]) k.box('wood', s * (SIRKA + 0.02), PALUBA + 0.62, DL / 2, 0.07, 0.07, DL, '#8a6a46'); });
  for (const s of [1, -1]) map.add({ x: A[0] + S * DL / 2 + C * s * (SIRKA + 0.12), z: A[1] + C * DL / 2 - S * s * (SIRKA + 0.12), hx: 0.12, hz: DL / 2, rot: YAW, h: 0.8 }); map.oprava = true; const g = k.finish(scene); return { g, stred: new THREE.Vector3(A[0] + S * DL / 2, PALUBA, A[1] + C * DL / 2) };
}
