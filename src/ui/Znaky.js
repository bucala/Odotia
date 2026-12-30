/** Znaky úloh: jeden tvar platí na mape, minimape, v ukazovateli aj nad hlavou postáv. Plné tvary v štvorci 24 × 24. */
export const TVARY = {
  talk: 'M3 4h18v12h-9l-5 5v-5H3z', kill: 'M2 3l3-1 7 7 7-7 3 1-1 3-7 7 3 3 2-1 1 1-3 3 1 2-2 1-2-3-4-4-4 4-2 3-2-1 1-2-3-3 1-1 2 1 3-3-7-7z', collect: 'M8 2h8l-1.500 4C19 8 21 12 21 16c0 4-3 6-9 6s-9-2-9-6c0-4 2-8 6.500-10z', interact: 'M12 1l2.600 7.400L22 11l-7.400 2.600L12 21l-2.600-7.400L2 11l7.400-2.600z', reach: 'M5 2h2v1l12 3-12 6v10H5z', escort: 'M8 3a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zM17 6a2.800 2.800 0 1 1 0 5.600A2.800 2.800 0 0 1 17 6zM1.500 21c0-6 2.500-9 6.500-9s6.500 3 6.500 9zM16 21c0-3-.5-5.500-1.500-7.500 4-1.500 8 1 8 7.500z', flag: 'M12 1.500l3 7 7.500.700-5.700 5 1.700 7.300L12 17.700 5.500 21.500l1.700-7.300-5.700-5 7.500-.700z',
  odmena: 'M7 8c0-4 2.500-6 5.500-6S18 4 18 7.500c0 4-4.200 4.300-4.200 8h-3.600c0-5 4-5 4-7.800 0-1.300-.7-2-1.900-2-1.300 0-2 .8-2 2.300zM10 18h4v4h-4z', ponuka: 'M9.500 2h5l-1 13h-3zM10 18h4v4h-4z', prechod: 'M3 22V10a9 8.500 0 0 1 18 0v12h-5V11a4 4 0 0 0-8 0v11z', hotovo: 'M3 13l3-3 4 4 8.500-10L22 7 10.500 20.500z',
};
TVARY.ciel = TVARY.flag; TVARY.waves = TVARY.kill; TVARY.bring = TVARY.escort; TVARY.boss = 'M3 6l5 4 4-8 4 8 5-4-2 12H5zM5 20h14v2.500H5z';
export const FARBA = { hlavna: '#ffc83d', vedlajsia: '#7cc4ff', ponuka: '#ffe27a' };
export const SLOVO = { talk: 'Rozhovor', kill: 'Boj', collect: 'Zbieranie', interact: 'Preskúmanie', reach: 'Cesta', escort: 'Sprievod', bring: 'Sprievod', waves: 'Boj', flag: 'Príhoda', odmena: 'Odmena čaká', ponuka: 'Nová úloha', prechod: 'Prechod', ciel: 'Cieľ' };
export const znakSvg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TVARY[n] ?? TVARY.ciel}"/></svg>`;
const D = {}; const cesta = (n) => (D[n] ??= new Path2D(TVARY[n] ?? TVARY.ciel));
/** Erb so znakom na plátno: štít pre hlavnú úlohu, kosoštvorec pre vedľajšiu, kruh pre ponuku. Stred je (x, y), polomer r. */
export function erb(c, x, y, r, druh, n) {
  c.save(); c.translate(x, y); c.lineJoin = 'round'; c.beginPath(); if (druh === 'hlavna') { c.moveTo(-r * 0.86, -r * 0.9); c.quadraticCurveTo(0, -r * 1.12, r * 0.86, -r * 0.9); c.lineTo(r * 0.86, r * 0.1); c.quadraticCurveTo(r * 0.7, r * 0.8, 0, r * 1.15); c.quadraticCurveTo(-r * 0.7, r * 0.8, -r * 0.86, r * 0.1); } else if (druh === 'vedlajsia') { c.moveTo(0, -r * 1.15); c.lineTo(r * 1.15, 0); c.lineTo(0, r * 1.15); c.lineTo(-r * 1.15, 0); } else c.arc(0, 0, r, 0, 7); c.closePath();
  c.lineWidth = r * 0.42; c.strokeStyle = '#1a1008'; c.stroke(); c.lineWidth = r * 0.2; c.strokeStyle = '#fff3cf'; c.stroke(); c.fillStyle = FARBA[druh]; c.fill(); const k = r * 1.16 / 24; c.scale(k, k); c.translate(-12, -12); c.fillStyle = '#2a1606'; c.fill(cesta(n)); c.restore();
}
