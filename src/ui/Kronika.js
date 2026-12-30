/** Kronika sveta: veľká mapa a denník na jednej obrazovke. Vľavo karty úloh a zápisky, vpravo mapa. Otvára ju M, J, ťuk na minimapu aj ovládač. */
import { druhUlohy, osobna } from '../quests/Dennik.js';
import { kartyHry, pocitadlo, rub, splnenych } from '../quests/Kronika.js';
import { ZAPISKY } from './Dennik.js';
import { SLOVO, znakSvg } from './Znaky.js';
import { esc } from './Hud.js';
import { mapa, vyrez } from './mapa/VelkaMapa.js';

const SKUPINY = [['hlavne', 'Hlavné'], ['vedlajsie', 'Vedľajšie'], ['osobne', 'Osobné']], ZOSITY = [['indicie', 'Indície'], ['utoky', 'Útoky'], ['ciny', 'Činy'], ['legenda', 'Legenda']], ZAMOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10V7a6 6 0 0 1 12 0v3h1.500v12h-15V10zM9 10h6V7a3 3 0 0 0-6 0z"/></svg>';
const PRAZDNE = { vedlajsie: 'Ľudia, ktorí niečo potrebujú, majú nad hlavou zlatý znak.', osobne: 'Osobné úlohy patria iba tvojmu hrdinovi.' };
const POPIS = { hotova: 'splnená', ponuka: 'nová úloha', ina: 'iná cesta', teraz: 'prebieha' };
const LEGENDA = `<ul class="vm-leg">${[['hlavna teraz', 'ciel', 'Hlavná úloha, na ktorej si'], ['hlavna buduca', 'talk', 'Hlavná úloha, ktorá ešte len príde'], ['hlavna hotova', 'hotovo', 'Splnená úloha'], ['vedlajsia teraz', 'collect', 'Vedľajšia alebo osobná úloha'], ['ponuka ponuka', 'ponuka', 'Niekto má pre teba úlohu'], ['vedlajsia teraz', 'odmena', 'Vráť sa po odmenu']].map(([c, n, t]) => `<li><span class="vm-z ${c}"><i>${znakSvg(n)}</i></span>${t}</li>`).join('')}</ul><ul class="vm-leg">${['talk', 'kill', 'collect', 'interact', 'reach', 'escort'].map((n) => `<li><span class="vm-ik">${znakSvg(n)}</span>${SLOVO[n]}</li>`).join('')}</ul><p>Kde si ešte nebol, leží opar a z kraja vidno iba obrys. Rozplynie sa, keď tadiaľ prejdeš. Xavierova mapa ho nad svojím krajom zriedi a ukáže aj truhlice a vozy kupcov.</p>`;
let skupina = 'hlavne';

