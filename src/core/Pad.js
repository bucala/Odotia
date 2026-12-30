/** Herný ovládač. Číta sa raz za snímku obrazovky; hra dostáva tie isté akcie ako z klávesnice. */
export const BUTTONS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'VIEW', 'MENU', 'LS', 'RS', 'UP', 'DOWN', 'LEFT', 'RIGHT'];
/** [akcia, názov, kláves na klávesnici, predvolené tlačidlo]. */
export const ACTIONS = [
  ['a1', 'Základný útok', '1', 'RT'], ['a2', 'Druhý útok', '2', 'X'], ['a3', 'Tretí útok', '3', 'Y'], ['bonus', 'Bonusová abilita', 'Q', 'RB'], ['defense', 'Obrana', 'F', 'LT'], ['super', 'Super útok', 'R', 'LB'],
  ['use', 'Rozhovor, zobrať, použiť', 'E', 'A'], ['dodge', 'Úskok, v lete rýchle klesanie', 'Medzerník', 'B'], ['jump', 'Skok, držaním let', 'Ctrl / C', 'DOWN'], ['run', 'Šprint', 'Shift', 'LS'], ['horse', 'Privolať koňa', 'H', 'LEFT'], ['bag', 'Výbava', 'I', 'RIGHT'], ['up', 'Vylepšenia', 'U', 'UP'], ['map', 'Kronika sveta', 'M', 'VIEW'], ['zoom', 'Vzdialenosť kamery', 'Koliesko', 'RS'], ['pause', 'Pauza', 'P', 'MENU'],
];
/** Akcie bez vlastného tlačidla: podržaním tlačidla inej akcie. */
export const HOLD = { bag: 'KeyT', map: 'KeyJ', up: 'KeyG' }, HOLD_OF = { order: 'bag', note: 'map', potion: 'up' }, HOLD_T = 0.38;
const CODES = { use: 'KeyE', dodge: 'Space', jump: 'KeyC', horse: 'KeyH', bag: 'KeyI', up: 'KeyU', map: 'KeyM', pause: 'KeyP' }, KEYB = { ...Object.fromEntries(ACTIONS.map((a) => [a[0], a[2]])), order: 'T', note: 'J', potion: 'G' };
export const PAD0 = { map: Object.fromEntries(ACTIONS.map((a) => [a[0], a[3]])), dead: 0.16, speed: 1, buzz: 1 };
/** Uložené nastavenie môže byť staré alebo poškodené: čo nesedí, vráti sa na predvolené. Každé tlačidlo patrí jednej akcii. */
export function tidy(p) {
  const o = { ...PAD0, map: { ...PAD0.map } }, num = (v, a, b, d) => (typeof v === 'number' && v >= a && v <= b ? v : d); if (!p || typeof p !== 'object') return o;
  o.dead = num(p.dead, 0.05, 0.4, PAD0.dead); o.speed = num(p.speed, 0.4, 2, PAD0.speed); o.buzz = num(p.buzz, 0, 1, PAD0.buzz);
  const m = p.map; if (m && typeof m === 'object') { const own = ACTIONS.map(([k]) => (Object.hasOwn(m, k) ? m[k] : null)); if (own.includes(null) && own.filter((b) => b === null).length <= 1) own[own.indexOf(null)] = BUTTONS.find((b) => !own.includes(b)) ?? null; /* akcia pribudla neskôr: dostane voľné tlačidlo a ostatné nastavenie ostane */ if (own.every((b) => BUTTONS.includes(b)) && new Set(own).size === own.length) ACTIONS.forEach(([k], i) => { o.map[k] = own[i]; }); } return o;
}
/** Priradí tlačidlo akcii; akcia, ktorá ho mala, dostane to uvoľnené. */
export function rebind(map, action, button) { const out = { ...map }, other = Object.keys(out).find((k) => out[k] === button); if (other) out[other] = out[action]; out[action] = button; return out; }
/** Kruhová mŕtva zóna: pod ňou nič, nad ňou plynule od nuly do jednej. */
export function stick(x, y, dead) { const l = Math.hypot(x, y); if (!(l > dead)) return { x: 0, y: 0 }; const k = Math.min(1, (l - dead) / (0.96 - dead)) / l; return { x: x * k, y: y * k }; }
/** Rozloženie značiek podľa výrobcu. Neznámy ovládač dostane označenie Xbox. */
export const family = (id = '') => (/054c|dualshock|dualsense|playstation|sony/i.test(id) ? 'ps' : 'xbox');
const PS = { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', VIEW: 'Create', MENU: 'Options', LS: 'L3', RS: 'R3' }, ICON = { VIEW: '<svg viewBox="0 0 20 20"><path d="M4 4h8v3M4 4v8h3M8 8h8v8H8z" fill="none" stroke="currentColor" stroke-width="2"/></svg>', MENU: '<svg viewBox="0 0 20 20"><path d="M4 6h12M4 10h12M4 14h12" stroke="currentColor" stroke-width="2"/></svg>' }, ARROW = { UP: 0, RIGHT: 90, DOWN: 180, LEFT: 270 };
const SAY = { VIEW: 'tlačidlo View', MENU: 'tlačidlo Menu', LS: 'stlačiť ľavú páčku', RS: 'stlačiť pravú páčku', UP: 'krížový ovládač hore', DOWN: 'krížový ovládač dole', LEFT: 'krížový ovládač vľavo', RIGHT: 'krížový ovládač vpravo', L: 'ľavá páčka', R: 'pravá páčka', DPAD: 'krížový ovládač' };
/** Obrázok tlačidla: farebné kruhy A B X Y, zaoblené LB RB, spúšte LT RT, páčky a kríž. */
export function glyph(b, fam = 'xbox') {
  const kind = 'ABXY'.includes(b) ? 'face' : ['LB', 'RB'].includes(b) ? 'bump' : ['LT', 'RT'].includes(b) ? 'trig' : ['LS', 'RS', 'L', 'R'].includes(b) ? 'stk' : ['VIEW', 'MENU'].includes(b) ? 'mid' : 'dpad', txt = fam === 'ps' && PS[b] ? PS[b] : ICON[b] ?? b;
  const inner = kind === 'dpad' ? `<svg viewBox="0 0 20 20"><path d="M7 1h6v6h6v6h-6v6H7v-6H1V7h6z" fill="#2b303b" stroke="#8d96a6"/>${b in ARROW ? `<path d="M7 1h6v6l-3 3-3-3z" fill="#fff" transform="rotate(${ARROW[b]} 10 10)"/>` : ''}</svg>` : kind === 'stk' ? `<i>${b[0]}</i>` : txt;
  return `<span class="gp ${kind} ${fam} g-${b}${b === 'LS' || b === 'RS' ? ' push' : ''}" role="img" aria-label="${SAY[b] ?? b}">${inner}</span>`;
}

const SCROLL = '.setbody, .vm-telo', FOCUS = 'button:not([disabled]),input:not([disabled]),select,textarea,a[href],label.pickfile', shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; };
export class Pad {
  constructor(game) {
    this.g = game; this.cfg = tidy(game.prefs.pad); this.on = false; this.fam = 'xbox'; this.name = ''; this.was = []; this.move = { x: 0, y: 0 }; this.rep = 0; this.sprint = false; this.index = null;
    addEventListener('gamepadconnected', (e) => { this.name = this.title(e.gamepad.id); this.fam = family(e.gamepad.id); if (this.g.state) this.g.hud?.toast('Ovládač je pripojený', this.name); this.changed?.(); });
    addEventListener('gamepaddisconnected', (e) => { if (e.gamepad.index !== this.index && this.index !== null) return; const was = this.on; this.index = null; this.name = ''; this.drop(); this.use(false); if (was && this.g.state === 'play' && !this.g.dialogue.active) this.g.pause(); this.changed?.(); });
    const off = (e) => { if (e.isTrusted) this.use(false); }; for (const n of ['keydown', 'pointerdown', 'wheel']) addEventListener(n, off, { passive: true, capture: true }); let mx = 0; addEventListener('pointermove', (e) => { if (!this.on || !e.isTrusted) return; mx += Math.abs(e.movementX) + Math.abs(e.movementY); if (mx > 60) { mx = 0; this.use(false); } }, { passive: true });
  }
  title(id) { return id.replace(/\(.*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim().slice(0, 48) || 'Herný ovládač'; }
  save() { this.g.savePrefs({ pad: this.cfg }); }
  /** Značka akcie pre to, čím sa práve hrá. Pri prepnutí sa všetky na obrazovke vymenia samy. */
  mark(a) { return this.on ? glyph(this.cfg.map[HOLD_OF[a] ?? a], this.fam) + (HOLD_OF[a] ? '<i class="drz" aria-label="podržať">…</i>' : '') : KEYB[a]; }
  key(a) { return `<kbd data-k="${a}"${this.on ? ' class="pad"' : ''}>${this.mark(a)}</kbd>`; }
  use(on) { if (this.on === on) return; this.on = on; document.body.classList.toggle('pad', on); if (on) { this.g.input.setTouch(false); if (this.g.input.locked) this.g.input.free(); } else document.querySelector('.padfocus')?.classList.remove('padfocus'); this.refresh(); this.changed?.(); }
  refresh() { for (const e of document.querySelectorAll('kbd[data-k]')) { e.innerHTML = this.mark(e.dataset.k); e.classList.toggle('pad', this.on); } }
  drop() { const i = this.g.input; for (const s of ['a1', 'a2', 'a3', 'bonus', 'defense', 'super']) if (this.was.length) i.release(s); this.was = []; i.pad.x = i.pad.y = 0; i.hore = i.dole = i.run = this.sprint = false; this.hold(false); }
  buzz(ms, k = 0.5) { if (!this.on || !this.g.look.shake || !this.cfg.buzz) return; this.raw?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k * this.cfg.buzz, weakMagnitude: Math.min(1, k * 1.4) * this.cfg.buzz }).catch?.(() => {}); }

