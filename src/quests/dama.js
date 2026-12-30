/** Dáma na doske 6 × 6. Čisté pravidlá a súper bez grafiky. Pole má číslo riadok * 6 + stĺpec, hráč (1) ide nahor, Gelert (-1) nadol; dáma je 2 a -2. */
export const N = 6, HRAC = 1, GELERT = -1, REMIZA = 0;
export const hraSa = (i) => (Math.floor(i / N) + i) % 2 === 1;
const SMERY = [[-1, -1], [-1, 1], [1, -1], [1, 1]], strana = (f) => Math.sign(f), dama = (f) => Math.abs(f) === 2;
const pole = (r, c) => (r < 0 || c < 0 || r >= N || c >= N ? -1 : r * N + c), ciel = (s) => (s === HRAC ? 0 : N - 1);

export function doska() { return Array.from({ length: N * N }, (_, i) => (!hraSa(i) ? 0 : i < 2 * N ? GELERT : i >= 4 * N ? HRAC : 0)); }
export const novaPartia = (zacina = HRAC) => { const P = doska(); return { P, na: zacina, videne: { [kluc(P, zacina)]: 1 } }; };
export const kluc = (P, na) => `${na}:${P.join()}`;

/** Jeden skok z poľa: [kam, cez čo]. Pešiak skáče iba dopredu, dáma z diaľky a dopadne kdekoľvek za súperom. */
function skoky(P, i, f) {
  const s = strana(f), r = Math.floor(i / N), c = i % N, out = [];
  for (const [a, b] of SMERY) {
    if (!dama(f)) { if (a !== -s) continue; const cez = pole(r + a, c + b), kam = pole(r + 2 * a, c + 2 * b); if (kam >= 0 && strana(P[cez]) === -s && !P[kam]) out.push([kam, cez]); continue; }
    let cez = -1; for (let k = 1; k < N; k++) { const q = pole(r + a * k, c + b * k); if (q < 0) break; if (!P[q]) { if (cez >= 0) out.push([q, cez]); } else if (cez >= 0 || strana(P[q]) === s) break; else cez = q; }
  }
  return out;
}
/** Celé skokové ťahy: kto môže skákať ďalej, musí. Premena na dámu ťah končí. */
function retaz(P, i, f, od, cesta, brane, out) {
  const S = skoky(P, i, f); if (!S.length) { if (cesta.length) out.push({ od, cesta, brane }); return; }
  for (const [kam, cez] of S) {
    const Q = P.slice(); Q[i] = 0; Q[cez] = 0; Q[kam] = f; const c = [...cesta, kam], b = [...brane, cez];
    if (!dama(f) && Math.floor(kam / N) === ciel(strana(f))) out.push({ od, cesta: c, brane: b }); else retaz(Q, kam, f, od, c, b, out);
  }
}
/** Všetky dovolené ťahy strany. Skok je povinný a dáma má pri skákaní prednosť pred pešiakom. */
export function tahy(P, na) {
  const D = [], S = [], T = [];
  for (let i = 0; i < P.length; i++) { const f = P[i]; if (strana(f) === na) retaz(P, i, f, i, [], [], dama(f) ? D : S); }
  if (D.length) return D; if (S.length) return S;
  for (let i = 0; i < P.length; i++) {
    const f = P[i]; if (strana(f) !== na) continue; const r = Math.floor(i / N), c = i % N;
    for (const [a, b] of SMERY) { if (!dama(f) && a !== -na) continue; for (let k = 1; k <= (dama(f) ? N : 1); k++) { const q = pole(r + a * k, c + b * k); if (q < 0 || P[q]) break; T.push({ od: i, cesta: [q], brane: [] }); } }
  }
  return T;
}
export function poTahu(P, t) { const Q = P.slice(), f = P[t.od], kam = t.cesta.at(-1); Q[t.od] = 0; for (const b of t.brane) Q[b] = 0; Q[kam] = !dama(f) && Math.floor(kam / N) === ciel(strana(f)) ? f * 2 : f; return Q; }

