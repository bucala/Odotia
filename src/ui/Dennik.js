/** Zápisky v Kronike sveta: indície, spoločné útoky a čo k úlohám patrí navyše. Riešenia hádaniek v ňom nie sú, iba to, čo hrdina čítal a počul. */
import { esc } from './Hud.js';
import { farby, pocty, splneny } from '../quests/Ciny.js';
import { Z } from '../quests/pokoj.js';
import { DENNIK, indicie, pocet } from '../quests/Dennik.js';
import spolu from '../data/spolu.json';
import { characters } from '../data/index.js';

const kraj = (g, z) => esc(g.data.zones[z]?.name ?? ''), blok = (nadpis, text, pod = '', cls = '') => `<div class="zapis ${cls}"><strong>${esc(nadpis)}</strong>${pod ? `<small>${esc(pod)}</small>` : ''}<p>${text}</p></div>`;
const stav = (g) => ({ flags: g.flags, side: g.quests.side, po: (id) => g.quests.step > g.data.stepOf(id) });
export const ZAPISKY = {
  /** Čo nemá vlastnú kartu: hra po príbehu, zlodej v uliciach a ozdoba od pána Gelerta. */
  navyse(g) { const I = g.ext.gelert?.ihla; return `${g.quests.current ? '' : blok(...g.ext.epilog(), 'hlavna')}${g.thief?.text ? blok(g.thief.cfg.title, esc(g.thief.text), 'Vedľajšia úloha') : ''}${I ? blok(I.nazov, esc(I.text), 'Ozdoba', 'hotova') : ''}`; },
  indicie(g) {
    const S = stav(g), L = indicie(S); return `${L.map((c) => `<div class="zapis ${c.hotova ? 'hotova' : ''}"><strong>${esc(c.nazov)}</strong><small>${kraj(g, c.kraj)}${c.hotova ? ' · Vyriešené' : ''}</small>${c.zapisy.map((z) => `<p><em>${esc(z.od)}</em>„${esc(z.text)}“</p>`).join('')}</div>`).join('') || '<p class="tip">Zatiaľ tu nič nie je. Keď si prečítaš starý nápis alebo nájdeš cudzí list, zapíše sa sem sám.</p>'}<p class="tip">Odhalené tajné miesta: ${pocet(S)} z ${DENNIK.tajomstva.length}</p>`;
  },
  ciny(g) {
    const P = pocty(g), L = Z.ciny.zoznam, M = g.life.ciny ?? {}, n = L.filter((c) => M[c.id]).length, moje = farby(n), dalsia = Z.ciny.farby.find(([, , od]) => od > n); return `<h3>${Z.ciny.titul}: ${n}/${L.length}</h3><div class="farby" role="group" aria-label="Farba odevu">${moje.map(([f, t]) => `<button data-farba="${f}" class="f-${f ? f.replace('.', '') : 'x'}" aria-pressed="${(g.life.farba ?? '') === f}">${esc(t)}</button>`).join('')}</div><p class="tip">${dalsia ? `Ďalšia farba odevu príde po ${dalsia[2]}. čine.` : 'Všetky farby odevu sú tvoje.'}</p>${L.map((c) => blok(c.nazov, esc(c.popis), M[c.id] ? 'Splnené' : c.pocet ? `${Math.min(P[c.pocet], c.n)} z ${c.n}` : '', splneny(c, g, P) ? 'hotova' : '')).join('')}`;
  },
  utoky(g) {
    const vie = g.life.spolu ?? {}; return `<h3>Spoločné útoky</h3>${Object.entries(spolu.dvojice).map(([k, D]) => { const [a, b] = k.split('+').map((id) => characters[id].name), moje = k.split('+').includes(g.hero.id); return blok(D.nazov, `${esc(D.popis)} ${moje ? esc(D.ako) : ''}`, `${a} a ${b}${vie[D.id] ? ` · ${vie[D.id]}×` : ''}${moje ? '' : ' · iba keď hráš za jedného z nich'}`, moje ? '' : 'hotova'); }).join('')}`;
  },
};
