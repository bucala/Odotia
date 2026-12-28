/** Denník: úlohy, indície, príbeh a družina. Riešenia hádaniek v ňom nie sú, iba to, čo hrdina čítal a počul. */
import { esc } from './Hud.js';
import { set } from './Screens.js';
import { DENNIK, indicie, pocet, rozrobene, splnene } from '../quests/Dennik.js';
import { PORADIE, ROZKAZY } from '../combat/rozkazy.js';
import spolu from '../data/spolu.json';
import { characters } from '../data/index.js';

let karta = 'ulohy';
const kraj = (g, z) => esc(g.data.zones[z]?.name ?? ''), blok = (nadpis, text, pod = '', cls = '') => `<div class="zapis ${cls}"><strong>${esc(nadpis)}</strong>${pod ? `<small>${esc(pod)}</small>` : ''}<p>${text}</p></div>`;
const stav = (g) => ({ flags: g.flags, side: g.quests.side, po: (id) => g.quests.step > g.data.stepOf(id) });
const TELO = {
  ulohy(g) {
    const Q = g.quests, c = Q.current, R = rozrobene(Q), n = splnene(Q).length;
    return `${c ? blok(c.title, esc(c.objective.text), `Hlavná úloha · ${g.data.zones[c.zone].name}`, 'hlavna') : blok(...g.ext.epilog(), 'hlavna')}${R.map((q) => { const s = Q.side[q.id], m = Q.need(q.objective); return blok(q.title, s.state === 'return' ? `Hotovo. Vráť sa po odmenu: ${esc(g.nameOf(q.giver))}.` : `${esc(q.objective.text)}${m > 1 ? ` <b>${s.n || s.free?.length || 0}/${m}</b>` : ''}`, `Vedľajšia úloha · ${g.data.zones[q.zone].name}`); }).join('')}${g.thief?.text ? blok(g.thief.cfg.title, esc(g.thief.text), 'Vedľajšia úloha') : ''}${R.length ? '' : '<p class="tip">Žiadna vedľajšia úloha nie je rozrobená. Ľudia, ktorí niečo potrebujú, majú nad hlavou zlatý znak.</p>'}<p class="tip">Splnené vedľajšie úlohy: ${n}</p>`;
  },
  indicie(g) {
    const S = stav(g), L = indicie(S); return `${L.map((c) => `<div class="zapis ${c.hotova ? 'hotova' : ''}"><strong>${esc(c.nazov)}</strong><small>${kraj(g, c.kraj)}${c.hotova ? ' · Vyriešené' : ''}</small>${c.zapisy.map((z) => `<p><em>${esc(z.od)}</em>„${esc(z.text)}“</p>`).join('')}</div>`).join('') || '<p class="tip">Zatiaľ tu nič nie je. Keď si prečítaš starý nápis alebo nájdeš cudzí list, zapíše sa sem sám.</p>'}<p class="tip">Odhalené tajné miesta: ${pocet(S)} z ${DENNIK.tajomstva.length}</p>`;
  },
  pribeh(g) { const Q = g.quests, L = Q.data.main.slice(0, Q.step).reverse(), T = splnene(Q); return `<ol class="kroky">${L.map((q) => `<li>${esc(q.title)}<small>${kraj(g, q.zone)}</small></li>`).join('') || '<li>Príbeh sa práve začína.</li>'}</ol>${T.length ? `<h3>Komu si pomohol</h3><ol class="kroky">${T.map((q) => `<li>${esc(q.title)}<small>${esc(g.nameOf(q.giver))}</small></li>`).join('')}</ol>` : ''}`.replace('Komu si pomohol', g.hero.def.gender === 'f' ? 'Komu si pomohla' : 'Komu si pomohol'); },
  druzina(g) {
    const r = g.combat.rozkaz, vie = g.life.spolu ?? {}; return `<h3>Rozkaz družine</h3><div class="tabs pre">${PORADIE.map((k) => `<button data-r="${k}" aria-pressed="${k === r}">${ROZKAZY[k].nazov}</button>`).join('')}</div><p class="tip">${ROZKAZY[r].popis}</p><h3>Spoločné útoky</h3>${Object.entries(spolu.dvojice).map(([k, D]) => { const [a, b] = k.split('+').map((id) => characters[id].name), moje = k.split('+').includes(g.hero.id); return blok(D.nazov, `${esc(D.popis)} ${moje ? esc(D.ako) : ''}`, `${a} a ${b}${vie[D.id] ? ` · ${vie[D.id]}×` : ''}${moje ? '' : ' · iba keď hráš za jedného z nich'}`, moje ? '' : 'hotova'); }).join('')}`;
  },
};
export function dennikScreen(g, done, k = karta) {
  karta = k; const again = () => { const t = document.querySelector('.setbody')?.scrollTop ?? 0; dennikScreen(g, done); document.querySelector('.setbody').scrollTop = t; };
  set(`<div class="veil"><div class="panel settings dennik"><h2>Denník</h2><div class="tabs">${[['ulohy', 'Úlohy'], ['indicie', 'Indície'], ['pribeh', 'Príbeh'], ['druzina', 'Družina']].map(([id, n]) => `<button data-k="${id}" aria-pressed="${id === karta}">${n}</button>`).join('')}</div><div class="setbody">${TELO[karta](g)}</div><div class="menu"><button class="btn main" data-a="ok">Zavrieť denník</button></div></div></div>`, { '[data-k]': (e) => { g.audio.play('page'); dennikScreen(g, done, e.dataset.k); }, '[data-r]': (e) => { g.ext.rozkaz(e.dataset.r, true); again(); }, '[data-a=ok]': done });
}
