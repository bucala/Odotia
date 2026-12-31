import { $, h, hlas, tlacidlo } from './dom.js';
import { H, poSpusteni, spusti } from './hra.js';
import { N, krok, krokov, mam, nacitajZivu, obnov, zmen } from './navrh.js';
import { U, konzola, kresliUchyty, ladenie, priObnove, principy, rozhranie, skusanie, ukazSkryte, vydanie } from './casti.js';
import { rozdiely } from './github.js';
import { odhlas } from './prihlasenie.js';

/** Samotná administrácia. Spúšťa ju admin.js až po overení účtu. */
const DISPLEJE = [['pocitac', 'Počítač', 1600, 900], ['telefon', 'Telefón na šírku', 844, 390, true], ['vyska', 'Telefón na výšku', 390, 844, true], ['tablet', 'Tablet', 1180, 820, true]]; let displej = DISPLEJE[0], karta = 'skusanie', teraz = null;
const KARTY = { skusanie: ['Skúšanie', skusanie], rozhranie: ['Rozhranie', rozhranie], principy: ['Herné princípy', principy], ladenie: ['Ladenie', ladenie], konzola: ['Konzola', konzola], vydanie: ['Vydanie', vydanie] };

/** Hra v rámčeku má skutočné rozmery zvoleného displeja, celý rámček sa potom zmenší do okna. */
function rozmer() { const [, , w, v] = displej, J = $('javisko'), s = Math.min(J.clientWidth / w, J.clientHeight / v), r = $('ram').style; r.width = `${w}px`; r.height = `${v}px`; r.transform = `translate(${(J.clientWidth - w * s) / 2}px, ${(J.clientHeight - v * s) / 2}px) scale(${s})`; $('uchyty').style.setProperty('--pismo', `${12 / s}px`); $('uchyty').style.setProperty('--rohy', `${16 / s}px`); }
function dotyk() { const g = H.g; if (!g) return; const I = g.input; delete I.setTouch; I.setTouch(!!displej[4]); I.setTouch = () => {}; U.zariadenie = displej[4] ? 'dotyk' : 'pocitac'; }
function ukaz(id = karta) {
  karta = id; teraz?.koniec?.(); teraz = null; for (const b of $('karty').children) b.setAttribute('aria-selected', String(b.dataset.id === id)); const O = $('obsah');
  if (id !== 'rozhranie' && U.on) { U.on = false; H.rychlost = 1; } if (!H.g) { O.replaceChildren(h('p', {}, 'Hra sa načítava…')); return; } teraz = KARTY[id][1](); O.replaceChildren(teraz.von); O.scrollTop = 0;
}
const spat = tlacidlo('Späť', () => krok(true)), vpred = tlacidlo('Znova', () => krok(false)), stav = h('span', { className: 'stav' }), displeje = h('div', { className: 'skupina', role: 'group', 'aria-label': 'Displej' }, DISPLEJE.map((d) => h('button', { type: 'button', 'aria-pressed': String(d === displej), onclick: (e) => { displej = d; for (const b of displeje.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); rozmer(); dotyk(); if (karta === 'rozhranie') ukaz(); } }, d[1])));
$('lista').append(h('h1', {}, 'Odotia, administrácia'), displeje, spat, vpred, h('span', { className: 'medzera' }), stav, tlacidlo('Načítať hru znova', () => start()), h('a', { href: '../docs/', target: '_blank', rel: 'noopener' }, 'Živá hra'), tlacidlo('Odhlásiť', () => { odhlas(); location.reload(); }));
$('karty').append(...Object.entries(KARTY).map(([id, [n]]) => { const b = h('button', { type: 'button', role: 'tab', onclick: () => ukaz(id) }, n); b.dataset.id = id; return b; }));
function lista(hotovo = true) { if (!hotovo) return; const [a, b] = krokov(), n = H.L ? rozdiely(N.ziva, H.L.over(N.L)).length : 0; spat.disabled = !a; vpred.disabled = !b; stav.textContent = n ? `Nevydané zmeny: ${n}` : 'Bez nevydaných zmien'; }
N.zmena.add((hotovo) => { lista(hotovo); if (hotovo) teraz?.obnov?.(); }); priObnove(() => ukaz()); H.obsluha.add(kresliUchyty);
new ResizeObserver(rozmer).observe($('javisko')); addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.closest('input:not([type=range]),textarea')) { e.preventDefault(); krok(!e.shiftKey); } });
poSpusteni(() => { dotyk(); obnov(); if (U.skryte) ukazSkryte(); });
async function start() { U.on = false; H.rychlost = 1; H.g = null; ukaz(); rozmer(); try { await spusti(); await nacitajZivu().catch(() => {}); if (!mam()) zmen((L) => Object.assign(L, structuredClone(N.ziva))); lista(); ukaz(); } catch (e) { $('obsah').replaceChildren(h('p', {}, e.message), tlacidlo('Skúsiť znova', () => start())); hlas(e.message, true); } }
await start();
