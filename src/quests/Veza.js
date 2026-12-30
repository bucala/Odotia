import * as THREE from 'three';
import { angDiff, dist2 } from '../core/math.js';
import { DIM, KOLESO, buildVeza, srdce } from '../world/veza.js';
import { buildMajak } from '../world/majak.js';

const OMEGA = 2.7, HIT = 0.5, NEAR = 14, NIC = [];
/** Jeden krok kyvadla. Srdce narazí na plášť, keď sa zvon vykloní cez HIT; vtedy vráti silu úderu podľa celého rozkyvu, inak 0. `skor` je oneskorenie zvuku v zariadení: o toľko skôr sa úder ohlási, aby ho bolo počuť presne pri náraze. */
export function sway(s, dt, skor = 0) {
  const w = s.v; s.v += (-OMEGA * OMEGA * Math.sin(s.a) - s.v * 0.16) * dt; s.a += s.v * dt; if (w * s.v < 0 && Math.abs(s.a) < 0.012) { s.a = 0; s.v = 0; }
  const k = Math.sign(s.v), von = k * (s.a + s.v * skor); if (von < HIT) { if (s.k === k) s.k = 0; return 0; } if (s.k === k || k * s.a < 0) return 0; const A = Math.acos(Math.max(-1, Math.cos(s.a) - (s.v / OMEGA) ** 2 / 2)); if (A <= HIT + 0.01) return 0; s.k = k; return Math.min(1, A);
}
/** Potiahnutie lana vždy pridá v smere, ktorým sa zvon práve hýbe, najviac však po bezpečný rozkyv. */
export function pull(s) { s.v += (s.v < 0 ? -1 : 1) * 1.05; const max = OMEGA * 1.0; s.v = Math.max(-max, Math.min(max, s.v)); }

/** Kostolná veža: výstup po točitých schodoch, zvon, zatúlané holuby a nápis na oltári.
 * Srdce zvona je do Odvety na námestí obviazané a zvon iba duní; po nej Peter prezradí prečo a na veži už sedia vyplašené holuby.
 * Ďalej: uzol je zaliaty smolou (`zvon_uzol`) → pytliak požičia nôž (`zvon_noz`) → voľný zvon vyženie holuby do lesa (`holuby_let`) → Ynudu hľadá píšťalku (`pistalka_slub`, trvá `cakanie` hlavných úloh) → v lese na ňu hrdina zapíska (`holuby_doma`) → holubia zbroj. */
