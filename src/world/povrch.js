import * as THREE from 'three';
import { fbm, smooth } from '../core/math.js';
import { KRAJE, chodnikSveta, doSveta, odKraja } from './svet.js';
import { odMora, podiely } from './krajina.js';

/** Povrch zeme na okrajoch krajov: susedia sa na spoločnej hranici zídu v tráve, skale a chodníku s rovnakým odtieňom, takže čiaru medzi nimi nevidno. */
const A = { x: 0, z: 0 }, HRAD = KRAJE.indexOf('hrad'), PUST = KRAJE.indexOf('pust');
const TON = { les: '#ffffff', mraz: '#eef4ff', mesto: '#ffffff', hrad: '#cfc4bc', baziny: '#a8b078', pust: '#f0d49a', pristav: '#dcc4cc', gladiotia: '#c4c8cc', bezmena: '#e0b890' }, TONY = KRAJE.map((id) => new THREE.Color(TON[id])), PIESOK = new THREE.Color('#f6dca6'), PLAZ = new THREE.Color('#f0dcb0'), C = new THREE.Color();
const starsi = (id, x) => id === 'mraz' || (id === 'les' && x < -78); // medzikraj lesa a mrazu má vlastný sneh
/** `v` hovorí, ktorá vrstva terénu je tráva, chodník a skala. */
export function povrch(id, v, weights, tint) {
  const i = KRAJE.indexOf(id), okraj = (x, z) => { if (starsi(id, x)) return 0; doSveta(id, x, z, A); return odKraja(id, A.x, A.z) > 0 ? smooth(0, 0.42, 1 - podiely(A.x, A.z)[i]) : 0; };
  return {
    weights(x, z, ny, y) {
      const w = weights(x, z, ny, y); if (starsi(id, x)) return w; doSveta(id, x, z, A); const f = odKraja(id, A.x, A.z); if (f < -14) return w; let p; const n = fbm(A.x * 0.5 + 50, A.z * 0.5 + 50, 2) - 0.5; p = smooth(2.7, 1.2, chodnikSveta(A.x, A.z) + n * 1.8) * smooth(-14, -5, f); const P = f > 0 ? podiely(A.x, A.z) : null, q = P ? smooth(0, 0.42, 1 - P[i]) : 0; if (id === 'baziny' && f > 0) p = Math.max(p, smooth(20, 9, odMora(A.x, A.z) + n * 8)); if (!q && !p) return w;
      const o = [0, 0, 0, 0], sk = Math.max(smooth(0.9, 0.76, ny), P ? smooth(0.12, 0.5, P[HRAD] + n * 0.3) * 0.85 : 0); o[v.trava] += (1 - sk) * (1 - p); o[v.skala] += sk * (1 - p); o[v.cesta] += p; const k = Math.max(q, p); for (let j = 0; j < 4; j++) o[j] = w[j] + (o[j] - w[j]) * k; return o;
    },
    tint(c, x, z) {
      tint?.(c, x, z); const q = okraj(x, z); doSveta(id, x, z, A); if (q > 0) { const P = podiely(A.x, A.z); C.setRGB(0, 0, 0); for (let j = 0; j < P.length; j++) { C.r += TONY[j].r * P[j]; C.g += TONY[j].g * P[j]; C.b += TONY[j].b * P[j]; } c.lerp(C, q); }
      // prvý piesok leží v koľajach ešte skôr, než sa začne púšť
      if (id === 'les' && x > 132) c.lerp(PIESOK, smooth(3, 0.8, chodnikSveta(x, z)) * 0.8); else if (id === 'baziny') { const P = podiely(A.x, A.z), m = q > 0 ? odMora(A.x, A.z) : 99; if (m < 24) c.lerp(PLAZ, smooth(22, 8, m)); if (P[PUST] > 0.1) c.lerp(PIESOK, smooth(3, 0.8, chodnikSveta(A.x, A.z)) * 0.7 * P[PUST]); }
    },
  };
}
