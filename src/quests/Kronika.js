/** Kronika sveta: karty všetkých úloh v troch skupinách a ich počty. Iba údaje, kreslí ich src/ui/Kronika.js. */
import MAPA from '../data/mapa/mapa.json' with { type: 'json' };
import { osobna } from './Dennik.js';

/** Mussuh svadbu nemá. Na jej dvoch miestach má v kronike zasadnutie Rádu. */
const RAD = { s_ulicka: { nazov: 'Pozvánka Rádu', zona: 'rad', kto: 'folokto' }, s_slub: { nazov: 'Deviata stolička', zona: 'rad', kto: 'majster_to' } }, ZASADOL = ['GOOD_ENDING', 'SHADOW_ENDING'];
const stavHlavnej = (q, i, Q, hero, koniec) => {
  if (RAD[q.id] && koniec) return (hero === 'mussuh' ? ZASADOL.includes(koniec) : koniec === 'WEDDING_ENDING') ? 'hotova' : 'ina';
  if (i < Q.step) return 'hotova'; if (q === Q.current) return 'teraz'; return q.needs ? 'zamknuta' : 'buduca';
};
/** `ponuky` sú id úloh, o ktorých hrdina už môže vedieť, lebo zadávateľa mohol stretnúť. */
export function karty(Q, { hero, koniec, ponuky = new Set() }) {
  const hlavne = Q.data.main.map((q, i) => ({ q, id: q.id, druh: 'hlavna', cislo: i + 1, nazov: q.title, zona: q.zone, kto: q.objective.npc, ...(hero === 'mussuh' && RAD[q.id]), stav: stavHlavnej(q, i, Q, hero, koniec) }));
  const bok = (L) => L.map((q, i) => { const s = Q.side[q.id]?.state; return { q, id: q.id, druh: 'vedlajsia', cislo: i + 1, nazov: q.title, zona: q.zone, kto: q.giver, stav: s === 'done' ? 'hotova' : s ? 'teraz' : ponuky.has(q.id) ? 'ponuka' : 'buduca' }; });
  return { hlavne, vedlajsie: bok(Q.data.side.filter((q) => !osobna(q))), osobne: bok(Q.data.side.filter((q) => q.hero === hero)) };
}
/** Neobjavená karta je otočená rubom: názov ani obsah nesmie prezradiť. */
export const rub = (k) => k.stav === 'buduca' || k.stav === 'zamknuta';
export const splnenych = (L) => L.reduce((n, k) => n + (k.stav === 'hotova'), 0);
export const pocitadlo = (K) => `Hlavné ${splnenych(K.hlavne)}/${K.hlavne.length} · Vedľajšie ${splnenych(K.vedlajsie)}/${K.vedlajsie.length}`;
/** Karty rozohranej hry. Ponuku vidno iba z kraja, kde už hrdina bol, a nikdy z tajného miesta. */
export const kartyHry = (g) => karty(g.quests, { hero: g.hero.id, koniec: g.life.epilog, ponuky: new Set(g.ukaz.ponuky().filter((q) => g.life.mapa?.[q.zone] && !MAPA.tajne.includes(q.zone)).map((q) => q.id)) });
