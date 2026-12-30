/** Veľká mapa kráľovstva, pravá strana Kroniky sveta: ťahanie, približovanie, opar nad nepoznaným a značky všetkých úloh. */
import { reached } from '../../data/index.js';
import { hlavne, miesta, rozrobene, typ } from '../../quests/Ukazovatele.js';
import { kraj } from '../../quests/Quests.js';
import { kartyHry } from '../../quests/Kronika.js';
import { znakSvg } from '../Znaky.js';
import { esc } from '../Hud.js';
import { miera, snimka, uprac } from './snimky.js';
import { rotKraja } from '../../world/svet.js';
import { JAMY, KRAJINA, LIST, POLOHA, hustota, kdeStuha, drevo, medailon, naList, napis, nazvy, obrys, opar, podklad, ram, stuha, tajne, treba } from './kralovstvo.js';

const [X0, Z0, W, H] = LIST, clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let sklad = null;

/** Úlohy, ktoré na mapu patria, aj s miestom na liste. Miesta budúcich úloh vidno, ich obsah nie. */
export function ulohy(g) {
  const Q = g.quests, L = [], zones = g.data.zones, U = g.ukaz, stred = (B) => B.reduce(([a, b], [x, z]) => [a + x / B.length, b + z / B.length], [0, 0]);
  const K = kartyHry(g).hlavne; for (const { q, i, stav, tajna } of hlavne(Q)) { if (K[i].stav === 'ina' || K[i].zona !== q.zone) continue; /* Mussuhovo zasadnutie Rádu na mape miesto nemá */ const z = tajna ? 'podsvetie' : q.zone, B = tajna ? [[0, 62]] : stav === 'teraz' ? U.zostava(q) : miesta(zones, q); if (!B.length) continue; L.push({ id: q.id, q, druh: 'hlavna', stav, cislo: i + 1, znak: stav === 'hotova' ? 'hotovo' : typ(q), nazov: stav === 'buduca' ? 'Neobjavená úloha' : K[i].nazov, zona: z, body: (stav === 'teraz' ? B : [stred(B)]).map((b) => naList(z, ...b)), text: stav === 'teraz' ? (q.objective.text ?? '') : stav === 'hotova' ? 'Splnená' : tajna ? 'Čo je ďalej, zatiaľ nikto nevie.' : 'Príbeh ťa sem ešte len privedie.', rad: stav === 'teraz' ? 0 : stav === 'buduca' ? 4 : 5 }); }
  for (const q of rozrobene(Q)) { const s = Q.side[q.id], B = U.zostava(q); L.push({ id: q.id, q, druh: 'vedlajsia', stav: 'teraz', znak: typ(q, s), nazov: q.title, zona: kraj(q, s), body: B.map((b) => naList(kraj(q, s), ...b)), text: s.state === 'return' ? 'Vráť sa po odmenu.' : `${g.ext.text(q.id) || (s.n && q.objective.text2) || q.objective.text}${q.objective.count > 1 ? ` (${s.n ?? 0}/${q.objective.count})` : ''}`, rad: g.life.sleduj === q.id ? 1 : 2 }); }
  for (const q of U.ponuky()) if (g.life.mapa?.[q.zone] && !tajne.has(q.zone)) L.push({ id: q.id, q, druh: 'ponuka', stav: 'ponuka', znak: 'ponuka', nazov: q.title, zona: q.zone, body: U.zadavatel(q).map((b) => naList(q.zone, ...b)), text: `Porozprávaj sa: ${g.nameOf(q.giver)}`, rad: 3 });
  return L;
}
/** Podklad sa pamätá, kým sa nezmení počet videných miest. Zábery po zložení uvoľní, okrem toho, ktorý má minimapa. */
async function listy(g, S) {
  const M = g.life.mapa ?? {}, videne = (z) => !!M[z], k = `${S}|${Object.keys(POLOHA).filter((z) => videne(z) && (medailon(z) || JAMY.includes(z)))}`;
  if (sklad?.k !== k) { const T = treba(videne), [F] = await Promise.all([Promise.all(T.map(snimka)), drevo()]), foto = Object.fromEntries(T.map((z, i) => [z, F[i]])); await document.fonts?.load('700 20px Cinzel').catch(() => {}); sklad = { k: F.every(Boolean) ? k : '', dole: podklad(g.data.zones, S, videne, foto, miera), hore: ram(Math.min(S, 3)) }; uprac(g.zone.id); }
  const m = JSON.stringify([M, g.life.mapy]); if (sklad.m !== m) { sklad.o = opar(Math.min(S, 2), hustota(g.data.zones, M, g.life.mapy ?? [])); sklad.m = m; } const o = sklad.o; return [sklad.dole, o, popisy(g, S, videne), sklad.hore];
}
/** Názvy: kraje na stuhách, miesta iba tam, kde už hrdina bol alebo má kúpenú mapu. */
function popisy(g, S, videne) {
  const c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S); const x = c.getContext('2d'); x.scale(S, S); x.translate(-X0, -Z0); x.imageSmoothingQuality = 'high'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const zones = g.data.zones, T = [];
  const text = (s, a, b, v = 3.7, col) => { x.font = `700 ${v}px Cinzel, Georgia, serif`; const w = x.measureText(s).width / 2 + 1; for (const o of [0, 4.6, -4.6, 9, -9, 13.5]) { if (T.some((q) => Math.abs(q[0] - a) < q[2] + w && Math.abs(q[1] - b - o) < 4.4)) continue; T.push([a, b + o, w]); napis(x, s, a, b + o, v, col); return; } };
  for (const z of [...KRAJINA, ...JAMY]) if (videne(z)) { const mam = g.life.mapy?.includes(z); for (const [a, b, s] of nazvy(z, zones[z])) { if (mam || g.ext.prieskum.pozna(z, a, b)) { const [p, q] = naList(z, a, b); text(s, p, q); } }
    if (!mam) continue; for (const who of ['xavier', 'dzafar']) { const s = g.life.traders?.[who], q = g.data.life.traders[who].spots[s?.i ?? 0]; if (s && q[0] === z) { const [a, b] = naList(z, q[1], q[2]); x.fillStyle = who === 'xavier' ? '#5fe0b4' : '#ff9ccb'; x.strokeStyle = '#10131d'; x.lineWidth = 0.8; x.beginPath(); x.arc(a, b, 1.7, 0, 7); x.stroke(); x.fill(); text(who === 'xavier' ? 'Xavierov voz' : 'Džafarov voz', a, b + 4, 3, x.fillStyle); } }
    for (const q of g.bag.in(z)) if (!q.locked && !g.bag.opened(q)) { const [a, b] = naList(z, q.x, q.z); x.fillStyle = '#ffc84a'; x.strokeStyle = '#1a1208'; x.lineWidth = 0.6; x.fillRect(a - 1.5, b - 1.1, 3, 2.2); x.strokeRect(a - 1.5, b - 1.1, 3, 2.2); } }
  for (const z of KRAJINA) if (!videne(z)) obrys(x, z, zones[z].bounds);
  // prechody, ktoré sú už otvorené
  for (const z of [...KRAJINA, ...JAMY]) if (videne(z)) for (const p of zones[z].portals) { if (p.guard || !g.isOpen(p) || !reached(g.quests.step, p.after) || tajne.has(p.to)) continue; const [a, b] = naList(z, ...p.pos); x.fillStyle = '#5ab4ff'; x.strokeStyle = '#f0e2ba'; x.lineWidth = 0.9; x.beginPath(); x.arc(a, b, 1.6, 0, 7); x.stroke(); x.fill(); }
  for (const z in POLOHA) if (KRAJINA.includes(z) || videne(z)) stuha(x, zones[z].name, ...kdeStuha(z), medailon(z) ? 38 : 64);
  return c;
}

