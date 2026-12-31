import { BufferAttribute } from 'three';

/** Úspornejší zápis hotového tvaru postavy: normály, váhy kostí, farby a vlastnosti povrchu nepotrebujú plné 32-bitové čísla. Na obraze sa nič nezmení, pamäte procesora aj karty treba takmer o polovicu menej.
    Farba môže byť aj nad 1 a druh povrchu je celé číslo do 7, preto polovičná presnosť a nie rozsah 0 až 1. Starší prehliadač ju nepozná, tam ostane pôvodný zápis. */
const POL = typeof Float16Array === 'undefined' ? null : Float16Array, AKO = { normal: [Int16Array, 32767, -1], skinWeight: [Uint16Array, 65535, 0], color: [POL], aMR: [POL] }, KUS = 24000;
/** Po kúskoch: každé `yield` je miesto, kde sa dá prestať do ďalšej snímky. */
export function* zhustiPo(p) {
  let b = 0; for (const g of [p.geometry, ...(p.extra ?? []).map((e) => e.geometry)]) {
    if (!g?.attributes) continue; for (const k in AKO) {
      const a = g.attributes[k], [T, n, lo] = AKO[k]; if (!T || !(a?.array instanceof Float32Array) || a.isInterleavedBufferAttribute || (k === 'normal' && g.morphAttributes.normal)) continue; const z = a.array, L = z.length, d = new T(L);
      for (let i = 0; i < L; ) { const e = Math.min(L, i + KUS); if (n) for (; i < e; i++) { const v = z[i]; d[i] = Math.round((v < lo ? lo : v > 1 ? 1 : v) * n); } else { d.set(z.subarray(i, e), i); i = e; } yield; } g.setAttribute(k, new BufferAttribute(d, a.itemSize, !!n));
    }
    const s = g.attributes.skinIndex; if (s?.array instanceof Uint16Array && p.order.length < 256) { g.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(s.array), 4)); yield; }
    for (const a of [...Object.values(g.attributes), g.index, ...Object.values(g.morphAttributes).flat()]) b += (a?.data ?? a)?.array.byteLength ?? 0;
  } p.mb = b / 1e6;
}
export function zhusti(p) { const k = zhustiPo(p); while (!k.next().done); }
