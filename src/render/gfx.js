/** Kvalita obrazu. Hra číta iba tieto hodnoty; vlastné nastavenie z nich vychádza a hráč ho mení po jednej. */
export const GFX = {
  ultra: { scale: 2, shadows: 4, ao: 2, bloom: 1, mist: 1, particles: 1.5, grass: 1, detail: 3, relief: 1, lamps: 3, dist: 120, fur: 14 },
  high: { scale: 1.5, shadows: 2, ao: 1, bloom: 1, mist: 1, particles: 1, grass: 1, detail: 2, relief: 1, lamps: 3, dist: 85, fur: 14 },
  medium: { scale: 0.85, shadows: 0, ao: 0, bloom: 0, mist: 0, particles: 0.8, grass: 1, detail: 1, relief: 0, lamps: 2, dist: 60, fur: 7 },
  low: { scale: 0.6, shadows: 0, ao: 0, bloom: 0, mist: 0, particles: 0.35, grass: 0.3, detail: 0, relief: 0, lamps: 1, dist: 45, fur: 2 },
};
export const LAMPS = [0, 1, 3, 9], SHADOW = [0, 1024, 2048, 4096, 8192];
/** Riadky vlastného nastavenia: [kľúč, názov, možnosti [hodnota, popis], vysvetlenie]. */
export const GFX_ROWS = [
  ['scale', 'Rozlíšenie', [[0.5, '50 %'], [0.6, '60 %'], [0.85, '85 %'], [1, '100 %'], [1.5, '150 %'], [2, '200 %']], 'Najviac vplýva na plynulosť.'],
  ['shadows', 'Tiene', [[0, 'Vypnuté'], [1, 'Jemné'], [2, 'Ostré'], [3, 'Najostrejšie'], [4, 'Mäkké a ďaleké']]],
  ['ao', 'Zatienenie v kútoch', [[0, 'Vypnuté'], [1, 'Zapnuté'], [2, 'Najjemnejšie']]],
  ['bloom', 'Žiara kúziel', [[0, 'Vypnutá'], [0.6, 'Slabšia'], [1, 'Plná']]],
  ['mist', 'Hmla a lúče slnka', [[0, 'Vypnuté'], [0.6, 'Slabšie'], [1, 'Plné']]],
  ['particles', 'Iskry a častice', [[0.2, 'Málo'], [0.5, 'Menej'], [1, 'Všetky'], [1.5, 'Ohňostroj']]],
  ['grass', 'Tráva', [[0, 'Vypnutá'], [0.3, 'Riedka'], [0.6, 'Stredná'], [1, 'Hustá']]],
  ['detail', 'Modely a povrchy', [[0, 'Jednoduché'], [1, 'Stredné'], [2, 'Podrobné'], [3, 'Najvyššie']], 'Vyšší detail sa pri vstupe do oblasti dlhšie sťahuje.'],
  ['relief', 'Vystupujúce kamene', [[0, 'Vypnuté'], [1, 'Zapnuté']]],
  ['lamps', 'Svetlá fakieľ', [[0, 'Vypnuté'], [1, 'Jedno'], [2, 'Tri'], [3, 'Všetky']]],
  ['dist', 'Dohľad na postavy', [[45, 'Blízky'], [60, 'Stredný'], [85, 'Ďaleký'], [120, 'Najďalej']]],
  ['fur', 'Srsť mačky', [[2, 'Hladká'], [7, 'Hustá'], [14, 'Najhustejšia']]],
];
