/** Prístupnosť: veľkosť písma, silnejší kontrast, značky, ktoré sa dajú rozoznať bez farby, a menej zábleskov. Voľby sú v nastaveniach zariadenia (`look`), nie v uloženej hre. */
export const PISMO = [[0, 'Bežné'], [1, 'Väčšie'], [2, 'Najväčšie']];
/** Priblíženie celého ukazovateľa (zdravie, mapa, úlohy, tlačidlá); písmo sa ladí zvlášť. */
export const HUD = [[0, '100 %'], [1, '115 %'], [2, '130 %']];
/** Spoločná hodnota pre shadery kruhov a čiar, ktoré ohlasujú útok. */
export const TVARY = { value: 0 };
export function pouzi(g) {
  const L = g.look, D = document.documentElement.dataset, daj = (k, v) => { if (v) D[k] = v; else delete D[k]; }; daj('pismo', PISMO.some(([k]) => k === L.pismo) && L.pismo ? String(L.pismo) : ''); daj('hud', HUD.some(([k]) => k === L.hud) && L.hud ? String(L.hud) : ''); daj('kontrast', L.kontrast ? '1' : ''); daj('tvary', L.tvary ? '1' : ''); daj('tlmene', L.tlmene ? '1' : '');
  TVARY.value = L.tvary ? 1 : 0; g.fx.jas = L.tlmene ? 0.2 : 1;
}
export const riadky = (L, toggle) => `<h3>Veľkosť písma</h3><div class="tabs pre">${PISMO.map(([k, n]) => `<button data-pismo-v="${k}" aria-pressed="${k === (L.pismo ?? 0)}">${n}</button>`).join('')}</div><h3>Veľkosť ukazovateľov</h3><div class="tabs pre">${HUD.map(([k, n]) => `<button data-hud-v="${k}" aria-pressed="${k === (L.hud ?? 0)}">${n}</button>`).join('')}</div>${toggle('kontrast', 'Silnejší kontrast', L.kontrast, 'Tmavšie podklady a svetlejšie písmo.')}${toggle('tvary', 'Značky aj bez farieb', L.tvary, 'Súperi sú na minimape trojuholníky, spojenci štvorce a kruhy útokov majú pásy.')}${toggle('tlmene', 'Menej zábleskov', L.tlmene, 'Stlmí blesky, výbuchy a blikanie.')}`;
