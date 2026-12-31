/** Konzola bez `eval`: ochrana stránky (CSP) spúšťanie textu ako kódu zakazuje a tak to má ostať. Príkazy číta malý tlmočník, ktorý vie cestu k vlastnosti, priradenie, volanie funkcie, čísla, texty, polia, objekty a počítanie. */
const ZLE = new Set(['constructor', '__proto__', 'prototype', '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__']);
const SLOVO = /[\p{L}\p{N}_$]/u;
function rozdel(s) {
  const out = []; let i = 0; while (i < s.length) {
    const c = s[i]; if (/\s/.test(c)) { i++; continue; }
    if (c === '"' || c === "'") { let t = '', j = i + 1; for (; j < s.length && s[j] !== c; j++) { if (s[j] === '\\') j++; t += s[j] ?? ''; } if (j >= s.length) throw new Error('Text nemá koncovú úvodzovku.'); out.push({ d: 'text', v: t }); i = j + 1; continue; }
    if (/\d/.test(c) || (c === '.' && /\d/.test(s[i + 1] ?? ''))) { const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i))[0]; out.push({ d: 'cislo', v: Number(m) }); i += m.length; continue; }
    if (SLOVO.test(c)) { let j = i; while (j < s.length && SLOVO.test(s[j])) j++; out.push({ d: 'meno', v: s.slice(i, j) }); i = j; continue; }
    const dva = s.slice(i, i + 2), tri = s.slice(i, i + 3); if (['===', '!=='].includes(tri)) { out.push({ d: tri }); i += 3; continue; } if (['+=', '-=', '*=', '/=', '==', '!=', '<=', '>='].includes(dva)) { out.push({ d: dva }); i += 2; continue; }
    if ('.[](){}:,;=+-*/<>'.includes(c)) { out.push({ d: c }); i++; continue; } throw new Error(`Neznámy znak: ${c}`);
  } return out;
}
const vlastnost = (o, k) => { if (o === null || o === undefined) throw new Error(`Nemá vlastnosť „${String(k)}“, lebo je ${o}.`); if (ZLE.has(String(k))) throw new Error(`„${String(k)}“ nie je povolené.`); return o[k]; };
/** Vykoná príkaz nad objektom `koren` (hra). `mena` sú skratky, ktoré majú prednosť. Vráti výsledok posledného výrazu. */
export function vykonaj(text, koren, mena = {}) {
  const T = rozdel(text); let i = 0; const je = (d) => T[i]?.d === d, vezmi = (d) => { if (!je(d)) throw new Error(`Čakám „${d}“${T[i] ? ` a našiel som „${T[i].v ?? T[i].d}“` : ' a príkaz sa skončil'}.`); return T[i++]; };
  const DVA = [[['==', '===', '!=', '!==', '<', '>', '<=', '>=']], [['+', '-']], [['*', '/']]].map((x) => x[0]);
  const POCET = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '==': (a, b) => a === b, '===': (a, b) => a === b, '!=': (a, b) => a !== b, '!==': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };
  function zaklad() {
    const t = T[i++]; if (!t) throw new Error('Príkaz sa skončil priskoro.'); if (t.d === 'cislo' || t.d === 'text') return { v: t.v }; if (t.d === '-') return { v: -cesta().v }; if (t.d === '(') { const v = vyraz(); vezmi(')'); return { v }; }
    if (t.d === '[') { const a = []; while (!je(']')) { a.push(vyraz()); if (!je(']')) vezmi(','); } i++; return { v: a }; }
    if (t.d === '{') { const o = {}; while (!je('}')) { const k = T[i++]; if (!['meno', 'text', 'cislo'].includes(k?.d) || ZLE.has(String(k.v))) throw new Error('Nesprávny názov v objekte.'); vezmi(':'); o[k.v] = vyraz(); if (!je('}')) vezmi(','); } i++; return { v: o }; }
    if (t.d !== 'meno') throw new Error(`Nerozumiem „${t.d}“.`); if (t.v === 'true' || t.v === 'false') return { v: t.v === 'true' }; if (t.v === 'null') return { v: null }; if (t.v === 'undefined') return { v: undefined };
    if (Object.hasOwn(mena, t.v)) return { v: mena[t.v] }; if (!(t.v in koren) || ZLE.has(t.v)) throw new Error(`Hra nemá „${t.v}“. Zoznam príkazov ukáže pomoc.`); return { o: koren, k: t.v, v: koren[t.v] };
  }
  function cesta() {
    let r = zaklad(); for (;;) {
      if (je('.')) { i++; const k = vezmi('meno').v; r = { o: r.v, k, v: vlastnost(r.v, k) }; } else if (je('[')) { i++; const k = vyraz(); vezmi(']'); if (!['string', 'number'].includes(typeof k)) throw new Error('V zátvorke musí byť číslo alebo text.'); r = { o: r.v, k, v: vlastnost(r.v, k) }; }
      else if (je('(')) { i++; const a = []; while (!je(')')) { a.push(vyraz()); if (!je(')')) vezmi(','); } i++; if (typeof r.v !== 'function') throw new Error(`„${r.k ?? 'hodnota'}“ sa nedá zavolať.`); r = { v: r.v.apply(r.o, a) }; } else return r;
    }
  }
  function uroven(n) { if (n === DVA.length) return cesta(); let r = uroven(n + 1); while (T[i] && DVA[n].includes(T[i].d)) { const op = T[i++].d, b = uroven(n + 1); r = { v: POCET[op](r.v, b.v) }; } return r; }
  function vyraz() { const r = uroven(0), op = T[i]?.d; if (!['=', '+=', '-=', '*=', '/='].includes(op)) return r.v; if (!r.o) throw new Error('Tomuto sa hodnota nedá priradiť.'); i++; const v = vyraz(); return (r.o[r.k] = op === '=' ? v : POCET[op[0]](r.v, v)); }
  let v; while (i < T.length) { v = vyraz(); if (i < T.length) vezmi(';'); } return v;
}
/** Návrhy na doplnenie rozpísanej cesty. */
export function doplnky(text, koren, mena = {}) {
  const m = /([\p{L}\p{N}_$]+(?:\.[\p{L}\p{N}_$]+)*\.?)$/u.exec(text); if (!m) return []; const c = m[1].split('.'), kus = c.pop(); let o = koren; if (c.length) { o = Object.hasOwn(mena, c[0]) ? mena[c[0]] : koren[c[0]]; for (const k of c.slice(1)) { if (ZLE.has(k)) return []; o = o?.[k]; } }
  if (o === null || o === undefined || typeof o !== 'object') return []; const K = new Set(c.length ? [] : Object.keys(mena)); for (let p = o; p && p !== Object.prototype && Object.getPrototypeOf(p); p = Object.getPrototypeOf(p)) for (const k of Object.getOwnPropertyNames(p)) if (!ZLE.has(k)) K.add(k);
  return [...K].filter((k) => k.startsWith(kus) && k !== kus).sort().slice(0, 40).map((k) => text.slice(0, text.length - kus.length) + k);
}
/** Čitateľný výpis hodnoty: hlboké a kruhové štruktúry sa skrátia. */
export function vypis(v, hlbka = 1, videne = new Set()) {
  if (typeof v === 'string') return hlbka === 1 ? v : JSON.stringify(v); if (typeof v === 'function') return `ƒ ${v.name || '(bez mena)'}(${v.length})`; if (v === null || typeof v !== 'object') return typeof v === 'number' && !Number.isInteger(v) ? String(Math.round(v * 1000) / 1000) : String(v);
  const meno = v.constructor?.name ?? 'Object'; if (videne.has(v)) return '(to isté)'; if (hlbka < 0) return Array.isArray(v) ? `[${v.length}]` : meno; videne = new Set(videne).add(v);
  if (Array.isArray(v) || ArrayBuffer.isView(v)) return `(${v.length}) [${Array.from(v.length > 30 ? v.slice(0, 30) : v, (x) => vypis(x, hlbka - 1, videne)).join(', ')}${v.length > 30 ? ', …' : ''}]`;
  if (v instanceof Map || meno === 'Map') return `Map(${v.size}) {${[...v].slice(0, 20).map(([a, b]) => `${vypis(a, -1)} → ${vypis(b, hlbka - 1, videne)}`).join(', ')}}`; const K = Object.keys(v); return `${meno === 'Object' ? '' : `${meno} `}{ ${K.slice(0, 60).map((k) => { let x; try { x = v[k]; } catch { x = '?'; } return `${k}: ${vypis(x, hlbka - 1, videne)}`; }).join(', ')}${K.length > 60 ? ', …' : ''} }`;
}