export class Veza {
  constructor(game) { this.g = game; this.v = null; }
  get cfg() { return this.g.data.life.veza; }
  get def() { return this.g.zone?.def?.veza; }
  /** Vie už hrdina, že srdce je iba obviazané? */
  get vie() { const Q = this.g.quests; return Q.step > (this.krok ??= Q.data.main.findIndex((q) => q.id === this.cfg.uloha)); }
  /** Je srdce voľné? V staršej hre, kde zvon už vyplašil holuby, ostáva voľné. */
  get volny() { const F = this.g.flags; return !!(F.zvon_volny || F.holuby_doma); }
  enter() {
    const g = this.g, d = this.def; if (!d) return; this.v = (d.majak ? buildMajak : buildVeza)(g.scene, d, g.zone.lights, g.zone); this.s = { a: 0, v: 0 }; this.t = 0; this.trail = []; this.v.show(null); if (!d.majak) this.v.obal.visible = !this.volny; const sp = this.v.sp; sp.allow = (p) => p === g.hero?.pos || p === this.cat?.pos; g.zoneMap.tower = sp;
    this.col = g.zoneMap.add({ x: sp.x, z: sp.z, r: DIM.RO, h: d.top + DIM.HEAD, veza: true });
  }
  clear() { this.v?.dispose(); this.v = null; if (this.g.hero) this.g.hero.up = false; for (const c of this.g.party ?? []) { c.up = false; if (c.tower) { c.goal = null; c.tower = false; } } }
  get cat() { return this.g.party?.find((c) => c.immortal); }
  /** Chôdza po točitých schodoch: dopredu a dozadu sa kráča po oblúku a pohľad sa otáča spolu so schodmi, takže stačí držať jeden kláves. */
  schody(d, v, dt) {
    const g = this.g, h = g.hero, sp = this.v?.sp; if (!sp || !this.in || this.vyska > sp.top - 0.3) { this.f = null; return; } const [r, f] = sp.polar(h.pos), a = f + sp.a0; if (this.f !== null && this.f !== undefined && this.vyska > 0.12) g.camYaw += angDiff(this.f, a); this.f = a; if (d.lengthSq() < 0.01 || this.vyska < 0.12 && f < DIM.DOOR * 2.2) return;
    const s = Math.sin(a), c = Math.cos(a), t = d.x * c - d.z * s, q = d.x * s + d.z * c, L = d.length(); if (Math.abs(t) < 0.35 * L) return; const k = Math.sign(t) * L * v * 0.82, w = (1.7 - r) * 2.2 * L + q * v * 0.35; h.move.set(c * k + s * w, 0, -s * k + c * w);
    const ciel = a + (t > 0 ? Math.PI / 2 : -Math.PI / 2), e = angDiff(g.camYaw, ciel); if (Math.abs(e) < 1.1) g.camYaw += e * (1 - Math.exp(-1.6 * dt));
  }
  /** Výška hrdinu nad podlahou veže. */
  get vyska() { return this.g.hero.pos.y - this.v.sp.y0; }
  get majak() { return !!this.def?.majak; }
  /** Je hrdina vo veži? */
  get in() { return !!this.v?.sp.has(this.g.hero.pos); }
  /** Miesta, kde sedia holuby od Odvety, kým ich nevyplaší zvon. */
  get perches() { return this.v && !this.majak && this.vie && !this.g.flags.holuby_doma && !this.g.flags.holuby_let ? this.v.sills : NIC; }
  /** Koľko holubov chovateľovi chýba, či už sedia na veži, alebo v lese. */
  get chyba() { const F = this.g.flags; return this.def && !this.majak && this.vie && !F.holuby_doma ? 5 : 0; }
  /** Vyplašené holuby na lesnej čistine. */
  get vLese() { const F = this.g.flags, L = this.cfg.les; return this.g.zone?.id === L.zone && !!F.holuby_let && !F.holuby_doma ? L : null; }
  miesta() { const L = this.vLese; if (!L) return this.perches; return Array.from({ length: 5 }, (_, i) => { const x = L.pos[0] + Math.sin(i * 2.4) * (0.7 + i * 0.35), z = L.pos[1] + Math.cos(i * 2.4) * (0.7 + i * 0.35); return { x, y: this.g.zoneMap.heightAt(x, z), z, yaw: i * 1.9 }; }); }
  /** Kamera vo veži: bližšia polovica múru sa nekreslí, prekáža iba kostol a okolité domy. */
  tick(dt) {
    if (this.vLese) this.cistina(); if (!this.v) return; const g = this.g, h = g.hero, v = this.v, inn = this.in, y = this.vyska, top = v.sp.top; v.show(inn ? y : null, inn ? h.pos : null); h.up = inn && y > 1.8;
    const cat = this.cat; if (cat) { cat.up = h.up; if (inn) { const l = this.trail.at(-1); if (!l || Math.hypot(l.x - h.pos.x, l.y - h.pos.y, l.z - h.pos.z) > 0.25) this.trail.push(h.pos.clone()); if (this.trail.length > 7) this.trail.shift(); } }
    if (cat) { if (inn && y > 0.3) { const q = this.trail[0]; if (q) { const d = Math.hypot(q.x - cat.pos.x, q.z - cat.pos.z), far = d > 4 || Math.abs(q.y - cat.pos.y) > 1.2; v.sp.in.add(cat.pos); if (far) cat.pos.copy(q); else if (this.trail.length > 6) { const k = Math.min(1, dt * 5); if (d > 0.12) cat.yaw = Math.atan2(q.x - cat.pos.x, q.z - cat.pos.z); cat.pos.lerp(q, k); } cat.move.set(0, 0, 0); cat.goal = cat.pos.clone(); cat.tower = true; } } else if (cat.tower) { cat.tower = false; cat.goal = null; if (!inn) { v.sp.in.delete(cat.pos); this.trail = []; const o = v.sp.at(DIM.RO + 1.4, DIM.DOOR); cat.pos.set(o.x, v.sp.y0, o.z); g.zoneMap.ground(cat.pos); } } }
    // ostatní počkajú pri dverách
    const wait = inn && !g.homes.now; let i = 0; for (const c of g.party) { if (c === h || c.immortal) continue; if (wait) { const o = v.sp.at(DIM.RO + 1.7, DIM.DOOR + (i++ ? 0.35 : -0.35)); c.goal = o; c.tower = true; } else if (c.tower) { c.goal = null; c.tower = false; } }
    this.t = Math.max(0, this.t - dt); if (this.majak) { if (inn && y > top - 0.5 && !g.flags.majak_hore) { g.raise('majak_hore'); for (const l of g.data.zivot.majak.hore) g.tell('bark', l); g.save(); } return; } if (inn && y > top - 0.5 && !g.flags.zvonica) { g.raise('zvonica'); this.say(this.cfg.hore); g.save(); }
    if (inn && y > top - 0.5 && this.vie) { if (this.perches.length && !g.flags.holuby_videl) { g.raise('holuby_videl'); this.say(this.cfg.holuby); } if (!this.volny && !g.flags.zvon_povraz) { g.raise('zvon_povraz'); this.say(this.cfg.zviazane); } }
    if (g.birds && !g.birds.away && !g.dialogue?.active && this.perches.length && g.birds.stray(this.perches)) { g.audio.play('flutter', null, 0.8); g.hud.toast(...this.cfg.uleteli); }
    this.swing(dt);
  }
  swing(dt) {
    const s = this.s, v = this.v; if (!s.a && !s.v) return; const n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { const f = sway(s, dt / n, this.g.audio.oneskorenie ?? 0); if (f) this.toll(f); }
    v.swing.rotation.x = s.a; v.tongue.rotation.x = srdce(s.a) * (this.volny ? 1 : 0.84); v.rope.position.y = v.sp.top + 3.32 - Math.sin(s.a) * KOLESO;
  }
  /** S obviazaným srdcom zvon iba duní, voľný znie po celom meste, aj keď kráľ zvoniť zakázal. Medzi tri zvony úlohy sa nepočíta. Holuby na okraji nevydržia ani jeden úder. */
  toll(f) {
    const g = this.g, B = this.v.bell, d = this.in ? 0 : dist2(g.hero.pos, B); if (!this.volny) { this.dunenie(f, d); return; } g.audio.play('bell', null, (1.3 + f * 0.9) / (1 + (d / 45) ** 2), 0, 0.62); g.fx.shake?.(d < NEAR ? 0.05 * f : 0); g.fx.ring(B.clone(), 3.2, '#ffe6a0', 0.7);
    if (!g.flags.zvon_prvy) { g.raise('zvon_prvy'); if (!g.flag('zvony_zvonia')) this.say(this.cfg.prvy); }
    if (g.flags.holuby_doma || g.flags.holuby_let) return; g.raise('holuby_let'); g.birds?.release(this.g.zone?.id === 'mesto' || !this.g.zone ? [0.2, -1] : null); g.audio.play('flutter', this.v.bell, 1); g.hud.toast(...this.cfg.vyplasene); this.say(this.cfg.leteli); g.save();
  }
  dunenie(f, d) {
    const g = this.g; g.audio.play('tupyzvon', null, (0.8 + f * 0.5) / (1 + (d / 14) ** 2), 0, 0.95); g.fx.shake?.(d < NEAR ? 0.03 * f : 0); if (g.flags.zvon_dunel) return;
    g.raise('zvon_dunel'); if (!this.vie) { g.hud.toast(...this.cfg.dunenie); this.say(this.cfg.duni); this.say(this.cfg.kliatba[g.hero.id] ?? []); } g.save();
  }
  /** Rozviaže povraz a kožu zo srdca zvona. */
  rozviaz() { const g = this.g; if (this.volny) return; if (!g.flags.zvon_noz) { this.t = 1.2; g.audio.play('creak', null, 0.5, 0, 0.7); g.hud.toast(...this.cfg.zasmoleny); if (!g.flags.zvon_uzol) this.say(this.cfg.uzol); g.raise('zvon_uzol'); g.save(); return; } g.raise('zvon_volny'); this.v.obal.visible = false; this.t = 0.6; g.audio.play('creak', null, 0.7, 0, 0.8); g.fx.burst?.(this.v.bell.clone().setY(this.v.bell.y - 0.6), '#c8b080', 24, { up: 1 }); g.hud.toast(...this.cfg.volny); this.say(this.cfg.rozviazane); g.save(); }
  /** Čistina v lese: prvý pohľad na holuby. */
  cistina() { const g = this.g, L = this.cfg.les; if (g.flags.holuby_nasiel || g.fighting || g.dialogue.active || Math.hypot(g.hero.pos.x - L.pos[0], g.hero.pos.z - L.pos[1]) > L.r + 5) return; g.raise('holuby_nasiel'); this.say(L.nasli); g.save(); }
  zapiskaj() { const g = this.g, L = this.cfg.les; if (g.flags.holuby_doma) return; g.audio.play('piskot', null, 1); g.raise('holuby_doma'); g.birds?.release([0, 1]); g.audio.play('flutter', null, 1); g.hud.toast(...L.toast); this.say(L.domov); g.save(); }
  say(l) { for (const q of l) this.g.bus.emit('bark', q); }
  ring() { pull(this.s); this.t = 0.45; this.g.audio.play('creak', null, 0.6, 0, 1.3); if (!this.g.flags.zvon_tahal) { this.g.raise('zvon_tahal'); this.say(this.cfg.tahaj); } }
  near(t) {
    if (this.majak) { if (this.in && !this.g.fighting) this.g.ext.near(t); return; }
    const g = this.g, h = g.hero.pos, L = this.vLese; if (L && g.flags.pistalka && !g.fighting) { const d = Math.hypot(h.x - L.pos[0], h.z - L.pos[1]); if (d < L.r) t(d * 0.3, { label: 'Zapískať na píšťalke', go: () => this.zapiskaj() }); } if (!this.v || g.fighting || this.majak) return; if (this.in && h.y > this.v.sp.top - 0.5 && !this.t) { if (this.vie && !this.volny) { const d = dist2(h, this.v.bell); if (d < 3.4) t(d * 0.4, { label: 'Rozviazať srdce zvona', go: () => this.rozviaz() }); return; } const d = dist2(h, this.v.hemp); if (d < 2.6) t(d * 0.5, { label: Math.abs(this.s.a) + Math.abs(this.s.v) > 0.05 ? 'Potiahnuť lano znova' : 'Potiahnuť lano zvona', go: () => this.ring() }); }
    const [x, z] = this.cfg.oltar; if (g.homes.now?.c.id === 'kostol') { const d = dist2(h, { x, z }); if (d < 2.4) t(d * 0.55, { label: 'Prečítať nápis na oltári', go: () => { g.dialogue.play('oltar_napis', () => { if (!g.flags.oltar_napis) { g.raise('oltar_napis'); g.save(); } }); } }); }
  }
  /** Ktorý rozhovor má postava pre holubiu líniu a aký príznak po ňom platí. */
  rec(id) {
    const g = this.g, F = g.flags, C = this.cfg; if (id === C.pytliak) return F.zvon_uzol && !F.zvon_noz && !this.volny ? ['lubor_noz', 'zvon_noz'] : null;
    if (id !== C.chovatel || F.holubia_zbroj || !this.vie) return null; if (F.holuby_doma) return ['ynudu_dakuje', 'holubia_zbroj'];
    if (!F.holuby_let) return F.ynudu_prosba ? null : ['ynudu_zatulane', 'ynudu_prosba']; if (F.pistalka) return null; if (!F.pistalka_slub) return ['ynudu_les', 'pistalka_slub'];
    return g.life?.epilog || g.quests.step >= (g.life?.pistalka ?? 0) + C.cakanie ? ['ynudu_pistalka', 'pistalka'] : null;
  }
  /** Pytliak požičia nôž; Ynudu sa posťažuje, sľúbi a dá píšťalku a za vrátené holuby daruje holubiu zbroj. Vráti true, keď rozhovor prebral on. */
  offer(n) {
    const g = this.g, F = g.flags, r = this.rec(n.id); if (!r) return false; const [id, znak] = r; n.talking = true;
    g.dialogue.play(id, () => { n.talking = false; if (znak !== 'holubia_zbroj') { if (znak === 'pistalka_slub') g.life.pistalka = g.quests.step; g.raise(znak); if (this.cfg.oznam[znak]) { g.audio.play('pickup'); g.hud.toast(...this.cfg.oznam[znak]); } g.save(); return; } if (F.holubia_zbroj) return; g.raise('holubia_zbroj'); const item = this.cfg.odmena[g.hero.id]; g.bag.add(item); g.audio.play('quest'); g.fx.burst(n.pos.clone().setY(n.pos.y + 1.4), '#f4f6ff', 40, { up: 5 }); g.save(); g.foundLoot({ item, coins: 0, picks: 0 }, this.cfg.dar); }); return true;
  }
}
