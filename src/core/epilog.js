import dalej from '../data/dalej.json' with { type: 'json' };

export const VYHRA = dalej.epilog.konce;
const VOLBY = ['final', 'za_tmarom', 'domov', 'srdce_spolu', 'svadba', 'stavba', 'straz', 'hlas'];
/** Smie sa z tejto hry pokračovať po príbehu? Iba kto už raz vyhral a stojí pred finále alebo za ním. */
export const mozeDalej = (s, konce, main) => !!s && !s.life?.epilog && VYHRA.some((id) => konce[id]) && s.step >= main.findIndex((q) => q.id === 'f_tmar');
/** Prvá hlavná úloha, ktorá patrí až za koniec príbehu (Sľub vody). */
export const zaPribehom = (main) => { const i = main.findIndex((q) => q.needs); return i < 0 ? main.length : i; };
/** Hra po príbehu: z hlavných úloh ostala otvorená iba tá za príbehom, hrdina stojí v prístave a stav pred posledným súbojom ostáva pribalený. */
export function poPribehu(from, main, koniec, back) {
  const s = structuredClone(from); delete s.quest; delete s.pos; delete s.back; s.step = zaPribehom(main); s.done = main.slice(0, s.step).map((q) => q.id); s.zone = 'pristav'; s.flags = { ...s.flags, po_pribehu: true }; for (const f of VOLBY) delete s.flags[f]; if (koniec === 'SHADOW_ENDING') s.flags.koniec_tien = true; else delete s.flags.koniec_tien; s.life = { ...s.life, epilog: koniec };
  if (back) { s.back = structuredClone(back); delete s.back.back; } return s;
}
/** Nová hra+: príbeh od začiatku, hrdinovi ostane úroveň, výbava, suroviny a rekordy. Truhlice sú znova zatvorené. */
export function novaPlus(from) {
  const s = structuredClone(from), L = s.life ?? {}, life = { plus: Math.min(9, (Number.isInteger(L.plus) ? L.plus : 0) + 1) }; for (const k of ['rozkaz', 'spolu', 'arena', 'film', 'mapy', 'mapa', 'obtiaznost']) if (L[k] !== undefined) life[k] = L[k];
  return { v: s.v, hero: s.hero, step: 0, done: [], zone: 'mesto', prog: s.prog, level: s.level, bag: { ...s.bag, done: {} }, life, flags: {}, perks: {}, side: {}, usedProps: {}, triggers: {}, hope: 0 };
}
