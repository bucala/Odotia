import { rotKraja, vSvete } from '../world/svet.js';
import { ICONS } from './icons.js';
import { SLOTS } from '../data/index.js';
import { clamp } from '../core/math.js';
import { typ } from '../quests/Ukazovatele.js';
import { FARBA, erb, znakSvg } from './Znaky.js';
import { LIST, POLOHA, okolie, vystrih } from './mapa/kralovstvo.js';
import { miera, snimka, uprac } from './mapa/snimky.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SLOT_KIND = { a1: 'útok', a2: 'útok', a3: 'útok', bonus: 'bonusová abilita', defense: 'obrana', super: 'super útok' };
const setW = (el, v) => { const s = `scaleX(${clamp(v, 0, 1).toFixed(3)})`; if (el._s !== s) el.style.transform = el._s = s; };
/** Reaguje hneď na dotyk. Udalosť click telefón neposiela, keď druhý prst drží páčku. */
const press = (el, fn) => { let at = 0; el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); at = performance.now(); fn(e); }); el.addEventListener('click', (e) => { if (performance.now() - at > 700) fn(e); }); };
const setT = (el, t) => { if (el._t !== t) el.textContent = el._t = t; };

export class Hud {
  constructor(game) {
    this.g = game; this.floats = []; this.bars = new Map(); this.barks = []; this.mini = $('mini').getContext('2d'); this.toasts = [];
    $('m-key').innerHTML = game.pad.key('map'); $('b-up').children[1].innerHTML = ICONS.up; $('b-bag').children[1].innerHTML = ICONS.bag; press($('b-druz'), () => game.ext.rozkaz()); press($('b-elix'), () => game.ext.vypi()); $('b-pause').innerHTML = `${game.pad.key('pause')}${ICONS.pause}`; $('b-horse').innerHTML = `${game.pad.key('horse')}${ICONS.shoe}`; press($('b-horse'), () => game.horse.toggle()); $('b-note').innerHTML = `${game.pad.key('note')}${ICONS.note}`; press($('b-note'), () => this.later(() => game.ext.dennik())); $('t-dodge').innerHTML = ICONS.dodge; { const I = game.input, drz = (id, k, f) => { const b = $(id); b.onpointerdown = (e) => { e.preventDefault(); I[k] = true; f(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = () => { I[k] = false; }; }; $('t-jump').innerHTML = ICONS.jump; drz('t-dodge', 'dole', () => game.dodge()); drz('t-jump', 'hore', () => game.hrac.skoc()); }
    press($('prompt'), () => game.interact()); press($('mini'), () => this.later(() => game.openMap())); press($('b-up'), () => this.later(() => game.openUpgrades())); press($('b-bag'), () => this.later(() => game.openBag())); press($('b-pause'), () => this.later(() => game.pause()));
    press($('sub'), (e) => { if (game.dialogue.active && !e.target.closest('button') && performance.now() - this.lineAt > 180) game.advanceDialogue(); });
    game.input.on('stick', (s) => { const el = $('stick'); el.hidden = !s.on; if (s.on) { el.style.left = `${s.ox}px`; el.style.top = `${s.oy}px`; el.firstElementChild.style.transform = `translate(${s.x * 40}px,${s.y * 40}px)`; } });
    game.input.on('touch', (t) => document.body.classList.toggle('touch', t)); document.body.classList.toggle('touch', game.input.touch);
  }
  /** Menu sa otvorí až po zdvihnutí prsta, aby ten istý ťuk nestlačil tlačidlo pod ním. */
  later(fn) { const go = () => { removeEventListener('pointerup', go); removeEventListener('pointercancel', go); clearTimeout(t); setTimeout(fn, 30); }, t = setTimeout(go, 400); addEventListener('pointerup', go); addEventListener('pointercancel', go); }
  show(on) { $('hud').hidden = !on; if (!on) { this.clearFloats(); } }

  setParty(hero, mates) {
    $('h-face').src = this.g.portrait(hero.id); setT($('h-name'), hero.name); this.hero = hero; this.buildActions();
    $('team').innerHTML = mates.map((m) => `<div class="mate${m.immortal ? ' pet' : ''}" data-id="${m.id}"><img src="${this.g.portrait(m.id)}" alt=""><div class="in"><strong>${m.def?.kratko ?? m.name}</strong><div class="bar"><i></i></div></div><span></span></div>`).join('');
    this.mates = mates.map((m, i) => { const e = $('team').children[i]; return { m, e, bar: e.querySelector('i'), t: e.querySelector('span') }; });
  }
  buildActions() {
    const h = this.hero, form = h.form; this.formShown = form;
    $('actions').innerHTML = SLOTS.map((s) => { const a = h.ability(s) ?? h.abilities[s], off = form && !form.abilities[s]; return `<button class="slot ${s}${s === 'a3' || s === 'defense' ? ' gap' : ''}" data-s="${s}" ${off ? 'disabled' : ''} title="${a.name} (${SLOT_KIND[s]}): ${a.desc}" aria-label="${a.name}">${ICONS[a.icon]}<i></i><em></em>${this.g.pad.key(s)}</button>`; }).join('');
    this.slots = [...$('actions').children].map((e) => ({ e, s: e.dataset.s, cd: e.querySelector('i'), n: e.querySelector('em') }));
    for (const { e, s } of this.slots) { e.onpointerdown = (ev) => { ev.preventDefault(); this.g.input.press(s); }; for (const n of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(n, () => this.g.input.release(s)); }
    $('h-buff').innerHTML = ICONS[h.abilities.bonus.icon] + '<span></span>';
  }

  update(dt) {
    const g = this.g, h = this.hero; if (!h) return; if (h.form !== this.formShown) this.buildActions();
    setW($('h-hp'), h.hp / h.maxHp); setT($('h-hpt'), `${Math.ceil(h.hp)} / ${h.maxHp}`); setW($('h-sh'), h.shield / h.maxHp); setW($('h-mp'), h.mana / h.maxMana); setT($('h-mpt'), `${h.def.resource} ${Math.floor(h.mana)}`);
    setW($('h-xp'), g.prog.xp / g.prog.need); const L = $('h-lvl'); if (L._t !== g.prog.level) { L._t = g.prog.level; L.innerHTML = `<span>${g.prog.level}</span>`; }
    const hb = $('b-horse'), ho = g.horse, hs = !ho.owned || !(ho.on || ho.outside); if (hb.hidden !== hs) hb.hidden = hs; if (hb._on !== ho.on) hb.classList.toggle('on', hb._on = ho.on);
    const pts = $('b-pts'); pts.hidden = !g.prog.points; setT(pts, String(g.prog.points)); setT($('b-coin'), String(g.bag?.coins ?? 0));
    const bonus = h.buffs.find((b) => b.id === h.abilities.bonus.id); $('h-buff').classList.toggle('on', !!bonus); setT($('h-buff').lastElementChild, bonus ? String(Math.ceil(bonus.t)) : '');
    for (const { e, s, cd, n } of this.slots) { const a = h.ability(s) ?? h.abilities[s], t = h.cooldownOf(s), r = h.cooldownRatio(s); const tr = `scaleY(${r.toFixed(2)})`; if (cd._s !== tr) cd.style.transform = cd._s = tr; setT(n, t > 1.05 ? String(Math.ceil(t)) : ''); e.classList.toggle('poor', h.mana < h.cena(s)); e.classList.toggle('on', h.buffs.some((b) => b.id === a.id) || (s === 'super' && !!h.form) || (s === 'defense' && h.shield > 0)); if (s === 'super') e.classList.toggle('ready', t <= 0 && !h.form); }
    for (const { m, e, bar, t } of this.mates) { setW(bar, m.immortal ? 1 : m.hp / m.maxHp); e.classList.toggle('down', m.downT > 0); setT(t, m.immortal ? '∞' : m.cas !== undefined ? `${Math.floor(m.cas / 60)}:${String(m.cas % 60).padStart(2, '0')}` : m.downT > 0 ? `${Math.ceil(m.downT)} s` : ''); }
    const b = g.boss; $('boss').hidden = !b; if (b) { setT($('b-name'), b.name); setT($('b-title'), b.def.title ?? ''); setW($('b-hp'), b.hp / b.maxHp); }
    $('hurt').style.opacity = Math.max(h.hitT * 2.5, h.hp < h.maxHp * 0.3 && h.active ? 0.35 + Math.sin(performance.now() / 260) * 0.12 : 0);
    this.updateFloats(dt); this.updateBars(); this.updateMark(); this.miniT = (this.miniT ?? 0) - dt; if (this.miniT <= 0) { this.miniT = 0.05; this.drawMini(); }
    if (this.barkT > 0 && !g.dialogue.active) { this.barkT -= dt; if (this.barkT <= 0) { $('sub').hidden = true; this.nextBark(); } }
  }

  // ---- texty vo svete -------------------------------------------------------
  text(char, txt, cls) { if (this.floats.length > 26) this.floats.shift().e.remove(); const e = document.createElement('div'); e.className = `f ${cls}`; e.textContent = txt; $('floats').append(e); this.floats.push({ e, p: char.pos.clone().setY(char.pos.y + char.height * 1.25 + (char.hover ? 2.5 : char.def?.lift ?? 0)), t: 0, x: (Math.random() - 0.5) * 50, d: cls === 'crit' ? 1.1 : 0.8 }); }
  updateFloats(dt) { for (const f of this.floats) { f.t += dt; const s = this.g.project(f.p), k = f.t / f.d; f.e.style.transform = `translate(${s.x + f.x * k}px,${s.y - 60 * (1 - (1 - k) ** 2)}px) translate(-50%,-50%)`; f.e.style.opacity = s.hidden ? 0 : 1 - Math.max(0, k - 0.6) / 0.4; } this.floats = this.floats.filter((f) => f.t < f.d || (f.e.remove(), false)); }
  clearFloats() { this.floats.forEach((f) => f.e.remove()); this.floats = []; this.bars.forEach((b) => b.remove()); this.bars.clear(); }
  updateBars() {
    const seen = new Set(); for (const c of this.g.combat.chars) { if (c.team !== 'enemy' || c.def.boss || !c.active || !c.ai.awake || c.hp >= c.maxHp || c.pos.distanceTo(this.hero.pos) > 24) continue; const p = c.pos.clone(); p.y += c.height * 1.42 + (c.def.lift ?? 0) * 1.4; const s = this.g.project(p); if (s.hidden) continue; seen.add(c); let e = this.bars.get(c); if (!e) { e = document.createElement('div'); e.className = 'ebar'; e.innerHTML = '<i></i>'; $('floats').append(e); this.bars.set(c, e); } e.style.transform = `translate(${s.x}px,${s.y}px)`; setW(e.firstChild, c.hp / c.maxHp); }
    for (const [c, e] of this.bars) if (!seen.has(c)) { e.remove(); this.bars.delete(c); }
  }
  updateMark() { const g = this.g, t = g.target, el = $('mark'); if (!t || g.dialogue.active) { el.style.display = 'none'; return; } const d = Math.hypot(t.x - this.hero.pos.x, t.z - this.hero.pos.z); if (d < 4) { el.style.display = 'none'; return; } const p = this.hero.pos.clone().set(t.x, g.zoneMap.heightAt(t.x, t.z) + (g.ext.znacky.nad(t) ?? t.h ?? 2.6), t.z), s = g.project(p), W = innerWidth, H = innerHeight; s.y -= 24; let { x, y } = s; if (s.behind) { x = W - x; y = H * 0.7; } x = clamp(x, 40, W - 40); y = clamp(y, H * 0.17, H * 0.68); if (s.behind) x = x < W / 2 ? 40 : W - 40; const q = (this.sideBox = (this.sideT = (this.sideT ?? 0) - 1) > 0 ? this.sideBox : (this.sideT = 30, document.querySelector('.side').getBoundingClientRect())); if (x > q.left - 24 && y < q.bottom + 22) { if (W > 700) x = q.left - 26; else y = q.bottom + 24; } const m = (this.teamBox = this.sideT === 30 || !this.teamBox ? $('team').getBoundingClientRect() : this.teamBox); if (x < m.right + 24 && y > m.top - 46) y = m.top - 46; const b = (this.actBox = this.sideT === 30 || !this.actBox ? $('actions').getBoundingClientRect() : this.actBox); if (x > b.left - 24 && y > b.top - 46) x = b.left - 28; const tb = (this.toolBox = this.sideT === 30 || !this.toolBox ? document.querySelector('.tools').getBoundingClientRect() : this.toolBox); if (x < tb.right + 24 && y < tb.bottom + 34) y = tb.bottom + 34; el.style.display = ''; el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; const U = g.ukaz, zn = `${U.druh}:${U.znak}`; if (el._z !== zn) { el._z = zn; el.className = `mark ${U.druh}`; el.children[0].innerHTML = znakSvg(U.znak); } const ex = s.behind || Math.abs(s.x - x) + Math.abs(s.y - y) > 8; if (el._e !== ex) el.classList.toggle('okraj', el._e = ex); if (ex) { const a = s.behind ? Math.atan2(1, x < W / 2 ? -1.4 : 1.4) : Math.atan2(s.y - y, s.x - x); el.children[1].style.transform = `rotate(${a.toFixed(2)}rad)`; } setT(el.lastElementChild, `${Math.round(d)} m`); }

  // ---- questy a správy ------------------------------------------------------
  quest() {
    const q = this.g.quests, c = q.current; if (!c) return this.epilog(); const here = q.here, o = c.objective, n = q.need(o); this.erbUlohy('hlavna', here ? o.type : 'prechod'); setT($('q-kind'), 'Hlavná úloha'); setT($('q-title'), c.title);
    $('q-text').innerHTML = here ? esc(this.g.ext.text(c.id) || o.text) + (n > 1 ? ` <b>${q.progress}/${n}</b>` : '') : `Pokračuj do oblasti ${esc(this.g.data.zones[c.zone].name)}`;
    $('q-side').innerHTML = q.activeSide.map((s) => { const st = q.side[s.id], m = q.need(s.objective); return `<div class="${this.g.life.sleduj === s.id ? 'sleduj' : ''}"><i>${znakSvg(typ(s, st))}</i>${esc(s.title)}: ${st.state === 'return' ? 'vráť sa po odmenu' : `${esc(this.g.ext.text(s.id) || (st.free?.length || st.n || (s.objective.clear && this.g.cleared(s.objective.clear)) || (s.id === 's_bosorka' && this.g.witch.fight) ? s.objective.text2 ?? s.objective.text : s.objective.text))} <b>${st.free && !st.n && !st.free.length ? 0 : st.n}/${m}</b>`}${st.free?.length && st.state === 'active' ? ` · idú s tebou: ${st.free.length}` : ''}${``}</div>`; }).join('') + (this.g.thief?.text ? `<div>${esc(this.g.thief.cfg.title)}: ${esc(this.g.thief.text)}</div>` : '');
  }
  erbUlohy(druh, znak) { const e = $('q-znak'), k = `${druh}:${znak}`; if (e._k !== k) { e._k = k; e.innerHTML = znakSvg(znak); e.style.setProperty('--f', FARBA[druh]); } }
  /** Panel úlohy po skončení hlavného príbehu. */
  epilog() { this.erbUlohy('hlavna', 'ciel'); const [a, b] = this.g.ext.epilog(); setT($('q-kind'), 'Po príbehu'); setT($('q-title'), a === 'Po príbehu' ? 'Kraj je voľný' : a); setT($('q-text'), b); $('q-side').innerHTML = this.g.quests.activeSide.filter((s) => s.title !== a || s.objective.count > 1).map((s) => `<div>${esc(s.title)} <b>${this.g.quests.side[s.id].n}/${this.g.quests.need(s.objective)}</b></div>`).join(''); }
  area(name) { setT($('m-area'), name); }
  toast(small, big) { this.toasts.push([small, big]); if (this.toasts.length === 1) this.runToast(); }
  runToast() { const [a, b] = this.toasts[0]; $('toast').innerHTML = `<div><small>${esc(a)}</small><strong>${esc(b)}</strong></div>`; setTimeout(() => { this.toasts.shift(); $('toast').innerHTML = ''; if (this.toasts.length) this.runToast(); }, 3400); }
  prompt(t, ax, ay) { const el = $('prompt'); if (t && ax !== undefined) { el.style.setProperty('--px', ax.toFixed(1) + '%'); el.style.setProperty('--py', ay.toFixed(1) + '%'); } if (this.pr === t) return; this.pr = t; el.hidden = !t; if (t) el.innerHTML = `${this.g.pad.key('use')}${esc(t)}`; else { el.style.removeProperty('--px'); el.style.removeProperty('--py'); } }
  /** `now` je odpoveď na ťuk hráča: preskočí čakajúce hlášky. */
  bark(who, text, now) { if (now) { this.barks = []; this.barkT = 0; } this.barks.push({ who, text }); if (this.barks.length > 3) this.barks.shift(); if (!(this.barkT > 0) && !this.g.dialogue.active) this.nextBark(); }
  nextBark() { const b = this.barks.shift(); if (!b) return; this.barkWho = b.who; this.speak(b.who, b.text, false); const v = this.g.audio.say(b.who, b.text); if (v && !this.g.look.subs) $('sub').hidden = true; this.barkT = v ? Math.max(1.8, v + 0.5) : 2.4 + b.text.length * 0.052; if (b.who === 'pirri' && !v) this.g.audio.play('meow'); }
  speak(who, text, talk) { this.lineAt = performance.now(); const s = $('sub'); s.hidden = false; s.classList.toggle('talk', talk); try { $('s-face').src = this.g.portrait(who); } catch (e) { console.warn('Portrét', who, e); } $('s-who').textContent = this.g.nameOf(who); $('s-text').textContent = text; $('s-choices').innerHTML = ''; $('s-next').textContent = ''; }
  get voice() { return this.barkT > 0 ? this.barkWho : null; }
  get speaking() { return this.barkT > 0 || !$('sub').hidden; }
  /** Šepot zo studne má vlastné titulky; prvé písmeno verša slabo žiari. */
  whisper(text) { const e = $('whisper'); e.hidden = !text; if (text) { e.innerHTML = `<b>${esc(text[0])}</b>${esc(text.slice(1))}`; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } }
  whisperAt(v) { $('whisper').style.setProperty('--near', v.toFixed(2)); }
  line({ who, text, choices }) { this.barkT = 0; this.speak(who, text, true); if (choices) choices.forEach((c, i) => { const b = document.createElement('button'); b.textContent = `${i + 1}. ${c}`; press(b, () => { if (performance.now() - this.lineAt > 350) this.g.choose(i); }); $('s-choices').append(b); }); else $('s-next').textContent = this.g.input.touch ? 'Ťukni pre pokračovanie' : 'Pokračuj klávesom E alebo klikom'; }
  endDialogue() { $('sub').hidden = true; this.barkT = 0; this.nextBark(); }

  // ---- minimapa -------------------------------------------------------------
  /** Pod hrdinom je ten istý záber hry zhora ako na veľkej mape. Kým sa stiahne, minimapa má farbu kraja. V otvorenom svete okolo kraja pokračuje krajina a sused, ktorý práve stojí. */
  bakeMap(zone) {
    const t = (this.bake = { zone, sused: null }), r = rotKraja(zone), svet = !!vSvete(zone), M = miera(zone); this.okolie = okolie(zone); this.base = null; this.otoc = [Math.round(Math.cos(r) * 1e9) / 1e9, Math.round(Math.sin(r) * 1e9) / 1e9, r]; uprac(zone, svet && 'krajina');
    if (!svet) { snimka(zone).then((i) => { if (this.bake === t && i) { this.base = i; this.miera = M; } }); return; }
    const w = M[2] + 40, h = M[3] + 40, px = this.g.input.touch ? 2.4 : 3.6; t.c = Object.assign(document.createElement('canvas'), { width: w * px, height: h * px }); t.x = t.c.getContext('2d'); t.x.scale(px, px); t.x.imageSmoothingQuality = 'high'; t.x.translate(w / 2 - POLOHA[zone][0] - M[0], h / 2 - POLOHA[zone][1] - M[1]); t.kus = (id, i) => { const m = miera(id), [a, b] = POLOHA[id], v = vystrih(id, i, m); t.x.drawImage(v, a + m[0] - m[2] / 2, b + m[1] - m[3] / 2, m[2], m[3]); v.width = 0; };
    Promise.all([snimka('krajina'), snimka(zone)]).then(([k, i]) => { if (this.bake !== t || !i) return; if (k) t.x.drawImage(k, ...LIST); t.kus(zone, i); this.base = t.c; this.miera = [M[0], M[1], w, h]; });
  }
  /** Keď sa vedľa postaví sused, pribudne na minimape aj jeho záber. */
  mapaSuseda() { const t = this.bake, S = this.g.ext.svet.sused; if (!t.c || !this.base || !S?.cely || t.sused === S.id) return; const id = (t.sused = S.id); snimka(id).then((i) => { if (this.bake === t && i) t.kus(id, i); }); }
  drawMini() {
    const x = this.mini, W = 336, h = this.hero, g = this.g, R = 46, k = W / 2 / R; if (!this.bake) return; x.save(); x.clearRect(0, 0, W, W); x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.clip(); x.fillStyle = this.okolie; x.fillRect(0, 0, W, W); x.imageSmoothingQuality = 'high';
    const [oc, os, rot] = this.otoc, HX = h.pos.x * oc + h.pos.z * os, HZ = h.pos.z * oc - h.pos.x * os; this.mapaSuseda(); // sever je vždy hore, aj keď je kraj vo svete otočený
    if (this.base) { const [a, b, w, v] = this.miera; x.drawImage(this.base, (a - w / 2 - HX + R) * k, (b - v / 2 - HZ + R) * k, w * k, v * k); }
    const T3 = this.g.look.tvary, dot = (p, col, r, edge, tvar) => { const qx = p.x - h.pos.x, qz = p.z - h.pos.z; let dx = (qx * oc + qz * os) * k, dy = (qz * oc - qx * os) * k; const l = Math.hypot(dx, dy); if (l > W / 2 - 14) { if (!edge) return; dx *= (W / 2 - 14) / l; dy *= (W / 2 - 14) / l; } x.fillStyle = col; x.strokeStyle = '#2c190b'; x.lineWidth = 3; x.beginPath(); if (edge) { x.moveTo(W / 2 + dx, W / 2 + dy - r); x.lineTo(W / 2 + dx + r, W / 2 + dy); x.lineTo(W / 2 + dx, W / 2 + dy + r); x.lineTo(W / 2 + dx - r, W / 2 + dy); x.closePath(); } else if (T3 && tvar) { const n = tvar, R = r * 1.45; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (n === 4 ? Math.PI / 4 : 0) + i * Math.PI * 2 / n; x.lineTo(W / 2 + dx + Math.cos(a) * R, W / 2 + dy + Math.sin(a) * R); } x.closePath(); } else x.arc(W / 2 + dx, W / 2 + dy, r, 0, 7); x.stroke(); x.fill(); };
    for (const n of g.npcs) dot(n.pos, '#f6efd8', 5); for (const c of g.combat.chars) if (c.active) { if (c.team === 'enemy') dot(c.pos, '#ff5648', c.def.boss ? 11 : 6.5, false, 3); else if (c !== h) dot(c.pos, '#7fd0ff', 6, false, 4); } for (const o of g.treasure.chests) if (!g.bag.opened(o.chest.c) && Math.hypot(o.chest.x - h.pos.x, o.chest.z - h.pos.z) < 26) dot(o.chest, '#ffce54', 7); for (const T of g.traders.here) dot(T, T.id === 'xavier' ? '#3ad0a0' : '#ff7ab0', 9); if (g.zone.id === 'les' && g.quests.side.s_bosorka?.state === 'active') { const [x0, z0] = g.zone.def.witch.house; dot({ x: x0, z: z0 }, '#c46aff', 11, true); } for (const m of g.thief.marks) dot(m, '#ff6a88', 8); const Z = g.ext.znacky, znak = (p, r, druh, n, edge) => { const qx = p.x - h.pos.x, qz = p.z - h.pos.z; let dx = (qx * oc + qz * os) * k, dy = (qz * oc - qx * os) * k; const l = Math.hypot(dx, dy), m = W / 2 - r - 5; if (l > m) { if (!edge) return; dx *= m / l; dy *= m / l; } erb(x, W / 2 + dx, W / 2 + dy, r, druh, n); }; for (let i = Z.n - 1; i >= 0; i--) { const q = Z.L[i]; if (q.znak !== 'kill' && !q.o.used) znak(q.p, 13, q.druh, q.znak); } if (g.target) znak(g.target, 18, g.ukaz.druh, g.ukaz.znak, true);
    x.translate(W / 2, W / 2); x.fillStyle = 'rgba(255,250,225,.34)'; x.save(); x.rotate(Math.PI - g.camYaw - rot); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 120, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); x.fill(); x.restore(); x.rotate(Math.PI - h.yaw - rot); x.fillStyle = '#fff'; x.strokeStyle = '#10121a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -15); x.lineTo(10, 11); x.lineTo(0, 5); x.lineTo(-10, 11); x.closePath(); x.stroke(); x.fill(); x.restore();
  }
}
export { esc, SLOT_KIND };