/** `O`: karta je skupina alebo zošit, zona je kraj, ktorý má mapa ukázať. */
export function kronikaScreen(g, done, O = {}) {
  const R = document.getElementById('screen'), K = kartyHry(g), moje = (s) => K[s] ?? null; let vyber = null, M = null;
  R.innerHTML = `<div class="vmapa kronika"><header class="kr-hore"><h2>Kronika sveta</h2><p>${pocitadlo(K)}</p><button class="btn" data-a="ok" aria-label="Zavrieť kroniku">✕</button></header>
    <aside class="panel vm-panel"><div class="tabs">${[...SKUPINY, ...ZOSITY].map(([id, n], i) => `<button data-f="${id}" class="${i > 2 ? 'zosit' : ''}">${n}</button>`).join('')}</div><div class="kr-detail"></div><div class="vm-telo"></div></aside>
    <section class="kr-mapa"><div class="kr-list"></div><button class="btn kr-vacsia" aria-label="Zväčšiť mapu" aria-pressed="false">⤢</button><i class="svieca a" aria-hidden="true"></i><i class="svieca b" aria-hidden="true"></i></section></div>`;
  const telo = R.querySelector('.vm-telo'), detail = R.querySelector('.kr-detail'), koren = R.querySelector('.kronika'), naMape = (k) => M?.ulohy.find((u) => u.id === k.id && (u.druh === 'hlavna') === (k.druh === 'hlavna')), najdi = (id) => [...K.hlavne, ...K.vedlajsie, ...K.osobne].find((k) => k.id === id);

  // portréty a výrezy mapy pribúdajú postupne a iba na karty, ktoré vidno
  const rad = new Set(), caka = []; let bezi = 0; const dalsi = () => { bezi = 0; const e = rad.values().next().value; if (!e) return; rad.delete(e); if (!e.isConnected) return naplanuj(); try { const u = e.dataset.kto ? null : M.ulohy.find((x) => x.id === e.dataset.kde && x.druh === 'hlavna'); if (u) { const c = vyrez(u.body[0]); if (c) e.replaceChildren(c); else caka.push(e); } else if (e.dataset.kto) { const i = new Image(); i.alt = ''; i.src = g.portrait(e.dataset.kto); e.replaceChildren(i); } } catch { /* ostane znak úlohy */ } naplanuj(); }, naplanuj = () => { if (rad.size && !bezi) bezi = setTimeout(dalsi, 24); };
  const oko = new IntersectionObserver((L) => { for (const e of L) if (e.isIntersecting) { oko.unobserve(e.target); rad.add(e.target); } naplanuj(); }, { root: telo, rootMargin: '60px' });

  const karta = (k) => {
    const zadna = rub(k), u = zadna ? null : naMape(k), znak = k.stav === 'hotova' ? 'hotovo' : k.stav === 'ponuka' ? 'ponuka' : u?.znak ?? 'ciel', cls = `kr-k ${k.druh} ${k.stav}${k === vyber ? ' vybrana' : ''}${g.life.sleduj === k.id ? ' sleduj' : ''}`;
    if (zadna) return `<button class="${cls} rub" data-u="${k.id}" aria-label="${k.stav === 'zamknuta' ? 'Zamknutá' : 'Neobjavená'} úloha ${k.cislo}"><i>${k.stav === 'zamknuta' ? ZAMOK : '?'}</i>${k.druh === 'hlavna' ? `<b>${k.cislo}</b>` : ''}</button>`;
    return `<button class="${cls}" data-u="${k.id}"><span class="kr-foto" data-kto="${esc(k.kto ?? '')}" data-kde="${k.id}">${znakSvg(znak)}</span>${k.druh === 'hlavna' ? `<b>${k.cislo}</b>` : ''}<em>${znakSvg(znak)}</em><strong>${esc(k.nazov)}</strong></button>`;
  };
  function ukazDetail() {
    const k = vyber; if (!k) { detail.innerHTML = ''; return; } const u = naMape(k), z = g.data.zones[u?.zona ?? k.zona]?.name ?? '';
    const druh = k.druh === 'hlavna' ? `Hlavná úloha ${k.cislo}` : druhUlohy(k.q), zena = g.hero.def.gender === 'f';
    const text = k.stav === 'zamknuta' ? (g.life.epilog ? 'Otvorí sa, keď pomôžeš ľuďom v zátoke.' : 'Otvorí sa až po konci príbehu.') : k.stav === 'buduca' ? (k.druh === 'hlavna' ? 'Príbeh ťa sem ešte len privedie.' : PRAZDNE[osobna(k.q) ? 'osobne' : 'vedlajsie']) : k.stav === 'ina' ? 'Tvoj príbeh sa skončil inou cestou.' : k.stav === 'hotova' ? (k.druh === 'hlavna' ? 'Splnená.' : `Splnená. ${zena ? 'Pomohla' : 'Pomohol'} si: ${g.nameOf(k.q.giver)}.`) : u?.text ?? '';
    detail.innerHTML = `<div class="vm-karta ${k.druh} ${k.stav}"><small>${druh}${rub(k) && k.druh !== 'hlavna' || k.stav === 'zamknuta' ? '' : ` · ${esc(z)}`} · ${rub(k) ? (k.stav === 'zamknuta' ? 'zamknutá' : 'neobjavená') : k.stav === 'teraz' ? (SLOVO[u?.znak] ?? POPIS.teraz) : POPIS[k.stav]}</small>${rub(k) ? '' : `<h3>${esc(k.nazov)}</h3>`}<p>${esc(text)}</p>${k.druh !== 'hlavna' && k.stav === 'teraz' ? `<button class="btn" data-s="${k.id}" aria-pressed="${g.life.sleduj === k.id}">${g.life.sleduj === k.id ? 'Prestať sledovať' : 'Sledovať'}</button>` : ''}</div>`;
    const s = detail.querySelector('[data-s]'); if (s) s.onclick = () => { g.ukaz.pripni(k.id); g.audio.play('ui'); for (const e of M.ulohy) if (e.druh === 'vedlajsia') e.rad = g.life.sleduj === e.id ? 1 : 2; ukazDetail(); telo.querySelectorAll('.kr-k').forEach((e) => e.classList.toggle('sleduj', e.dataset.u === g.life.sleduj)); M.zoskup(); };
  }
  const oznac = () => telo.querySelectorAll('.kr-k').forEach((e) => { const on = e.dataset.u === vyber?.id; e.classList.toggle('vybrana', on); if (on) e.scrollIntoView({ block: 'nearest' }); });
  function kresli() {
    R.querySelectorAll('[data-f]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.f === skupina)); oko.disconnect(); rad.clear(); const L = moje(skupina);
    if (!L) { telo.innerHTML = skupina === 'legenda' ? LEGENDA : ZAPISKY[skupina](g); detail.innerHTML = ''; telo.scrollTop = 0; telo.querySelectorAll('[data-farba]').forEach((e) => { e.onclick = () => { g.ext.ciny.prefarbi(e.dataset.farba); kresli(); }; }); return; }
    telo.innerHTML = `${skupina === 'osobne' ? `<p class="vm-stav">Osobné ${splnenych(L)}/${L.length}</p>` : ''}${skupina === 'hlavne' && !g.quests.current || skupina === 'vedlajsie' ? ZAPISKY.navyse(g) : ''}<div class="kr-karty">${L.map(karta).join('')}</div>`; telo.scrollTop = 0;
    telo.querySelectorAll('[data-u]').forEach((e) => { e.onclick = () => { g.audio.play('ui'); zvol(najdi(e.dataset.u)); M.ukaz(naMape(vyber)); }; }); telo.querySelectorAll('.kr-foto').forEach((e) => oko.observe(e)); ukazDetail(); oznac();
  }
  /** Vyberie kartu a podľa potreby prepne jej skupinu. */
  function zvol(k) { const s = SKUPINY.find(([id]) => K[id].includes(k))[0]; vyber = k; if (s !== skupina) { skupina = s; kresli(); } else { ukazDetail(); oznac(); } }
  const prepni = (s) => { skupina = s; if (vyber && !moje(s)?.includes(vyber)) vyber = null; vyber ??= moje(s)?.find((k) => k.stav === 'teraz') ?? null; kresli(); M.zoskup(); };

  M = mapa(g, R.querySelector('.kr-list'), { skupina: () => skupina, vybrana: () => vyber && naMape(vyber), na: (L) => { const k = najdi(L[0].id); if (!k) return; if (koren.classList.contains('siroka')) R.querySelector('.kr-vacsia').click(); zvol(k); } }, O.zona);
  R.querySelectorAll('[data-f]').forEach((e) => { e.onclick = () => { g.audio.play('page'); prepni(e.dataset.f); }; }); R.querySelector('[data-a=ok]').onclick = done;
  R.querySelector('.kr-vacsia').onclick = (e) => { const on = koren.classList.toggle('siroka'); e.currentTarget.setAttribute('aria-pressed', on); g.audio.play('ui'); M.velkost(); };
  const zavri = g.shut; g.shut = () => { zavri(); oko.disconnect(); rad.clear(); clearTimeout(bezi); };
  M.hotovo.then(() => { for (const e of caka.splice(0)) rad.add(e); naplanuj(); });
  prepni(O.karta ?? (moje(skupina) ? skupina : 'hlavne'));
}
