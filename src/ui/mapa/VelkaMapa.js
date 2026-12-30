/** Veľká mapa kráľovstva (kláves M, tlačidlo VIEW alebo ťuk na minimapu): ťahanie, približovanie, opar nad nepoznaným a všetky úlohy. */
import { reached } from '../../data/index.js';
import { hlavne, miesta, rozrobene, typ } from '../../quests/Ukazovatele.js';
import { druhUlohy, osobna } from '../../quests/Dennik.js';
import { kraj } from '../../quests/Quests.js';
import { SLOVO, znakSvg } from '../Znaky.js';
import { esc } from '../Hud.js';
import { miera, snimka, uprac } from './snimky.js';
import { JAMY, KRAJINA, LIST, POLOHA, hustota, kdeStuha, medailon, naList, napis, nazvy, opar, podklad, ram, stuha, tajne, treba } from './kralovstvo.js';

const [X0, Z0, W, H] = LIST, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let sklad = null, filter = 'hlavne';

/** Úlohy, ktoré na mapu patria, aj s miestom na liste. Miesta budúcich úloh vidno, ich obsah nie. */
export function ulohy(g) {
  const Q = g.quests, L = [], zones = g.data.zones, U = g.ukaz, stred = (B) => B.reduce(([a, b], [x, z]) => [a + x / B.length, b + z / B.length], [0, 0]);
  for (const { q, i, stav, tajna } of hlavne(Q)) { const z = tajna ? 'podsvetie' : q.zone, B = tajna ? [[0, 62]] : stav === 'teraz' ? U.zostava(q) : miesta(zones, q); if (!B.length) continue; L.push({ id: q.id, q, druh: 'hlavna', stav, cislo: i + 1, znak: stav === 'hotova' ? 'hotovo' : typ(q), nazov: tajna ? '???' : q.title, zona: z, body: (stav === 'teraz' ? B : [stred(B)]).map((b) => naList(z, ...b)), text: stav === 'teraz' ? (q.objective.text ?? '') : stav === 'hotova' ? 'Splnená' : tajna ? 'Čo je ďalej, zatiaľ nikto nevie.' : 'Príbeh ťa sem ešte len privedie.', rad: stav === 'teraz' ? 0 : stav === 'buduca' ? 4 : 5 }); }
  for (const q of rozrobene(Q)) { const s = Q.side[q.id], B = U.zostava(q); L.push({ id: q.id, q, druh: 'vedlajsia', stav: 'teraz', znak: typ(q, s), nazov: q.title, zona: kraj(q, s), body: B.map((b) => naList(kraj(q, s), ...b)), text: s.state === 'return' ? 'Vráť sa po odmenu.' : `${g.ext.text(q.id) || (s.n && q.objective.text2) || q.objective.text}${q.objective.count > 1 ? ` (${s.n ?? 0}/${q.objective.count})` : ''}`, rad: g.life.sleduj === q.id ? 1 : 2 }); }
  for (const q of U.ponuky()) if (g.life.mapa?.[q.zone] && !tajne.has(q.zone)) L.push({ id: q.id, q, druh: 'ponuka', stav: 'ponuka', znak: 'ponuka', nazov: q.title, zona: q.zone, body: U.zadavatel(q).map((b) => naList(q.zone, ...b)), text: `Porozprávaj sa: ${g.nameOf(q.giver)}`, rad: 3 });
  return L;
}
/** Podklad sa pamätá, kým sa nezmení počet videných miest. Zábery po zložení uvoľní, okrem toho, ktorý má minimapa. */
async function listy(g, S) {
  const M = g.life.mapa ?? {}, videne = (z) => !!M[z], k = `${S}|${Object.keys(POLOHA).filter((z) => videne(z) && (medailon(z) || JAMY.includes(z)))}`;
  if (sklad?.k !== k) { const T = treba(videne), F = await Promise.all(T.map(snimka)), foto = Object.fromEntries(T.map((z, i) => [z, F[i]])); await document.fonts?.load('700 20px Cinzel').catch(() => {}); sklad = { k: F.every(Boolean) ? k : '', dole: podklad(g.data.zones, S, videne, foto, miera), hore: ram(Math.min(S, 3)) }; uprac(g.zone.id); }
  const o = opar(Math.min(S, 2), hustota(g.data.zones, M, g.life.mapy ?? [])); return [sklad.dole, o, popisy(g, S, videne), sklad.hore];
}
/** Názvy: kraje na stuhách, miesta iba tam, kde už hrdina bol alebo má kúpenú mapu. */
function popisy(g, S, videne) {
  const c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); const x = c.getContext('2d'); x.scale(S, S); x.translate(-X0, -Z0); x.imageSmoothingQuality = 'high'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const zones = g.data.zones, T = [];
  const text = (s, a, b, v = 3.7, col) => { x.font = `700 ${v}px Cinzel, Georgia, serif`; const w = x.measureText(s).width / 2 + 1; for (const o of [0, 4.6, -4.6, 9, -9, 13.5]) { if (T.some((q) => Math.abs(q[0] - a) < q[2] + w && Math.abs(q[1] - b - o) < 4.4)) continue; T.push([a, b + o, w]); napis(x, s, a, b + o, v, col); return; } };
  for (const z of [...KRAJINA, ...JAMY]) if (videne(z)) { const mam = g.life.mapy?.includes(z); for (const [a, b, s] of nazvy(z, zones[z])) { if (mam || g.ext.prieskum.pozna(z, a, b)) { const [p, q] = naList(z, a, b); text(s, p, q); } }
    if (!mam) continue; for (const who of ['xavier', 'dzafar']) { const s = g.life.traders?.[who], q = g.data.life.traders[who].spots[s?.i ?? 0]; if (s && q[0] === z) { const [a, b] = naList(z, q[1], q[2]); x.fillStyle = who === 'xavier' ? '#5fe0b4' : '#ff9ccb'; x.strokeStyle = '#10131d'; x.lineWidth = 0.8; x.beginPath(); x.arc(a, b, 1.7, 0, 7); x.stroke(); x.fill(); text(who === 'xavier' ? 'Xavierov voz' : 'Džafarov voz', a, b + 4, 3, x.fillStyle); } }
    for (const q of g.bag.in(z)) if (!q.locked && !g.bag.opened(q)) { const [a, b] = naList(z, ...q.pos); x.fillStyle = '#ffc84a'; x.strokeStyle = '#1a1208'; x.lineWidth = 0.6; x.fillRect(a - 1.5, b - 1.1, 3, 2.2); x.strokeRect(a - 1.5, b - 1.1, 3, 2.2); } }
  // prechody, ktoré sú už otvorené
  for (const z of [...KRAJINA, ...JAMY]) if (videne(z)) for (const p of zones[z].portals) { if (p.guard || !g.isOpen(p) || !reached(g.quests.step, p.after) || tajne.has(p.to)) continue; const [a, b] = naList(z, ...p.pos); x.fillStyle = '#5ab4ff'; x.strokeStyle = '#f0e2ba'; x.lineWidth = 0.9; x.beginPath(); x.arc(a, b, 1.6, 0, 7); x.stroke(); x.fill(); }
  for (const z in POLOHA) if (KRAJINA.includes(z) || videne(z)) stuha(x, zones[z].name, ...kdeStuha(z), medailon(z) ? 38 : 64);
  return c;
}

