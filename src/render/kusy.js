/** Výroba modelu po kúskoch. Drahé kroky sú obalené v `kus` alebo sú generátorom v `dlhy`. Keď v snímke dôjde čas, výroba sa preruší a zopakuje sa neskôr; hotové kroky sa už iba vrátia. Mimo `poCastiach` sa všetko vyrobí naraz. */
const CAKAJ = { cakaj: true }, MS = 4; let PLAN = null, vnutri = false;
/** Jeden krok. `kopia` treba, ak s výsledkom ďalej pracuje kód mimo krokov. */
export function kus(fn, kopia = false) {
  if (!PLAN || vnutri) return fn(); const P = PLAN; if (P.i === P.hotove.length) { P.od ||= performance.now(); vnutri = true; try { P.hotove.push(fn()); } finally { vnutri = false; } if (performance.now() - P.od > MS) throw CAKAJ; }
  const g = P.hotove[P.i++]; return kopia ? g.clone() : g;
}
/** Krok, ktorý je sám generátorom a delí sa na viac snímok. */
export function dlhy(G) {
  if (PLAN && !vnutri) { if (PLAN.i < PLAN.hotove.length) return PLAN.hotove[PLAN.i++].clone(); PLAN.praca = G(); throw CAKAJ; }
  const g = G(); let k; do k = g.next(); while (!k.done); return k.value;
}
export function* poCastiach(vyrob) {
  const P = { hotove: [], i: 0, praca: null, od: 0 };
  for (;;) { P.i = 0; P.od = 0; PLAN = P; try { return vyrob(); } catch (e) { if (e !== CAKAJ) throw e; } finally { PLAN = null; } yield; if (P.praca) { P.hotove.push(yield* P.praca); P.praca = null; yield; } }
}
