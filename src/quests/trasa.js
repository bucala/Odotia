import P from '../data/pust.json' with { type: 'json' };

/** Trasa karavány: iba výpočet, aby sa dal skúšať bez grafiky. */
const K = P.karavana, KROKY = K.cesta.slice(1).map(([x, z], i) => Math.hypot(x - K.cesta[i][0], z - K.cesta[i][1]));
export const DLZKA = KROKY.reduce((a, b) => a + b, 0);
/** Bod trasy po `s` metroch. Zapíše ho do `o`, aby sa v každej snímke nič nevytváralo. */
export function naTrase(s, o) { s = Math.max(0, Math.min(DLZKA, s)); let i = 0; while (i < KROKY.length - 1 && s > KROKY[i]) s -= KROKY[i++]; const a = K.cesta[i], b = K.cesta[i + 1], t = s / KROKY[i]; o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; return o; }
