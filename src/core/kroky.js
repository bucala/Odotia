/**
 * Kroky idú z animácie: zvuk zaznie práve vtedy, keď sa chodidlo dotkne zeme, nie po odmeranej dráhe.
 * Hráč má počuť, po čom kráča, ale kroky nesmú prekričať svet. Preto sú tiché, každý je iný a cudzie počuť iba zblízka.
 */
export const KROKY = { moje: 0.42, ine: 0.2, dosah: 9, obor: 0.75, brnenie: 0.12 };

/** Prišiel v tejto snímke dopad nohy? `phase` rastie o jednu za dva kroky. */
export function dopad(c, phase) { const n = Math.floor(phase * 2 + 0.25), bol = c.noha; c.noha = n; return bol !== undefined && n !== bol && Math.abs(n - bol) < 3; }

/** Hlasitosť jedného kroku: chôdza je tichšia než beh, ľavá noha sa trochu líši od pravej. */
export function hlasitost(c, v, mine, r = Math.random) { const beh = Math.min(1, Math.max(0, (v - 1.5) / 5.5)); return (mine ? KROKY.moje : KROKY.ine) * (0.5 + beh * 0.5) * (c.noha % 2 ? 1 : 0.86) * (0.72 + r() * 0.4); }
export const vyskaTonu = (c, v) => (c.noha % 2 ? 0.985 : 1.02) * (v > 6 ? 1.03 : 0.98);
