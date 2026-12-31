/** Prvok stránky. Texty sa vkladajú iba ako text, nikdy ako HTML. */
export function h(znacka, vlastnosti = {}, ...deti) {
  const e = document.createElement(znacka); for (const [k, v] of Object.entries(vlastnosti ?? {})) { if (v === undefined || v === null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list' && k !== 'form') e[k] = v; else e.setAttribute(k, v); }
  e.append(...deti.flat().filter((x) => x !== null && x !== undefined && x !== false)); return e;
}
export const $ = (id) => document.getElementById(id);
let t = 0;
export function hlas(text, zle = false) { const e = $('hlaska') ?? document.querySelector('#vstup .zle') ?? $('vstup').appendChild(h('p')); if (e.id !== 'hlaska') { e.className = 'zle'; e.textContent = text; return; } e.textContent = text; e.className = zle ? 'vidno zle' : 'vidno'; clearTimeout(t); t = setTimeout(() => (e.className = ''), zle ? 9000 : 4000); }
export const tlacidlo = (text, fn, trieda = '') => h('button', { type: 'button', className: trieda, onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await fn(b); } catch (x) { hlas(x.message, true); } finally { b.disabled = false; } } }, text);
export const vyber = (popis, moznosti, hodnota, fn) => { const s = h('select', { onchange: () => fn?.(s.value) }, moznosti.map(([v, n]) => h('option', { value: v, selected: String(v) === String(hodnota) }, n))); return Object.assign(h('label', { className: 'pole' }, h('span', {}, popis), s), { vstup: s }); };
export const prepinac = (popis, zapnute, fn, pomoc) => { const i = h('input', { type: 'checkbox', checked: zapnute, onchange: () => fn(i.checked) }); return h('label', { className: 'prepinac' }, i, h('span', {}, popis, pomoc && h('small', {}, pomoc))); };
/** Posuvník s číslom. `z` je predvolená hodnota: keď sa líši, riadok sa zvýrazní a dá sa vrátiť. */
export function posuvnik(popis, { min, max, krok, def, znak = '' }, hodnota, fn) {
  const r = h('input', { type: 'range', min, max, step: krok, value: hodnota, 'aria-label': popis }), n = h('input', { type: 'number', min, max, step: krok, value: hodnota, 'aria-label': `${popis}, číslo` }), z = h('button', { type: 'button', className: 'spat', title: `Vrátiť na ${def}`, 'aria-label': `${popis}: vrátiť na ${def}` }, '↺');
  const e = h('div', { className: 'posuv' }, h('span', {}, popis), r, h('i', {}, n, znak), z), ukaz = (v) => { r.value = n.value = v; e.classList.toggle('ine', Number(v) !== def); }, daj = (v, hotovo) => { v = Math.min(max, Math.max(min, Number(v))); if (!Number.isFinite(v)) v = def; ukaz(v); fn(v, hotovo); };
  r.addEventListener('input', () => daj(r.value, false)); r.addEventListener('change', () => daj(r.value, true)); n.addEventListener('change', () => daj(n.value, true)); z.addEventListener('click', () => daj(def, true)); ukaz(hodnota); e.ukaz = ukaz; return e;
}
export const cast = (nazov, ...deti) => h('section', { className: 'cast' }, h('h2', {}, nazov), ...deti);