/** Výsledok pozície, keď je na ťahu `na`: víťaz, remíza, alebo null, keď sa hrá ďalej. Samé dámy na oboch stranách sú hneď remíza. */
export function vysledok(P, na, videne) {
  let a = 0, b = 0, pesiak = false; for (const f of P) { if (f > 0) a++; else if (f < 0) b++; if (Math.abs(f) === 1) pesiak = true; }
  if (!a) return GELERT; if (!b) return HRAC; if (!pesiak) return REMIZA; if (videne && videne[kluc(P, na)] >= 3) return REMIZA; return tahy(P, na).length ? null : -na;
}
/** Zahrá ťah v partii a vráti výsledok. Ťah musí byť medzi dovolenými. */
export function zahraj(H, t) {
  if (!tahy(H.P, H.na).some((x) => rovnaky(x, t))) return undefined;
  if (t.brane.length || Math.abs(H.P[t.od]) === 1) H.videne = {}; // po braní a ťahu pešiaka sa stará pozícia už nemôže vrátiť
  H.P = poTahu(H.P, t); H.na = -H.na; const k = kluc(H.P, H.na); H.videne[k] = (H.videne[k] ?? 0) + 1; return vysledok(H.P, H.na, H.videne);
}
export const rovnaky = (a, b) => a.od === b.od && a.cesta.join() === b.cesta.join() && a.brane.join() === b.brane.join();
/** Partia načítaná z uloženej hry musí dávať zmysel, inak sa radšej zruší a stávka vráti. */
export const platna = (H) => !!H && Array.isArray(H.P) && H.P.length === N * N && Math.abs(H.na) === 1 && H.P.every((f, i) => Number.isInteger(f) && Math.abs(f) <= 2 && (!f || hraSa(i))) && vysledok(H.P, H.na) === null;

// ---- súper ---------------------------------------------------------------
const VYHRA = 10000;
function hodnota(P, na) { let v = 0; for (let i = 0; i < P.length; i++) { const f = P[i]; if (!f) continue; const s = strana(f), r = Math.floor(i / N), c = i % N; v += s * (dama(f) ? 330 : 100 + (s === HRAC ? N - 1 - r : r) * 7 + (r === (s === HRAC ? N - 1 : 0) ? 9 : 0) + (c > 0 && c < N - 1 ? 3 : 0)); } return v * na; }
class Dost extends Error {}
function hladaj(P, na, hlbka, a, b, ply, W) {
  if ((++W.uzly & 255) === 0 && W.cas() > W.koniec) throw new Dost(); const v = vysledok(P, na); if (v !== null) return v === REMIZA ? 0 : v === na ? VYHRA - ply : ply - VYHRA;
  const T = tahy(P, na); if (hlbka <= 0 && !T[0].brane.length) return hodnota(P, na); if (T[0].brane.length > 0) T.sort((x, y) => y.brane.length - x.brane.length); // uprostred výmeny sa pozícia nehodnotí
  let best = -Infinity; for (const t of T) { const s = -hladaj(poTahu(P, t), -na, hlbka - 1, -b, -a, ply + 1, W); if (s > best) best = s; if (s > a) a = s; if (a >= b) break; } return best;
}
/** Ťah súpera. `U` je úroveň z dama.json: hĺbka, čas v ms a šanca na nepozornosť. */
export function vyber(H, U, r = Math.random, cas = () => performance.now()) {
  const T = tahy(H.P, H.na); if (T.length < 2) return T[0] ?? null; if (U.chyba && r() < U.chyba) return T[Math.floor(r() * T.length)];
  const W = { uzly: 0, cas, koniec: cas() + U.cas }; let poradie = T.map((t) => ({ t, s: 0, n: r() })), hotove = null;
  for (let h = 1; h <= U.hlbka; h++) {
    try {
      let a = -Infinity; const R = []; for (const o of poradie) { const Q = poTahu(H.P, o.t), opak = H.videne[kluc(Q, -H.na)] ?? 0; const s = opak >= 2 ? 0 : -hladaj(Q, -H.na, h - 1, -Infinity, -a + 1, 1, W); R.push({ ...o, s }); if (s > a) a = s; }
      poradie = R.sort((x, y) => y.s - x.s || x.n - y.n); hotove = poradie[0].t; if (Math.abs(poradie[0].s) > VYHRA - 100) break;
    } catch (e) { if (!(e instanceof Dost)) throw e; break; }
  }
  return hotove ?? poradie[0].t;
}
