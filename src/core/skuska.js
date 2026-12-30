/** Test výkonu: prejde vybrané oblasti s veľkým bojom od najvyššej grafiky po najnižšiu a podľa čísel nastaví automatickú kvalitu.
    Beží na dočasnej partii mimo uloženej hry; kým je `game.bench` nastavený, hra nič neukladá a kvalitu si sama nemení. */
import { GFX } from '../render/gfx.js';
import { Bag } from '../quests/Bag.js';

export const LEVELS = ['ultra', 'high', 'medium', 'low'];
/** Miesto boja a kto tam útočí: v každej oblasti rovnaký počet, aby sa dali porovnať. */
export const STAGES = [['mesto', [0, 6, 180], ['vojak', 'straz', 'lukostrelec', 'vojak', 'temnik']], ['hrad', [0, 28, 180], ['straz', 'temnik', 'lukostrelec', 'padly', 'vojak']], ['les', [24, 14, 180], ['vlk', 'prizrak', 'obor', 'tien', 'klon']], ['podsvetie', [0, 8, 180], ['temnik', 'prizrak', 'padly', 'temnik', 'tien']]];
export const FOES = 20;
/** O koľko sa smie pri danej úrovni znížiť rozlíšenie, kým je lepšia nižšia úroveň: [podiel z plného, najmenej]. */
const LEAST = { ultra: [0.75, 0.8], high: [0.6, 0.8], medium: [0.75, 0.7], low: [0.8, 0.5] };
const FIXED = 0.25, SPARE = 0.9; // časť práce karty, ktorá od rozlíšenia nezávisí, a rezerva

/** Drží meranie cieľ? Priemer musí sedieť a oneskorená smie byť najviac každá dvadsiata snímka. */
export const fits = (s, goal) => s.fps >= goal * 0.93 && s.p95 <= (1000 / goal) * 1.7;
const slower = (a, b) => (b.fps < a.fps ? b : a);
/** Cieľ testu: pri automatike 60 snímok, vyššia frekvencia je až bonus. Voľba hráča má prednosť. */
export const target = (want, hz) => Math.min(hz, want === 'auto' ? 60 : want);
/** Rozlíšenie, pri ktorom by úroveň mala cieľ udržať, alebo 0, ak ju brzdí procesor či by bol obraz pririedky. */
export function shrink(level, s, goal, full) {
  const room = (1000 / goal) * SPARE; if (s.logic + s.draw > 1000 / goal) return 0; const cost = s.gpu ?? 1000 / s.fps, q = (room / cost - FIXED) / (1 - FIXED); if (q <= 0) return 0;
  const [part, least] = LEAST[level], scale = Math.floor(s.scale * Math.min(0.95, Math.sqrt(q)) * 20) / 20; return scale + 1e-6 >= Math.min(full, Math.max(least, full * part)) ? scale : 0;
}
/** Kandidáti od najkrajšieho: čo test overil naživo, má `sure`, ostatné treba ešte preveriť v najťažšej oblasti. */
export function plan(rows, goal, zones) {
  const out = []; for (const level of LEVELS) { const L = rows.filter((r) => r.level === level); if (L.length < zones) continue; const w = L.reduce(slower); if (L.every((r) => fits(r, goal))) { out.push({ level, scale: w.scale, zone: w.zone, fps: w.fps, sure: true }); break; } const scale = Math.min(...L.map((r) => (fits(r, goal) ? r.scale : shrink(level, r, goal, r.scale)))); if (scale) out.push({ level, scale, zone: w.zone, fps: w.fps, full: w.scale }); }
  if (!out.at(-1)?.sure) { const L = rows.filter((r) => r.level === 'low'), w = L.length ? L.reduce(slower) : null; out.push({ level: 'low', scale: w && w.why !== 'gpu' ? w.scale : LEAST.low[1], sure: true, last: true }); } /* rozlíšenie sa uberie iba vtedy, keď brzdí karta */; return out;
}

const n1 = (v) => v.toFixed(1), row = (r) => `${r.zone} | ${r.level} ${Math.round(r.scale * 100)} % | ${n1(r.fps)} | ${n1(1000 / r.p95)} | ${n1(r.low)} | ${n1(r.logic)} | ${n1(r.draw)} | ${r.gpu === null ? '?' : n1(r.gpu)} | ${Math.round(r.held * 100)} | ${r.jam} | ${r.why} | ${r.calls} | ${Math.round(r.tris / 1000)} | ${r.foes}${r.late ? ' | povrchy sa nestihli načítať' : ''}`;
/** Výstup na skopírovanie: všetko, čo treba na úpravu hry, bez mena hráča a uloženej hry. */
export function report(R, info) {
  return ['Odotia, test výkonu', ...Object.entries(info).map(([k, v]) => `${k}: ${v}`), `cieľ: ${R.goal} fps, trval ${Math.round(R.sec)} s`, `výsledok: ${R.pick.level}, rozlíšenie ${Math.round(R.pick.scale * 100)} %, strop ${R.pick.cap} fps${R.pick.last ? ', cieľ neudržala žiadna úroveň' : ''}`, '',
    'oblasť | grafika | fps | fps v najhorších 5 % | fps v najhoršom 1 % | hra ms | kreslenie ms | karta ms | čakanie na kartu % | zaseknutia | brzda | volania | tisíce trojuholníkov | postavy', ...R.rows.map(row), ...(R.checks.length ? ['', 'overenie s upraveným rozlíšením', ...R.checks.map(row)] : []), ...(R.skipped.length ? ['', `vynechané, lebo úroveň nestíhala už predtým: ${R.skipped.join(', ')}`] : [])].join('\n');
}

