/** Výroba modelu po kúskoch. Drahé kroky sú obalené v `kus` alebo sú generátorom v `dlhy`. Keď v snímke dôjde čas, výroba sa preruší a zopakuje sa neskôr; hotové kroky sa už iba vrátia. Mimo `poCastiach` sa všetko vyrobí naraz. */
export const CAS = { ms: 4 }; /* rozpočet jedného pokračovania, skúšky ho dávajú na nulu */ const CAKAJ = { cakaj: true }; let PLAN = null, vnutri = false;
/** Počas výroby po kúskoch si zapamätá aj samotný tvar: pri každom pokračovaní sa vracia jeho kópia, počítať ho znova by zdržalo viac než nový kúsok. */
export const tvar = (fn) => (...a) => (PLAN && !vnutri ? kus(() => fn(...a), true) : fn(...a));
/** Jeden krok. `kopia` treba, ak s výsledkom ďalej pracuje kód mimo krokov. */
export function kus(fn, kopia = false) {
  if (!PLAN || vnutri) return fn(); const P = PLAN; if (P.i === P.hotove.length) { P.od ||= performance.now(); vnutri = true; try { P.hotove.push(fn()); } finally { vnutri = false; } if (performance.now() - P.od > CAS.ms) throw CAKAJ; }
  const k = P.i++, g = P.hotove[k]; if (!kopia || P.minute.has(k)) return g; const c = g.clone(); P.kopie.set(c, k); return c;
}
/** Diel `g` je už zabudovaný v hotovom kroku, pri ďalších pokračovaniach ho netreba kopírovať. */
export function minuty(g) { const k = PLAN?.kopie.get(g); if (k !== undefined) PLAN.minute.add(k); }
/** Krok, ktorý je sám generátorom a delí sa na viac snímok. */
export function dlhy(G) {
  if (PLAN && !vnutri) { if (PLAN.i < PLAN.hotove.length) return kus(null, true); PLAN.praca = G(); throw CAKAJ; }
  const g = G(); let k; do k = g.next(); while (!k.done); return k.value;
}
export function* poCastiach(vyrob) {
  const P = { hotove: [], i: 0, praca: null, od: 0, kopie: new WeakMap(), minute: new Set() };
  for (;;) { P.i = 0; P.od = 0; PLAN = P; try { return vyrob(); } catch (e) { if (e !== CAKAJ) throw e; } finally { PLAN = null; } yield; if (P.praca) { P.hotove.push(yield* P.praca); P.praca = null; yield; } }
}