/** Kúsok hotovej mapy okolo miesta na liste, obrázok pre kartu úlohy. Kým mapa nie je zložená, null. */
export function vyrez([x, z], m = 34, px = 132) {
  if (!sklad?.dole.width) return null; const c = document.createElement('canvas'), k = sklad.dole.width / W; c.width = c.height = px; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(sklad.dole, (x - X0 - m / 2) * k, (z - Z0 - m / 2) * k, m * k, m * k, 0, 0, px, px); return c;
}
/** Postaví mapu do prvku `R`. `O`: skupina() vráti otvorenú skupinu kariet, vybrana() vybranú úlohu, na(L) sa zavolá po ťuku na značku. */
export function mapa(g, R, O, zona) {
  const S = g.input.touch ? 3 : 4, vsetky = ulohy(g), PX = 4; let k = 1, tx = 0, ty = 0, znaky = [];
  R.innerHTML = `<div class="okno" aria-label="Mapa kráľovstva"><div class="list" style="width:${W * PX}px;height:${H * PX}px"></div><p class="nacitaj">Rozbaľujem mapu…</p></div>
    <div class="vm-lista"><button class="btn" data-z="ja" title="Kde som">${znakSvg('reach')}<span>Kde som</span></button><button class="btn" data-z="ciel" title="Hlavná úloha">${znakSvg('ciel')}<span>Úloha</span></button><button class="btn kr" data-z="plus" aria-label="Priblížiť">+</button><button class="btn kr" data-z="minus" aria-label="Oddialiť">−</button></div>`;
  const okno = R.querySelector('.okno'), list = R.querySelector('.list'), r0 = () => okno.getBoundingClientRect();
  const najmensi = () => { const b = r0(); return Math.min(b.width / (W * PX), b.height / (H * PX)); }, poloz = () => { const b = r0(), w = W * PX * k, h = H * PX * k; tx = w < b.width ? (b.width - w) / 2 : clamp(tx, b.width - w, 0); ty = h < b.height ? (b.height - h) / 2 : clamp(ty, b.height - h, 0); list.style.transform = `translate(${tx}px,${ty}px) scale(${k})`; list.style.setProperty('--k', (1 / k) * clamp(0.62 + k * 0.7, 0.72, 1)); };
  const zoom = (f, cx, cy) => { const b = r0(); cx ??= b.width / 2; cy ??= b.height / 2; const n = clamp(k * f, najmensi(), 3), q = n / k; tx = cx - (cx - tx) * q; ty = cy - (cy - ty) * q; k = n; poloz(); zoskup(); };
  const na = (x, z, nk) => { const b = r0(); if (nk) k = clamp(nk, najmensi(), 3); tx = b.width / 2 - (x - X0) * PX * k; ty = b.height / 2 - (z - Z0) * PX * k; poloz(); zoskup(); };
  const bod = (x, z) => `left:${((x - X0) * PX).toFixed(1)}px;top:${((z - Z0) * PX).toFixed(1)}px`;
  /** Úlohy blízko seba sa na oddialenej mape zlejú do jedného znaku s počtom. */
  let kluc = 0; function zoskup(nutne) {
    const q = Math.round(Math.log2(k) * 5); if (q === kluc && !nutne) return; const vyber = O.vybrana(); kluc = q; const D = 34 / (k * PX), G = []; const L = vsetky.filter((u) => u.stav !== 'hotova' || O.skupina() === 'hlavne' || u === vyber).sort((a, b) => (a === vyber ? -1 : b === vyber ? 1 : a.rad - b.rad || (a.stav === 'hotova' ? b.cislo - a.cislo : a.cislo - b.cislo)));
    for (const u of L) { u.body.forEach(([x, z], i) => { const s = G.find((n) => Math.hypot(n.x - x, n.z - z) < D); if (s) { if (!s.L.includes(u)) s.L.push(u); } else G.push({ x, z, L: [u], i }); }); }
    list.querySelectorAll('.vm-z').forEach((e) => e.remove()); znaky = G; list.insertAdjacentHTML('beforeend', G.map((n, i) => { const u = n.L[0]; return `<button class="vm-z ${u.druh} ${u.stav}${n.L.includes(vyber) ? ' vybrana' : ''}" data-n="${i}" style="${bod(n.x, n.z)}" aria-label="${esc(u.nazov)}${n.L.length > 1 ? ` a ďalšie úlohy: ${n.L.length - 1}` : ''}" title="${esc(u.nazov)}"><i>${znakSvg(u.znak)}</i>${u.druh === 'hlavna' && u.stav !== 'teraz' && n.L.length < 2 ? `<b>${u.cislo}</b>` : ''}${n.L.length > 1 ? `<b class="viac">${n.L.length}</b>` : ''}</button>`; }).join(''));
    list.querySelectorAll('.vm-z').forEach((e) => { e.onclick = () => { if (tah > 8) return; const n = znaky[e.dataset.n]; g.audio.play('ui'); if (n.L.length > 1 && k < 2.6) { na(n.x, n.z, Math.max(k * 2, 0.9)); } O.na(n.L); }; });
  }

  // ťahanie, štipnutie dvoma prstami, koliesko a klávesy
  const P = new Map(); let tah = 0, roz = 0; okno.onpointerdown = (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) tah = 0; roz = 0; };
  const pohyb = (e) => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; tah += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { tx += dx; ty += dy; poloz(); } else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), o = r0(); tx += dx / 2; ty += dy / 2; if (roz) zoom(d / roz, (a[0] + b[0]) / 2 - o.left, (a[1] + b[1]) / 2 - o.top); roz = d; } }, koniec = (e) => { P.delete(e.pointerId); roz = 0; };
  const klaves = (e) => { const s = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (s) { e.preventDefault(); tx += s[0] * 90; ty += s[1] * 90; poloz(); } else if (e.key === '+' || e.key === '=') zoom(1.3); else if (e.key === '-') zoom(1 / 1.3); }, velkost = () => { poloz(); zoskup(true); };
  addEventListener('pointermove', pohyb); addEventListener('pointerup', koniec); addEventListener('pointercancel', koniec); addEventListener('keydown', klaves); addEventListener('resize', velkost); okno.addEventListener('wheel', (e) => { e.preventDefault(); const b = r0(); zoom(Math.exp(-clamp(e.deltaY, -240, 240) * 0.0016), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  g.shut = () => { removeEventListener('pointermove', pohyb); removeEventListener('pointerup', koniec); removeEventListener('pointercancel', koniec); removeEventListener('keydown', klaves); removeEventListener('resize', velkost); g.pad.mapa = null; R.querySelectorAll('canvas').forEach((c) => { if (!sklad || ![sklad.dole, sklad.hore, sklad.o].includes(c)) c.width = 0; }); if (g.input.touch) sklad = null; };
  /** Ovládač: pravá páčka posúva list, spúšte približujú. */
  g.pad.mapa = (R, dt, z) => { if (R.x || R.y) { tx -= R.x * dt * 900; ty -= R.y * dt * 900; poloz(); } if (z) zoom(Math.exp(z * dt * 1.6)); };

  const h = g.homes.now?.outside ?? g.hero.pos, ja = naList(g.zone.id, h.x, h.z), teraz = vsetky.find((u) => u.druh === 'hlavna' && u.stav === 'teraz'), blizko = () => (innerWidth < 700 ? 0.75 : 0.9);
  const ukaz = (u) => { if (u?.body.length) na(...u.body[0], Math.max(k, 0.7)); zoskup(true); };
  R.querySelectorAll('[data-z]').forEach((e) => { e.onclick = () => { g.audio.play('ui'); const a = e.dataset.z; if (a === 'plus') zoom(1.45); else if (a === 'minus') zoom(1 / 1.45); else if (a === 'ja') na(...ja, blizko()); else if (teraz) { O.na([teraz]); ukaz(teraz); } }; }); if (!teraz) R.querySelector('[data-z=ciel]').hidden = true;
  na(...(zona && zona !== g.zone.id && POLOHA[zona] ? POLOHA[zona] : ja), blizko()); zoskup(true);
  const hotovo = new Promise((r) => { setTimeout(r, 30); }).then(() => listy(g, S)).then((L) => { if (!list.isConnected) return; for (const c of L) list.append(c); list.insertAdjacentHTML('beforeend', `<div class="vm-ja" style="${bod(...ja)}"><i style="transform:rotate(${(Math.PI - g.hero.yaw - rotKraja(g.zone.id)).toFixed(2)}rad)"></i><span>${esc(g.hero.name)}</span></div>`); R.querySelector('.nacitaj')?.remove(); zoskup(true); });
  return { ulohy: vsetky, ukaz, zoskup: () => zoskup(true), velkost, hotovo };
}