  /** Číta sa vždy čerstvý stav: Chrome ho pri každom volaní vracia ako nový objekt. */
  poll(dt) {
    const all = navigator.getGamepads?.() ?? []; let p = this.index !== null ? all[this.index] : null; if (!p?.connected) p = null;
    for (const q of all) if (q?.connected && q !== p && (!p || (q.buttons.some((b) => b.pressed) && !p.buttons.some((b) => b.pressed)))) p = q; if (!p) { if (this.was.length) this.drop(); return; }
    if (this.index !== p.index) { this.index = p.index; this.fam = family(p.id); this.name = this.title(p.id); } this.raw = p;
    const down = BUTTONS.map((n, i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > (this.was[i] ? 0.25 : 0.4)); }), hit = {}, up = {}; BUTTONS.forEach((n, i) => { if (down[i] && !this.was[i]) hit[n] = true; if (!down[i] && this.was[i]) up[n] = true; });
    const D = this.cfg.dead, L = stick(p.axes[0] ?? 0, p.axes[1] ?? 0, D), R = stick(p.axes[2] ?? 0, p.axes[3] ?? 0, D); this.was = down; if (!this.on && (Object.keys(hit).length || Math.hypot(L.x, L.y) > 0.4 || Math.hypot(R.x, R.y) > 0.4)) this.use(true); if (!this.on) return;
    if (Object.keys(hit).length) this.g.audio.resume?.(); this.held = Object.fromEntries(BUTTONS.map((n, i) => [n, down[i]]));
    if (this.listen) { const b = Object.keys(hit)[0]; if (b) { const f = this.listen; this.listen = null; f(b); } return; }
    const g = this.g, i = g.input, menu = document.getElementById('screen').childElementCount > 0; i.pad.x = i.pad.y = 0; i.run = false;
    if (menu || g.dialogue.active || g.state !== 'play') for (const a in this.dl) this.dl[a] = -1; if (menu) return this.menu(dt, hit, L, R); if (g.dialogue.active) return this.talk(dt, hit, L); if (g.state !== 'play') return;
    const M = this.cfg.map, h = (a) => hit[M[a]];
    i.pad.x = L.x; i.pad.y = L.y; if (h('run')) this.sprint = !this.sprint; if (Math.hypot(L.x, L.y) < 0.3) this.sprint = false; i.run = this.sprint;
    if (i.enabled) { const q = (v) => Math.sign(v) * Math.abs(v) ** 1.6, s = 1150 * this.cfg.speed * dt; i.look.x += q(R.x) * s; i.look.y += q(R.y) * s * 0.62; if (h('zoom')) { this.far = ((this.far ?? 0) + 1) % 3; i.zoom += [-6, 3, 3][this.far]; } }
    for (const a of ['a1', 'a2', 'a3', 'bonus', 'defense', 'super']) { if (h(a)) i.press(a); if (up[M[a]]) i.release(a); } const volno = !g.near && M.use === 'A'; /* tlačidlo rozhovoru skáče, keď nie je s kým */ this.podrz(dt, down, i); for (const a in CODES) if (h(a) && !HOLD[a]) i.emit('key', a === 'use' && volno ? 'KeyC' : CODES[a]); i.hore = down[BUTTONS.indexOf(M.jump)] || (down[0] && M.use === 'A' && (volno || i.hore)); i.dole = down[BUTTONS.indexOf(M.dodge)];
  }
  /** Krátke stlačenie otvorí ponuku až pri pustení, podržanie spraví druhú akciu. */
  podrz(dt, down, i) { const D = (this.dl ??= {}); for (const a in HOLD) { const on = down[BUTTONS.indexOf(this.cfg.map[a])]; if (on && D[a] === undefined) D[a] = 0; else if (on && D[a] >= 0 && (D[a] += dt) > HOLD_T) { D[a] = -1; i.emit('key', HOLD[a]); } else if (!on && D[a] !== undefined) { const t = D[a]; delete D[a]; if (t >= 0) i.emit('key', CODES[a]); } } }
  /** Kroky po ponuke: prvý hneď, pri držaní sa po chvíli opakujú. */
  dir(dt, L) { const H = this.held, x = (H.RIGHT ? 1 : 0) - (H.LEFT ? 1 : 0) || (Math.abs(L.x) > 0.55 && Math.abs(L.x) > Math.abs(L.y) ? Math.sign(L.x) : 0), y = (H.DOWN ? 1 : 0) - (H.UP ? 1 : 0) || (Math.abs(L.y) > 0.55 && Math.abs(L.y) >= Math.abs(L.x) ? Math.sign(L.y) : 0); if (!x && !y) { this.rep = 0; this.first = true; return null; } if ((this.rep -= dt) > 0) return null; this.rep = this.first ? 0.36 : 0.11; this.first = false; return { x, y }; }
  talk(dt, hit, L) {
    const box = document.getElementById('s-choices'), list = [...box.children]; if (list.length) { const d = this.dir(dt, L); let k = list.findIndex((e) => e.classList.contains('padfocus')); if (k < 0) { k = 0; this.focus(list[0]); } if (d) this.focus(list[(k + (d.y || d.x) + list.length) % list.length]); if (hit.A) { this.g.choose(Math.max(0, list.findIndex((e) => e.classList.contains('padfocus')))); } return; }
    if (hit.MENU && this.g.ext.rad.tu) return this.g.ext.rad.preskoc(); if (hit.A || hit.B || hit[this.cfg.map.use]) this.g.advanceDialogue();
  }
  focus(e) { document.querySelector('.padfocus')?.classList.remove('padfocus'); if (!e) return; e.classList.add('padfocus'); e.focus?.({ preventScroll: true }); e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
  hold(on) { if (this.tense === on) return; this.tense = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: 'Space' })); }
  menu(dt, hit, L, R) {
    const root = document.getElementById('screen'), g = this.g, back = () => { const e = root.querySelector('.menu [data-a=ok], .menu [data-a=no], .menu [data-a=back], .menu [data-a=n], .kr-hore [data-a=ok]'); if (e) e.click(); else if (g.state === 'pause' && g.resumable) g.resume(); };
    const lock = root.querySelector('.panel.lock'); if (lock && g.lockNow) { const x = L.x || (this.held.RIGHT ? 0.6 : 0) - (this.held.LEFT ? 0.6 : 0); if (x) g.lockNow.move(x * dt * 70); this.hold(this.held.A || this.held.RT); if (hit.B) { this.hold(false); back(); } return; } this.hold(false);
    if (this.mapa && root.querySelector('.vmapa')) { this.mapa(R, dt, (this.held.RT ? 1 : 0) - (this.held.LT ? 1 : 0)); R = { x: 0, y: 0 }; }
    if (hit.B) return back(); if (g.state === 'pause' && g.resumable && (hit[this.cfg.map.pause])) return g.resume();
    const list = [...root.querySelectorAll(FOCUS)].filter(shown); if (!list.length) return; let at = root.querySelector('.padfocus') ?? (list.includes(document.activeElement) ? document.activeElement : null); if (this.into || !at || !list.includes(at)) { at = list.find((e) => this.last && !this.into && this.same(e) === this.last) ?? (this.into ? list.find((e) => e.closest(SCROLL)) : null) ?? root.querySelector('.btn.main') ?? list[0]; this.into = false; this.focus(at); } else if (!at.classList.contains('padfocus')) this.focus(at);
    if (hit.LB || hit.RB) { const T = [...root.querySelectorAll('.tabs:not(.pre) button')], k = T.findIndex((e) => e.getAttribute('aria-pressed') === 'true'); if (T.length) { this.last = null; this.into = true; T[(k + (hit.RB ? 1 : -1) + T.length) % T.length].click(); return; } }
    if (R.y) { let b = at; while (b && b !== root && b.scrollHeight <= b.clientHeight + 2) b = b.parentElement; (b && b !== root ? b : root.querySelector('.setbody, .panel'))?.scrollBy(0, R.y * dt * 900); }
    const d = this.dir(dt, L); if (d) { if (d.x && this.nudge(at, d.x)) return; const n = this.next(list, at, d); if (n) { this.focus(n); this.last = this.same(n); g.audio.play('tick', null, 0.5); } } if (hit.A) { this.last = this.same(at); if (at.tagName === 'SELECT') this.nudge(at, 1, true); else if (at.tagName === 'TEXTAREA' || at.type === 'text') at.focus(); else at.click(); }
  }
  /** Ponuka sa po zmene prekreslí; podľa tohto sa výber vráti na to isté tlačidlo. */
  same(e) { return Object.entries(e.dataset).map((x) => x.join('=')).join() || e.id; }
  nudge(e, x, wrap) {
    if (e.type === 'range') { const v = e.value; if (x > 0) e.stepUp(); else e.stepDown(); if (e.value !== v) { e.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(this.done); this.done = setTimeout(() => e.dispatchEvent(new Event('change', { bubbles: true })), 260); } return true; }
    if (e.tagName === 'SELECT') { const n = e.options.length, k = e.selectedIndex + x; e.selectedIndex = wrap ? (k + n) % n : Math.min(n - 1, Math.max(0, k)); e.dispatchEvent(new Event('change', { bubbles: true })); return true; } return false;
  }
  /** Najbližší prvok v danom smere; odbočenie nabok stojí viac než cesta dopredu. */
  next(list, at, d) {
    const a = at.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2; const box = at.closest(SCROLL); let best = null, s = 1e9; for (const e of list) { if (e === at) continue; const r = e.getBoundingClientRect(), own = e.closest(SCROLL); if (own && own !== box) { const c = own.getBoundingClientRect(); if (r.bottom < c.top + 8 || r.top > c.bottom - 8) continue; } const out = box && own !== box ? 4000 : 0, gap = d.x ? (d.x > 0 ? r.left - a.right : a.left - r.right) : d.y > 0 ? r.top - a.bottom : a.top - r.bottom; if (gap < -4) continue; const side = d.x ? Math.max(0, r.top - cy, cy - r.bottom) : Math.max(0, r.left - cx, cx - r.right), v = Math.max(0, gap) + side * 2.5 + (d.y ? out : 0); if (v < s) { s = v; best = e; } } return best;
  }
}
