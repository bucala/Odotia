/** Obrazovka dámy s pánom Gelertom: výber stávky a úrovne, doska 6 × 6 pre myš, dotyk aj klávesnicu a koniec partie. */
import dama from '../data/dama.json' with { type: 'json' };
import { GELERT, HRAC, N, hraSa, tahy, vyber } from '../quests/dama.js';
import { slovom, stavky } from '../quests/stavky.js';
import { esc } from './Hud.js';
import { purse } from './Chest.js';
import { set } from './Screens.js';

const SPIRALA = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="M24 24c0-3 5-3 5 1s-6 6-9 2 0-12 7-11 10 9 6 15-13 7-18 1"/></svg>', HVIEZDA = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path class="pln" d="M24 17l3.400 7.200 7.800 1-5.700 5.400 1.500 7.800-7-3.900-7 3.900 1.500-7.800-5.700-5.400 7.800-1z"/><path class="kor" d="M16 15l-1.500-7 4.800 3.200L24 6l4.700 5.200L33.500 8 32 15z"/></svg>';
const NAZOV = { 1: 'fialový pešiak', 2: 'fialová dáma', '-1': 'Gelertov sivý pešiak', '-2': 'Gelertova sivá dáma', 0: 'prázdne pole' }, pole = (i) => `${'ABCDEF'[i % N]}${N - Math.floor(i / N)}`;
const hlava = (g, text) => `<div class="shophead"><img src="${g.portrait('gelert')}" alt=""><div><h2>Pán Hráč Gelert</h2><p id="d-text" aria-live="polite">${esc(text)}</p></div></div>`;
let zvol = { uroven: 'pokojna', stavka: 0 };

export function ponukaScreen(g, G, done) {
  const L = stavky(g.bag, G.D); if (zvol.stavka >= L.length) zvol.stavka = 0; const znova = () => ponukaScreen(g, G, done);
  set(`<div class="veil"><div class="panel shop dama">${hlava(g, L[0] ? 'Vyber si súpera a stávku. Gelert dorovná rovnakou.' : 'Na stávku nič nemáš, hrá sa o čaj.')}${purse(g.bag)}<h3>Ako má Gelert hrať</h3><div class="tabs pre">${dama.urovne.map((u) => `<button data-u="${u.id}" aria-pressed="${u.id === zvol.uroven}">${u.nazov}</button>`).join('')}</div>${L[0] ? `<h3>Stávka</h3><div class="tabs pre stavky">${L.map((s, i) => `<button data-s="${i}" aria-pressed="${i === zvol.stavka}">${slovom(s)}</button>`).join('')}</div>` : ''}<p class="tip">Pešiak ide a skáče šikmo dopredu, dáma ľubovoľne ďaleko všetkými smermi. Skákať sa musí a dáma skáče pred pešiakom. Keď sa tá istá pozícia zopakuje tretí raz alebo ostanú iba dámy proti dáme, je remíza.</p><div class="menu"><button class="btn main" data-a="hraj">${(G.D.zacina ?? HRAC) === HRAC ? 'Hrať, začínam ja' : 'Hrať, začína Gelert'}</button><button class="btn" data-a="ok">Odísť od stola</button></div></div></div>`,
    { '[data-u]': (e) => { zvol.uroven = e.dataset.u; g.audio.play('ui'); znova(); }, '[data-s]': (e) => { zvol.stavka = +e.dataset.s; g.audio.play('ui'); znova(); }, '[data-a=hraj]': () => { G.veta = null; if (G.zacni(L[zvol.stavka], zvol.uroven)) damaScreen(g, G, done); else znova(); }, '[data-a=ok]': done });
}

