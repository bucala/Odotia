/** Hláška na opone s jedným tlačidlom: hráč sa dozvie, čo sa stalo, a má ako pokračovať. */
export function porucha(text, napis, co) {
  const s = document.createElement('span'), b = document.createElement('button'); s.className = 'porucha'; s.setAttribute('role', 'alert'); s.textContent = text; b.className = 'btn'; b.textContent = napis; b.onclick = co;
  document.getElementById('load').replaceChildren(s, b); b.focus();
}
/** Prečo sa hra nespustila: `siet`, `webgl` alebo `ina`. */
export const pricina = (e, webgl) => (e?.siet ? 'siet' : !webgl || /WebGL context/.test(e?.message) ? 'webgl' : 'ina');