const BLASTS = [(f, p) => f.explosion(p, 3.2, '#ff8a3a'), (f, p, h) => f.lightning(h.clone().setY(h.y + 6), p, '#8ad0ff'), (f, p) => f.smash(p, 3.4, '#ffb060'), (f, p) => f.supernova(p, 6, '#8ab8ff'), (f, p, h, yaw) => f.breath(h.clone().setY(h.y + 1.5), yaw, 9, '#ff7a30'), (f, p) => f.aura(p, '#b07aff', 1.8), (f, p) => f.vanish(p.clone(), '#9affc0')];
export class Bench {
  /** `time` v milisekundách: rozbeh po zmene, dĺžka merania, najdlhšie čakanie; `show` kreslí priebeh a `stages` skráti skúšku v testoch. */
  constructor(g, { show = () => {}, stages = STAGES, time = { wait: 1500, run: 4000, max: 9000 }, least = 24 } = {}) { this.g = g; this.show = show; this.stages = stages; this.time = time; this.least = least; this.rows = []; this.checks = []; this.skipped = []; this.off = null; this.t = 0; this.foes = []; this.live = null; }
  /** Prebehne celý test. Vráti výsledok, alebo `null`, ak ho hráč zrušil. Hru vždy vráti do čistej ponuky. */
  async run() {
    const g = this.g, was = g.quality, t0 = performance.now(), info = g.renderer.info, hide = () => { if (document.hidden) this.cancel('hidden'); }, key = (e) => { if (e.code === 'Escape') this.cancel(); }; let R = null; if (g.bench || g.state !== 'menu') return null;
    g.bench = this; info.autoReset = false; info.reset(); document.addEventListener('visibilitychange', hide); addEventListener('keydown', key);
    try {
      const goal = target(g.tempo.want, g.tempo.hz), all = this.stages.length * LEVELS.length, dead = new Set(); g.tempo.cap = 120; let done = 0;
      for (const stage of this.stages) for (const level of LEVELS) {
        if (this.off) break; this.show({ zone: stage[0], level, done: done++ / all }); if (dead.has(level)) { this.skipped.push(`${stage[0]} ${level}`); continue; }
        const r = await this.measure(stage, level); if (!r) break; this.rows.push(r); if (level !== 'low' && r.fps < goal / 5) dead.add(level);
      }
      if (!this.off) R = { goal, rows: this.rows, checks: this.checks, skipped: this.skipped, pick: await this.pick(goal) }; if (this.off) R = null; else R.sec = (performance.now() - t0) / 1000;
    } finally {
      document.removeEventListener('visibilitychange', hide); removeEventListener('keydown', key); info.autoReset = true; g.bench = null; g.hud.barks = []; g.hud.barkT = 0; if (R) { this.before = { quality: g.prefs.quality ?? 'auto', auto: g.prefs.auto ?? null }; use(g, R.pick); } else g.setQuality(was); await g.toMenu();
    }
    return R;
  }
  /** Najkrajšie nastavenie, ktoré cieľ naozaj udrží. Odhad rozlíšenia sa preverí v oblasti, kde to bolo najťažšie. */
  async pick(goal) {
    const cap = (fps) => (fps >= Math.min(this.g.tempo.hz, 120) * 0.93 ? 120 : 60);
    for (const c of plan(this.rows, goal, this.stages.length)) {
      if (c.sure) return { level: c.level, scale: c.scale, cap: c.last ? 60 : cap(c.fps), last: !!c.last }; let scale = c.scale;
      for (let i = 0; i < 2 && scale; i++) { this.show({ zone: c.zone, level: c.level, done: 1, check: true }); const r = await this.measure(this.stages.find((s) => s[0] === c.zone), c.level, scale); if (!r) return null; this.checks.push(r); if (fits(r, goal)) return { level: c.level, scale, cap: cap(r.fps), last: false }; scale = shrink(c.level, r, goal, c.full); }
    }
    return null;
  }
  async measure([zone, spot, kinds], level, scale) {
    const g = this.g; if (this.zone !== zone) await g.fade(() => this.enter(zone, spot, kinds, level), g.data.zones[zone].name); else { g.setQuality(level); } if (scale) { g.scale = scale; g.resize(); }
    let ready = false; g.ready.then(() => { ready = true; }); await g.settled(15000, 12000, () => this.off); if (this.off) return null; this.arrange(); g.warm(); g.meter.clear(this.time.wait); this.t = 0; this.calls = this.tris = this.shots = 0;
    await new Promise((ok) => { this.live = ok; if (this.off) ok(); }); this.live = null; if (this.off) return null;
    return { zone, level, scale: g.scale, ...g.meter.sum(g.tempo, this.least), calls: Math.round(this.calls / this.shots), tris: Math.round(this.tris / this.shots), foes: g.combat.chars.length, late: !ready };
  }
  /** Dočasná partia bez uloženej hry. Nič z nej sa nezapisuje a po teste zanikne. */
  enter(zone, spot, kinds, level) {
    const g = this.g; g.dropMenu(); if (g.party) for (const c of g.party) g.dropView(c); g.clearZone(); g.reset(); g.quests.step = g.data.stepOf('h_morvan'); g.dialogue.play = () => {}; g.triggers.tick = () => {}; g.bag = new Bag(g.data.items, g.data.zones, 'gadin'); g.hud.barks = []; g.hud.barkT = 9; g.makeParty('gadin'); g.setQuality(level); g.setZone(zone, spot); g.state = 'test'; g.hud.show(true); g.combat.enemyDamage = 0.02; this.zone = zone; this.spot = g.hero.pos.clone();
    this.foes = Array.from({ length: FOES }, (_, i) => { const e = g.spawnEnemy(kinds[i % kinds.length], spot[0], spot[1]); e.maxHp = e.hp = 1e7; e.ai.awake = true; return e; }); this.arrange();
  }
  /** Každé meranie začína rovnako: bez starých efektov, hrdinovia v strede, nepriatelia v troch kruhoch okolo. */
  arrange() {
    const g = this.g, m = g.zoneMap; for (const o of g.combat.objects) o.view?.remove(); g.combat.objects = []; for (const l of g.fx.live) if (!l.keep) l.t = l.dur; g.party.forEach((c, i) => { c.pos.copy(this.spot); c.pos.x += [0, 1.6, -1.6, 0.8][i]; m.resolve(c.pos, c.radius); m.ground(c.pos); c.dash = null; }); this.foes.forEach((e, i) => { const a = i * 2.4, r = 3.5 + (i % 3) * 2.6; e.pos.set(this.spot.x + Math.sin(a) * r, 0, this.spot.z + Math.cos(a) * r); m.resolve(e.pos, e.radius, 'enemy'); m.ground(e.pos); e.dash = null; });
    g.camYaw = this.spot.z > 0 ? Math.PI : 0; g.camPitch = 0.28; g.zoom = 7; g.snapCam = true; this.k = this.n = 0;
  }
  /** Po každej snímke: nepretržité útoky celej partie, výbuchy a otáčanie kamery. Poradie je vždy rovnaké. */
  tick(ms) {
    const g = this.g, I = g.renderer.info, h = g.hero; if (this.live) { this.calls += I.render.calls; this.tris += I.render.triangles; this.shots++; this.t += ms; } I.reset(); if (!h || !this.live) return; g.camYaw += ms * 0.0005; g.fx.shakeAmt = Math.min(g.fx.shakeAmt, 0.12); g.hud.toasts.length = Math.min(1, g.hud.toasts.length); g.hud.barks.length = 0; g.hud.barkT = 9; for (const c of g.party) { c.hp = c.maxHp; c.mana = c.maxMana; }
    if ((this.k -= ms) <= 0) {
      this.k = 280; const n = this.n++, e = this.foes[(n * 7) % this.foes.length], c = g.party[n % 3], slot = ['a1', 'a2', 'super', 'a3', 'defense'][n % 5], a = c.ability(slot); if (a && a.type !== 'transform') { c.cooldowns = {}; c.lockT = 0; c.use(slot, { yaw: Math.atan2(e.pos.x - c.pos.x, e.pos.z - c.pos.z), target: e, point: e.pos.clone() }, g.combat); }
      if (n % 2) BLASTS[(n >> 1) % BLASTS.length](g.fx, e.pos, h.pos, g.camYaw);
    }
    const T = this.time, on = this.t - T.wait; if ((on >= T.run && g.meter.n >= this.least) || (on >= T.max && g.meter.n > 4)) { if (g.meter.n < this.least) this.least = g.meter.n; this.live(); }
  }
  cancel(why = 'user') { this.off ??= why; this.live?.(); }
  /** Grafická karta to neuniesla a stránka sa načíta znova: ostane úroveň o stupeň nižšia, než pri ktorej test spadol. */
  fallback() { const l = LEVELS[Math.min(3, LEVELS.indexOf(this.g.level) + 1)]; return { quality: 'auto', auto: { level: l, scale: Math.min(1, GFX[l].scale), cap: 60 } }; }
}
/** Zapíše výsledok do automatickej kvality. Hra z neho začne a počas hrania si ešte môže ubrať. */
export function use(g, { level, scale, cap }) { g.savePrefs({ quality: 'auto', auto: { level, scale, cap, test: true } }); g.setQuality('auto'); }