export function damaScreen(g, G, done) {
  const D = G.D, H = D.hra, U = dama.urovne.find((u) => u.id === D.uroven) ?? dama.urovne[0], S = { od: -1, kam: -1, v: 0, posledny: null, fokus: (tahy(H.P, HRAC)[0]?.od ?? H.P.findIndex((f, i) => hraSa(i))), vzdat: false }; let cas = 0;
  const zije = () => document.querySelector('.dama') && D.hra === H, moje = () => (H.na === HRAC ? tahy(H.P, HRAC) : []), kon = (t) => t.cesta.at(-1);
  const odist = () => { clearTimeout(cas); done(); };
  const kresli = (daj = false) => {
    const T = moje(), skok = T[0]?.brane.length > 0, mozu = new Set(T.map((t) => t.od)), M = T.filter((t) => t.od === S.od), kamV = new Set(M.map(kon)), varianty = M.filter((t) => kon(t) === S.kam), t = varianty[S.v % (varianty.length || 1)], bere = new Set(t?.brane), cez = new Set(t?.cesta.slice(0, -1)), P = S.posledny;
    const text = S.vzdat ? 'Naozaj chceš partiu vzdať? Stávka ostane Gelertovi.' : H.na === GELERT ? 'Gelert premýšľa.' : t ? 'Potvrď ťah, alebo si vyber iný.' : S.od >= 0 ? 'Kam?' : G.veta ?? (skok ? 'Skákať sa musí. Figúrky, ktoré môžu, svietia.' : 'Si na ťahu. Figúrky, ktoré môžu ísť, svietia.');
    set(`<div class="veil"><div class="panel shop dama hra">${hlava(g, text)}<div class="doska" role="grid" aria-label="Doska dámy">${H.P.map((f, i) => { const hra = hraSa(i), c = [hra ? 'tm' : 'sv', mozu.has(i) && S.od < 0 && 'moze', i === S.od && 'od', kamV.has(i) && 'kam', i === S.kam && 'ciel', bere.has(i) && 'bere', cez.has(i) && 'cez', P && (P.od === i || P.kam === i) && 'bolo'].filter(Boolean).join(' '), pohyb = f && P?.kam === i && P.anim ? ` style="--x:${(P.od % N) - (i % N)};--y:${Math.floor(P.od / N) - Math.floor(i / N)}"` : '';
      return hra ? `<button class="${c}" data-p="${i}" aria-label="${pole(i)}, ${NAZOV[f]}${mozu.has(i) ? ', môže ísť' : ''}${kamV.has(i) ? ', sem sa dá ísť' : ''}" tabindex="${i === S.fokus ? 0 : -1}">${f ? `<span class="fig ${f > 0 ? 'fi' : 'si'}${pohyb ? ' ide' : ''}"${pohyb}>${Math.abs(f) === 2 ? HVIEZDA : SPIRALA}</span>` : ''}</button>` : `<i class="${c}"></i>`; }).join('')}</div><p class="tip">Hrá sa o: ${slovom(D.stavka)}. Úroveň: ${U.nazov}.</p><div class="menu">${S.vzdat ? '<button class="btn main" data-a="nie">Hrať ďalej</button><button class="btn" data-a="ano">Vzdať partiu</button>' : `<button class="btn ${t ? 'main' : ''}" data-a="tah" ${t ? '' : 'disabled'}>Potvrdiť ťah</button>${varianty.length > 1 ? '<button class="btn" data-a="ina">Iná cesta skoku</button>' : ''}<button class="btn" data-a="vzdaj">Vzdať</button><button class="btn" data-a="ok">Odložiť partiu</button>`}</div></div></div>`,
      { '[data-p]': (e) => tuk(+e.dataset.p), '[data-a=tah]': () => t && zahraj(t), '[data-a=ina]': () => { S.v++; kresli(); }, '[data-a=vzdaj]': () => { S.vzdat = true; kresli(); }, '[data-a=nie]': () => { S.vzdat = false; kresli(); }, '[data-a=ano]': () => { clearTimeout(cas); G.vzdaj(); koniecScreen(g, G, done); }, '[data-a=ok]': odist });
    if (P) P.anim = false; const E = document.querySelector('.doska'); E.onkeydown = sipky; if (daj) E.querySelector(`[data-p="${S.fokus}"]`)?.focus({ preventScroll: true });
  };
  const tuk = (i) => { if (H.na !== HRAC || S.vzdat) return; const T = moje(); S.fokus = i; G.veta = null; if (S.kam === i) { const L = T.filter((t) => t.od === S.od && kon(t) === i); zahraj(L[S.v % L.length]); return; } if (S.od >= 0 && T.some((t) => t.od === S.od && kon(t) === i)) { S.kam = i; S.v = 0; } else { const ide = T.some((t) => t.od === i); S.od = ide && S.od !== i ? i : -1; S.kam = -1; if (!ide && H.P[i] > 0 && T[0]?.brane.length) G.povedz('skok'); } g.audio.play('ui'); kresli(true); };
  const sipky = (e) => {
    const K = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!K) return; e.preventDefault(); e.stopPropagation(); let r = Math.floor(S.fokus / N) + K[0], c = S.fokus % N + K[1]; if (K[0]) { if (r < 0 || r >= N) return; if (!hraSa(r * N + c)) c += c + 1 < N ? 1 : -1; } else { if (c < 0 || c >= N) return; if (!hraSa(r * N + c)) c += K[1]; if (c < 0 || c >= N) return; }
    const E = e.currentTarget; E.querySelector(`[data-p="${S.fokus}"]`).tabIndex = -1; S.fokus = r * N + c; const b = E.querySelector(`[data-p="${S.fokus}"]`); b.tabIndex = 0; b.focus({ preventScroll: true });
  };
  const zahraj = (t) => { const ja = H.na === HRAC, kto = G.tah(t); if (kto === undefined) return; S.posledny = { od: t.od, kam: kon(t), anim: true }; S.od = S.kam = -1; S.v = 0; if (kto !== null) { kresli(); cas = setTimeout(() => { if (document.querySelector('.dama')) koniecScreen(g, G, done); }, 700); return; } if (ja) { G.veta = null; if (t.brane.length > 1) G.povedz('tah'); } kresli(true); if (H.na === GELERT) gelert(); };
  /** Gelert odpovie do sekundy: chvíľu sa tvári, že premýšľa, a potom naozaj počíta. */
  const gelert = () => { clearTimeout(cas); cas = setTimeout(() => { if (!zije()) return; const t = vyber(H, U); if (t) zahraj(t); }, dama.rozmysla * 1000); };
  kresli(true); if (H.na === GELERT) gelert();
}

function koniecScreen(g, G, done) {
  const { kto, stavka: s, prva } = G.vysledok, veta = prva ? '' : G.veta; G.veta = null; const vklad = !s ? 'Hralo sa o čaj.' : kto === HRAC ? `Vyhrávaš: ${slovom({ ...s, n: s.n * 2 })} aj so svojím vkladom.` : kto === GELERT ? `Gelert si berie: ${slovom(s)}.` : `Stávka sa vracia: ${slovom(s)}.`;
  set(`<div class="veil"><div class="panel shop dama">${hlava(g, veta || vklad)}<h2>${kto === HRAC ? 'Výhra' : kto === GELERT ? 'Prehra' : 'Remíza'}</h2>${veta ? `<p>${vklad}</p>` : ''}${prva ? `<p>Do denníka pribudla ozdoba: ${esc(dama.ozdoba.nazov)}.</p>` : ''}${purse(g.bag)}<div class="menu">${prva ? '' : '<button class="btn" data-a="znova">Ešte jednu</button>'}<button class="btn main" data-a="ok">Vstať od stola</button></div></div></div>`, { '[data-a=znova]': () => ponukaScreen(g, G, done), '[data-a=ok]': done });
}