export function mapaScreen(g, done, zona) {
  const R = document.getElementById('screen'), S = g.input.touch ? 3 : 4, vsetky = ulohy(g), PX = 4; let k = 1, tx = 0, ty = 0, vyber = null, znaky = [];
  R.innerHTML = `<div class="vmapa"><div class="okno" aria-label="Mapa kráľovstva"><div class="list" style="width:${W * PX}px;height:${H * PX}px"></div><p class="nacitaj">Rozbaľujem mapu…</p></div>
    <div class="vm-lista"><button class="btn" data-z="ja" title="Kde som">${znakSvg('reach')}<span>Kde som</span></button><button class="btn" data-z="ciel" title="Hlavná úloha">${znakSvg('ciel')}<span>Úloha</span></button><button class="btn kr" data-z="plus" aria-label="Priblížiť">+</button><button class="btn kr" data-z="minus" aria-label="Oddialiť">−</button></div>
    <aside class="panel vm-panel"><div class="tabs"><button data-f="hlavne">Hlavné</button><button data-f="vedlajsie">Vedľajšie</button><button data-f="legenda">Legenda</button></div><div class="vm-telo"></div><div class="menu"><button class="btn main" data-a="ok">Späť do hry</button></div></aside></div>`;
  const okno = R.querySelector('.okno'), list = R.querySelector('.list'), telo = R.querySelector('.vm-telo'), r0 = () => okno.getBoundingClientRect();
  const najmensi = () => { const b = r0(); return Math.min(b.width / (W * PX), b.height / (H * PX)); }, poloz = () => { const b = r0(), w = W * PX * k, h = H * PX * k; tx = w < b.width ? (b.width - w) / 2 : clamp(tx, b.width - w, 0); ty = h < b.height ? (b.height - h) / 2 : clamp(ty, b.height - h, 0); list.style.transform = `translate(${tx}px,${ty}px) scale(${k})`; list.style.setProperty('--k', (1 / k) * clamp(0.62 + k * 0.7, 0.72, 1)); };
  const zoom = (f, cx, cy) => { const b = r0(); cx ??= b.width / 2; cy ??= b.height / 2; const n = clamp(k * f, najmensi(), 3), q = n / k; tx = cx - (cx - tx) * q; ty = cy - (cy - ty) * q; k = n; poloz(); zoskup(); };
  const na = (x, z, nk) => { const b = r0(); if (nk) k = clamp(nk, najmensi(), 3); tx = b.width / 2 - (x - X0) * PX * k; ty = b.height / 2 - (z - Z0) * PX * k; poloz(); zoskup(); };
  const bod = (x, z) => `left:${((x - X0) * PX).toFixed(1)}px;top:${((z - Z0) * PX).toFixed(1)}px`;
  /** Úlohy blízko seba sa na oddialenej mape zlejú do jedného znaku s počtom. */
  let kluc = 0; function zoskup(nutne) {
    const q = Math.round(Math.log2(k) * 5); if (q === kluc && !nutne) return; kluc = q; const D = 34 / (k * PX), G = []; const L = vsetky.filter((u) => u.stav !== 'hotova' || filter === 'hlavne' || u === vyber).sort((a, b) => (a === vyber ? -1 : b === vyber ? 1 : a.rad - b.rad || (a.stav === 'hotova' ? b.cislo - a.cislo : a.cislo - b.cislo)));
    for (const u of L) { u.body.forEach(([x, z], i) => { const s = G.find((n) => Math.hypot(n.x - x, n.z - z) < D); if (s) { if (!s.L.includes(u)) s.L.push(u); } else G.push({ x, z, L: [u], i }); }); }
    list.querySelectorAll('.vm-z').forEach((e) => e.remove()); znaky = G; list.insertAdjacentHTML('beforeend', G.map((n, i) => { const u = n.L[0]; return `<button class="vm-z ${u.druh} ${u.stav}${n.L.includes(vyber) ? ' vybrana' : ''}" data-n="${i}" style="${bod(n.x, n.z)}" aria-label="${esc(u.nazov)}${n.L.length > 1 ? ` a ďalšie úlohy: ${n.L.length - 1}` : ''}" title="${esc(u.nazov)}"><i>${znakSvg(u.znak)}</i>${u.druh === 'hlavna' && u.stav !== 'teraz' && n.L.length < 2 ? `<b>${u.cislo}</b>` : ''}${n.L.length > 1 ? `<b class="viac">${n.L.length}</b>` : ''}</button>`; }).join(''));
    list.querySelectorAll('.vm-z').forEach((e) => { e.onclick = () => { if (tah > 8) return; const n = znaky[e.dataset.n]; g.audio.play('ui'); if (n.L.length > 1 && k < 2.6) { na(n.x, n.z, Math.max(k * 2, 0.9)); } if (n.L.length > 1) karta(n.L); else zvol(n.L[0]); }; });
  }
  const riadok = (u) => `<button class="vm-u ${u.druh} ${u.stav}${u === vyber ? ' vybrana' : ''}" data-u="${u.druh}:${u.id}"><i>${u.druh === 'hlavna' && u.stav === 'buduca' ? u.cislo : znakSvg(u.znak)}</i><span><strong>${esc(u.nazov)}</strong><small>${esc(g.data.zones[u.zona].name)} · ${u.stav === 'hotova' ? 'splnená' : u.stav === 'buduca' ? 'čaká' : u.stav === 'ponuka' ? 'nová úloha' : `${osobna(u.q) ? 'osobná · ' : ''}${SLOVO[u.znak] ?? 'prebieha'}`}</small></span></button>`;
  const detail = (u) => `<div class="vm-karta ${u.druh} ${u.stav}"><small>${u.druh === 'hlavna' ? `Hlavná úloha ${u.cislo}` : u.druh === 'ponuka' ? 'Niekto potrebuje pomoc' : u.q ? druhUlohy(u.q) : 'Vedľajšia úloha'}</small><h3>${esc(u.nazov)}</h3><p>${esc(u.text)}</p>${u.druh === 'vedlajsia' ? `<button class="btn" data-s="${u.id}" aria-pressed="${g.life.sleduj === u.id}">${g.life.sleduj === u.id ? 'Prestať sledovať' : 'Sledovať'}</button>` : ''}</div>`;
  const viazat = () => { telo.querySelectorAll('[data-u]').forEach((e) => { e.onclick = () => { g.audio.play('ui'); zvol(vsetky.find((u) => `${u.druh}:${u.id}` === e.dataset.u), true); }; }); telo.querySelectorAll('[data-s]').forEach((e) => { e.onclick = () => { g.ukaz.pripni(e.dataset.s); g.audio.play('ui'); for (const u of vsetky) if (u.druh === 'vedlajsia') u.rad = g.life.sleduj === u.id ? 1 : 2; obsah(); zoskup(true); }; }); };
  function obsah() {
    R.querySelectorAll('[data-f]').forEach((e) => e.setAttribute('aria-pressed', e.dataset.f === filter)); const L = vsetky.filter((u) => (filter === 'hlavne') === (u.druh === 'hlavna')), hot = vsetky.filter((u) => u.druh === 'hlavna' && u.stav === 'hotova').length;
    if (filter === 'legenda') telo.innerHTML = `<ul class="vm-leg">${[['hlavna teraz', 'ciel', 'Hlavná úloha, na ktorej si'], ['hlavna buduca', 'talk', 'Hlavná úloha, ktorá ešte len príde'], ['hlavna hotova', 'hotovo', 'Splnená úloha'], ['vedlajsia teraz', 'collect', 'Vedľajšia úloha'], ['ponuka ponuka', 'ponuka', 'Niekto má pre teba úlohu'], ['vedlajsia teraz', 'odmena', 'Vráť sa po odmenu']].map(([c, n, t]) => `<li><span class="vm-z ${c}"><i>${znakSvg(n)}</i></span>${t}</li>`).join('')}</ul><ul class="vm-leg">${['talk', 'kill', 'collect', 'interact', 'reach', 'escort'].map((n) => `<li><span class="vm-ik">${znakSvg(n)}</span>${SLOVO[n]}</li>`).join('')}</ul><p>Kde si ešte nebol, leží opar. Rozplynie sa, keď tadiaľ prejdeš. Xavierova mapa ho nad svojím krajom zriedi a ukáže aj truhlice a vozy kupcov.</p>`;
    else telo.innerHTML = `${vyber && L.includes(vyber) ? detail(vyber) : ''}${filter === 'hlavne' ? `<p class="vm-stav">Príbeh: ${hot} z ${g.data.quests.main.length}</p>` : L.length ? '' : '<p>Žiadnu vedľajšiu úlohu teraz nemáš. Ľudia, ktorí niečo potrebujú, majú nad hlavou zlatý znak.</p>'}${L.filter((u) => u !== vyber).sort((a, b) => a.rad - b.rad || (a.cislo ?? 0) - (b.cislo ?? 0)).map(riadok).join('')}`;
    viazat();
  }
  function karta(L) { telo.innerHTML = L.length > 1 ? `<p class="vm-stav">Na tomto mieste</p>${L.map(riadok).join('')}` : detail(L[0]); telo.scrollTop = 0; viazat(); }
  function zvol(u, presun) { vyber = u; filter = u.druh === 'hlavna' ? 'hlavne' : 'vedlajsie'; obsah(); telo.scrollTop = 0; if (presun && u.body.length) na(...u.body[0], Math.max(k, 0.7)); zoskup(true); }

  // ťahanie, štipnutie dvoma prstami, koliesko a klávesy
  const P = new Map(); let tah = 0, roz = 0; okno.onpointerdown = (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) tah = 0; roz = 0; };
  const pohyb = (e) => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; tah += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { tx += dx; ty += dy; poloz(); } else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), o = r0(); tx += dx / 2; ty += dy / 2; if (roz) zoom(d / roz, (a[0] + b[0]) / 2 - o.left, (a[1] + b[1]) / 2 - o.top); roz = d; } }, koniec = (e) => { P.delete(e.pointerId); roz = 0; };
  const klaves = (e) => { const s = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (s) { e.preventDefault(); tx += s[0] * 90; ty += s[1] * 90; poloz(); } else if (e.key === '+' || e.key === '=') zoom(1.3); else if (e.key === '-') zoom(1 / 1.3); }, velkost = () => { poloz(); zoskup(true); };
  addEventListener('pointermove', pohyb); addEventListener('pointerup', koniec); addEventListener('pointercancel', koniec); addEventListener('keydown', klaves); addEventListener('resize', velkost); okno.addEventListener('wheel', (e) => { e.preventDefault(); const b = r0(); zoom(Math.exp(-clamp(e.deltaY, -240, 240) * 0.0016), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  g.shut = () => { removeEventListener('pointermove', pohyb); removeEventListener('pointerup', koniec); removeEventListener('pointercancel', koniec); removeEventListener('keydown', klaves); removeEventListener('resize', velkost); g.pad.mapa = null; R.querySelectorAll('.vmapa canvas').forEach((c) => { if (!sklad || (c !== sklad.dole && c !== sklad.hore)) c.width = 0; }); if (g.input.touch) sklad = null; };
  /** Ovládač: pravá páčka posúva list, spúšte približujú. */
  g.pad.mapa = (R, dt, z) => { if (R.x || R.y) { tx -= R.x * dt * 900; ty -= R.y * dt * 900; poloz(); } if (z) zoom(Math.exp(z * dt * 1.6)); };

  const h = g.homes.now?.outside ?? g.hero.pos, ja = naList(g.zone.id, h.x, h.z), teraz = vsetky.find((u) => u.druh === 'hlavna' && u.stav === 'teraz'), blizko = () => (innerWidth < 700 ? 0.75 : 0.9);
  R.querySelectorAll('[data-z]').forEach((e) => { e.onclick = () => { g.audio.play('ui'); const a = e.dataset.z; if (a === 'plus') zoom(1.45); else if (a === 'minus') zoom(1 / 1.45); else if (a === 'ja') na(...ja, blizko()); else if (teraz) zvol(teraz, true); }; }); R.querySelectorAll('[data-f]').forEach((e) => { e.onclick = () => { filter = e.dataset.f; g.audio.play('ui'); obsah(); zoskup(true); }; }); R.querySelector('[data-a=ok]').onclick = done; if (!teraz) R.querySelector('[data-z=ciel]').hidden = true;
  if (filter === 'legenda' || zona) filter = 'hlavne'; obsah(); na(...(zona && zona !== g.zone.id && POLOHA[zona] ? POLOHA[zona] : ja), blizko()); zoskup(true);
  new Promise((r) => { setTimeout(r, 30); }).then(() => listy(g, S)).then((L) => { if (!list.isConnected) return; for (const c of L) list.append(c); list.insertAdjacentHTML('beforeend', `<div class="vm-ja" style="${bod(...ja)}"><i style="transform:rotate(${(Math.PI - g.hero.yaw).toFixed(2)}rad)"></i><span>${esc(g.hero.name)}</span></div>`); R.querySelector('.nacitaj')?.remove(); zoskup(true); }); g.audio.play('page');
}
