import cfg from '../data/dennik.json' with { type: 'json' };

/** Platí podmienka zápisu? Odvodí sa z uloženého stavu, preto denník vie aj o tom, čo sa stalo dávno. */
export function plati(ked, { flags = {}, side = {}, po = () => false }) { const i = ked.indexOf(':'), druh = ked.slice(0, i), id = ked.slice(i + 1); return druh === 'flag' ? !!flags[id] : druh === 'side' ? side[id]?.state === 'done' : druh === 'mam' ? !!side[id] : druh === 'step' ? po(id) : false; }
/** Indície, o ktorých hrdina už niečo vie. Vyriešené ostanú, ale sú označené. */
export const indicie = (S, list = cfg.indicie) => list.map((c) => ({ ...c, zapisy: c.zapisy.filter((z) => plati(z.ked, S)), hotova: !!S.flags?.[c.hotovo] })).filter((c) => c.zapisy.length);
/** Vedľajšie úlohy v poradí: rozrobené, potom na odovzdanie, potom ponúkané v kraji, kde už hrdina bol. */
export const rozrobene = (Q) => Q.data.side.filter((q) => ['active', 'return'].includes(Q.side[q.id]?.state));
export const splnene = (Q) => Q.data.side.filter((q) => Q.side[q.id]?.state === 'done');
/** Osobná úloha patrí jedinému hrdinovi, počíta sa zvlášť od vedľajších. */
export const osobna = (q) => !!q?.hero;
export const druhUlohy = (q) => (osobna(q) ? 'Osobná úloha' : 'Vedľajšia úloha');
export const pocet = (S) => cfg.tajomstva.filter((t) => S.flags?.[t.flag]).length;
export { cfg as DENNIK };
