/** Karta s cestami hrdinu vo vylepšeniach a dielňa: Radimovo zlepšovanie výbavy a Agátin kotlík. */
import { esc } from './Hud.js';
import { set } from './Screens.js';
import { cestyPre, preco, vratit } from '../combat/cesty.js';
import { DIELNA, cena, naPase, smie, uroven } from '../quests/Dielna.js';
import { itemIcon, purse } from './Chest.js';

const slovo = (n, a, b, c) => `${n} ${n === 1 ? a : n > 1 && n < 5 ? b : c}`;
const DOVOD = { poradie: 'Najprv sa nauč predošlý krok.', jedno: 'Majstrovstvo môžeš mať iba jedno. Cestu si môžeš zmeniť.', body: '' };
export function cestaTelo(g) {
  const p = g.prog, H = g.hero.id, ma = p.cesta ?? {}; return `<div class="cesty">${cestyPre(H).map((c) => `<section><h3>${esc(c.nazov)}</h3><p class="tip">${esc(c.popis)}</p>${c.uzly.map((u) => { const d = preco(H, ma, p.points, u.id); return `<div class="uzol ${ma[u.id] ? 'mam' : ''} ${u.majster ? 'majster' : ''}"><div><strong>${esc(u.nazov)}</strong><span>${esc(u.popis)}${DOVOD[d] && !ma[u.id] && u.majster && d === 'jedno' ? ` ${DOVOD[d]}` : ''}</span></div>${ma[u.id] ? '<b class="ano">Naučené</b>' : `<button class="btn" data-c="${u.id}" ${d ? 'disabled' : ''} aria-label="Naučiť sa: ${esc(u.nazov)}" title="${DOVOD[d] ?? ''}">${slovo(u.cena, 'bod', 'body', 'bodov')}</button>`}</div>`; }).join('')}</section>`).join('')}</div>${vratit(H, ma) ? `<button class="btn" data-a="znova" ${g.fighting ? 'disabled' : ''}>Vrátiť body z ciest</button>` : ''}`;
}
export const cestaBinds = (g, again) => ({ '[data-c]': (e) => { if (g.ext.nauc(e.dataset.c)) again(); }, '[data-a=znova]': () => { g.ext.zabudni(); again(); } });

const RUDA = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17l3-9 6-4 7 3 2 8-5 5H7z" fill="#8a94a6" stroke="#2c323e" stroke-width="1.600" stroke-linejoin="round"/><path d="M6 8l5 4 8-5M11 12l-3 8M11 12l6 7" fill="none" stroke="#dfe6f0" stroke-width="1.100"/></svg>', BYL = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c0-8 0-12 1-18M12 14C6 14 4 10 4 6c5 0 8 3 8 8zM13 11c5 0 7-3 7-7-5 0-7 2-7 7z" fill="#6aa84f" stroke="#234018" stroke-width="1.500" stroke-linejoin="round"/></svg>';
export const surovinyRow = (b) => `<span title="Ruda">${RUDA}${b.mat.ruda}</span><span title="Byliny">${BYL}${b.mat.byliny}</span>`;
export const flasa = (f) => `<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6v5l4 9a4 4 0 0 1-4 6H9a4 4 0 0 1-4-6l4-9z" fill="#dfe8f0" fill-opacity=".35" stroke="#2c323e" stroke-width="1.500" stroke-linejoin="round"/><path d="M7.500 13h9l1.600 3.800A3 3 0 0 1 15 20.500H9a3 3 0 0 1-3-3.700z" fill="${f}"/><path d="M9 2h6v2.500H9z" fill="#8a5a2c"/></svg>`;
const hviezdy = (n) => Array.from({ length: DIELNA.max }, (_, i) => `<i class="${i < n ? 'je' : ''}">◆</i>`).join(''), pctB = (slot) => ({ weapon: '+5 % poškodenie', outfit: '+5 % zdravie', spell: '3 % kratšie čakanie' }[slot]);
/** Radimova kováčňa: zlepšovanie toho, čo má hrdina na sebe. */
export function kovacTelo(g) {
  const b = g.bag; return `${Object.entries(b.on).map(([slot, id]) => { const it = b.get(id), c = cena(b, id), can = c && b.coins >= c.coins && b.mat.ruda >= c.ruda; return `<div class="ware mini"><div class="tile t${it.tier}">${itemIcon(it)}</div><div><strong>${esc(it.name)} <small class="hv" aria-label="Úroveň ${uroven(b, id)} z ${DIELNA.max}">${hviezdy(uroven(b, id))}</small></strong><span>${c ? `Ďalšia úroveň: ${pctB(slot)}` : 'Lepšie sa to už nedá.'}</span></div><button class="btn" ${can ? `data-l="${id}"` : 'disabled'}>${c ? `${c.coins} mincí, ${c.ruda} ruda`.replace(/(\d+) ruda$/, (_, n) => slovo(+n, 'ruda', 'rudy', 'rúd')) : 'Hotové'}</button></div>`; }).join('')}`;
}
export function kotlikScreen(g, done, note) {
  const b = g.bag, S = DIELNA.slova, who = g.ext.kotlik; set(`<div class="veil"><div class="panel shop"><div class="shophead"><img src="${g.portrait(who)}" alt=""><div><h2>Bylinkársky kotlík</h2><p>${esc(note ?? S.agata.text)}</p></div></div>${purse(b)}${Object.entries(DIELNA.elixiry).map(([id, E]) => `<div class="ware mini">${flasa(E.farba)}<div><strong>${esc(E.nazov)} <small>máš ${b.elix[id] ?? 0} z ${DIELNA.najviac}</small></strong><span>${esc(E.popis)}</span></div><button class="btn" ${smie(b, id) ? `data-e="${id}"` : 'disabled'}>${slovo(E.ceny.coins, 'minca', 'mince', 'mincí')}, ${slovo(E.ceny.byliny, 'bylina', 'byliny', 'bylín')}</button></div>`).join('')}<p class="tip">Elixír vypiješ počas hry, vybrať si ho môžeš vo výbave. ${esc(DIELNA.suroviny.byliny.text)}</p><div class="menu"><button class="btn main" data-a="ok">Odísť</button></div></div></div>`, { '[data-e]': (e) => { if (g.ext.uvar(e.dataset.e)) kotlikScreen(g, done, S.uvarene.text); }, '[data-a=ok]': done });
}
/** Elixíry vo výbave: ťuknutím sa vyberie ten, ktorý bude na páse. */
export const elixRow = (b) => { const E = Object.entries(DIELNA.elixiry).filter(([id]) => b.elix[id] > 0), on = naPase(b); return E.length ? `<div class="vrecko" role="group" aria-label="Elixíry">${E.map(([id, x]) => `<button data-x="${id}" aria-pressed="${id === on}" aria-label="${esc(x.nazov)}" title="${esc(x.nazov)}: ${esc(x.popis)}">${flasa(x.farba)}<b>${b.elix[id]}</b></button>`).join('')}</div>` : ''; };
