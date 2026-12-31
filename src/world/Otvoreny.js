import * as THREE from 'three';
import * as data from '../data/index.js';
import { makeRig, priprav, upracModely, zidesa } from '../render/models.js';
import { MOODS } from '../render/environment.js';
import { obsah } from '../quests/Obsah.js';
import { angDiff, dist2, smooth } from '../core/math.js';
import { VO_SVETE } from './kit.js';
import { pozadie } from './pozadie.js';
import { postav } from './zones.js';
import { Brany } from './brany.js';
import { SVET, chodnikLM, chodnikSveta, doSveta, druhy, jeZatvoreny, nastavBrany, pootoc, prevod, rotKraja, spojeKraja, vSvete, vyskaKde, zaHranicou, zoSveta } from './svet.js';

const UP = new THREE.Vector3(0, 1, 0), Q = { x: 0, z: 0 }, W = { x: 0, z: 0 }, M = new THREE.Matrix4(), N = new THREE.Matrix4(), SKRYTE = 5, HOTOVE = new Set();
/** Koľko metrov za čiarou sa kraje naozaj vymenia, aby pri státí na hranici nepreskakovali. */
const ZA = 2;
/** Koľko MB smú zaberať tvary postáv: telefón a nízka kvalita, ostatní. */
const MODELY = [80, 150];

/**
 * Otvorený svet. Hrdina je vždy v súradniciach kraja, v ktorom práve stojí, a susedný kraj stojí vedľa neho ako skupina s posunom a otočením.
 * Sused sa stavia po častiach medzi snímkami; na hranici sa oba vymenia a posunie sa všetko, čo ide s hrdinom. Kde na to zariadenie nemá, prebehne krátky prechod v hmle.
 */
export class Otvoreny {
  constructor(game) { this.g = game; this.sused = null; this.praca = null; this.vnutro = null; this.tu = false; this.pesi = false; this.podiel = 0; this.opar = 0; this.zmena = true; this.kam = null; this.d = -1e9; this.rad = []; this.brany = new Brany(game, this); this.otvorena = (s) => (!s.after || data.reached(game.quests.step, s.after)) && (!s.flag || !!game.flags[s.flag]) && !game.thief.night; this.trvanie = { stavba: 0, vymena: 0, najviac: 0 }; }
  /** Druhý celý kraj drží iba počítač od strednej kvality vyššie. Telefónu a nízkej kvalite ostáva krátky prechod v hmle. */
  get plny() { const g = this.g; return this.tu && g.gfx.detail > 0 && !g.input.touch && !g.bench; }
  get pracuje() { return !!this.vnutro; }

  // ---- vstup cez oponu --------------------------------------------------------
  /** Kam sa má kraj postaviť. Kraje otvoreného sveta majú vlastnú skupinu, ostatné stoja priamo v scéne. */
  koren(id) {
    const g = this.g; this.tu = !!vSvete(id); this.zmena = true; g.env.svet = this.tu; g.env.natoc(this.tu ? rotKraja(id) : 0); this.natoc(id); if (!this.tu) { this.zrusPozadie(); g.meshes.korene = []; return g.scene; }
    const K = new THREE.Group(); K.userData.id = id; g.scene.add(K); g.meshes.korene = [K]; this.hlavny = K; return K;
  }
  natoc(id) { if (!vSvete(id)) { VO_SVETE.value.identity(); return; } const t = vSvete(id); VO_SVETE.value.makeRotationY(t.rot).setPosition(t.x, t.y, t.z); }
  enter(id) {
    if (this.pesi) return; const g = this.g; g.combat.navrat = this.tu ? SVET.navrat : 0; if (!this.tu) return; nastavBrany(this.otvorena); g.zone.koren = this.hlavny; oznac(this.hlavny); if (!this.hory) { this.hory = pozadie(); g.scene.add(this.hory.group); this.brany.postav(this.hory.group); } this.osad(id); this.okraj(); this.brany.enter();
    this.predstavVsetkych(true);
  }
  /** Modely z dávno opustených krajov už pamäť nezaberajú; keď sa hrdina vráti, vyrobia sa znova. */
  uprac() { const g = this.g; for (const m of upracModely(MODELY[g.input.touch || g.gfx.detail < 1 ? 0 : 1])) HOTOVE.delete(m); }
  get spoje() { return SVET.spoje; }
  doKraja(id, X, Z) { return zoSveta(id, X, Z, {}); }
  predstavVsetkych(pod) { if (this.plny) { const id = this.g.zone.id, krok = this.g.quests.step + 2; this.predstav(id, pod); for (const s of spojeKraja(id)) if (!jeZatvoreny(s) || (s.after && data.reached(krok, s.after))) this.predstav(druhy(s, id), pod); } }
  /** Modely obyvateľov suseda sa pripravia ešte pod oponou, za chôdze by hru zdržali. */
  predstav(id, pod = false) { const d = data.zones[id], L = new Set([...d.npcs.filter((n) => !n.thing).map((n) => n.model), ...d.ambient.map(([t]) => data.enemies[t].model ?? t)]); if (id === data.life.yeti.zone) L.add(data.allies.yetoslav.model); const J = data.life, Q = this.g.quests, skupiny = (o) => { for (const k of o?.groups ?? []) for (const [t] of d.groups?.[k] ?? []) L.add(data.enemies[t].model ?? t); }; L.add('jednorozec'); if (id === 'pust') for (const m of ['tava', 'halva', 'kolos']) L.add(m); for (const q of [...data.quests.main.slice(Q.step, Q.step + 2), ...data.quests.side]) if (q.zone === id) { skupiny(q.objective); skupiny({ groups: (q.onStart ?? []).filter((a) => a.do === 'spawn').map((a) => a.group) }); } if (J.polovnik[id]) L.add(J.polovnik.npc.model); if (id === 'mesto') for (const m of ['krava', 'prasa', 'dunco']) L.add(m); if (d.taj?.some((t) => t.kind === 'socha')) for (const m of Object.values(data.tajomstva.kaplnka.modely)) L.add(m); if (id === 'les') { L.add('mustang'); L.add('obor'); for (const s of J.zver.stada) L.add(s.model); } for (const x of d.props) if (x.who) L.add(x.who); else if (x.kind === 'cage') L.add(x.pos[1] > 4 ? 'mestanka' : 'mestan'); if (this.g.band.miesto === id) for (const m of Object.values(this.g.band.cfg.clenovia)) L.add(m.model); for (const w of ['xavier', 'dzafar']) if (J.traders[w].spots[this.g.traders.s(w).i][0] === id) { L.add(J.traders[w].model); for (const [m] of J.traders[w].animals) L.add(m); } for (const m of L) { zidesa(m); if (pod) { const i = this.rad.findIndex((r) => r.m === m); if (i >= 0) this.rad.splice(i, 1); else if (HOTOVE.has(m)) continue; makeRig(m).dispose(); } else if (!HOTOVE.has(m)) this.rad.push({ m, id }); HOTOVE.add(m); } }
  /** Vyrába modely z radu po kúskoch. `iba` je kraj, na ktorého obyvateľov sa práve čaká; vráti true, kým nie sú hotoví. */
  vyrabaj(koniec, iba) {
    for (;;) {
      if (!this.vyroba) { let i = 0; for (; i < this.rad.length && this.rad[i].id !== (iba ?? this.kam); i++); if (i === this.rad.length) { if (iba || !i) return false; i = 0; } const [r] = this.rad.splice(i, 1); this.vyroba = priprav(r.m); }
      if (this.vyroba.next().done) this.vyroba = null; if (performance.now() > koniec) return true;
    }
  }
  /** Pozadie a kraje na svoje miesto podľa toho, ktorý je práve hlavný. */
  osad(id) {
    const H = this.hory.group, S = this.sused; zoSveta(id, 0, 0, Q); H.position.set(Q.x, -vyskaKde(id), Q.z); H.rotation.y = -rotKraja(id); H.updateMatrixWorld(true); this.hlavny.position.set(0, 0, 0); this.hlavny.rotation.y = 0; this.hlavny.updateMatrixWorld(true);
    if (S) { prevod(S.id, id, 0, 0, Q); S.koren.position.set(Q.x, vyskaKde(S.id) - vyskaKde(id), Q.z); S.koren.rotation.y = rotKraja(S.id) - rotKraja(id); S.koren.updateMatrixWorld(true); } for (const [k, o] of Object.entries(this.hory.obrysy)) o.visible = k !== id && !(S?.cely && S.id === k);
  }
  clear() { if (this.pesi) return; this.vnutro = null; this.praca = null; this.zrusSuseda(); if (this.hlavny) { this.g.scene.remove(this.hlavny); this.hlavny = null; } }
  zrusPozadie() { if (!this.hory) return; this.brany.zrus(); this.g.scene.remove(this.hory.group); this.hory.dispose(); this.hory = null; }
  zrusSuseda() { const S = this.sused, g = this.g; if (!S) return; this.sused = null; S.zrusene = true; g.meshes.odober(S.koren); g.meshes.korene = g.meshes.korene.filter((k) => k !== S.koren); S.zone?.dispose(); g.scene.remove(S.koren); }

  // ---- každá snímka -----------------------------------------------------------
  tick(dt) {
    const g = this.g; if (!this.tu || !g.hero || g.state !== 'play' || g.dialogue.active || g.moving) return; const id = g.zone.id, h = g.hero.pos; doSveta(id, h.x, h.z, W);
    if (nastavBrany(this.otvorena)) this.okraj();
    for (const s of spojeKraja(id)) if (!jeZatvoreny(s) && zaHranicou(s, id, W.x, W.z) > ZA) { const kam = druhy(s, id); if (this.vnutro) while (this.vnutro) this.krokVnutra(); if (this.sused?.id === kam && this.sused.cely) this.vymen(kam); else this.skok(kam); return; }
    this.brany.tick(dt, W);
  }
  view(dt) {
    if (!this.tu || !this.g.hero) return; const g = this.g; this.okraj(); this.brany.view(dt); this.hory.veniec.blizko(this.X, this.Z, g.gfx.detail > 0); const t0 = performance.now(), d = this.d; if (g.gfx !== this.gfx || g.quests.step !== this.krokPribehu) { const pod = g.gfx !== this.gfx; this.gfx = g.gfx; this.krokPribehu = g.quests.step; this.predstavVsetkych(pod); } // po zmene kvality sa hra aj tak na chvíľu zastaví, pri novej úlohe sa modely vyrobia po kúskoch
    if ((this.rad.length || this.vyroba) && this.vyrabaj(t0 + SVET.rozpocet.pokoj, this.vnutro ? g.zone.id : undefined) && this.vnutro) return this.zmeraj(t0);
    if (this.vnutro) { do this.krokVnutra(); while (this.vnutro && performance.now() - t0 < SVET.rozpocet.pokoj); return this.zmeraj(t0); }
    if (this.praca) { const max = d > -28 ? SVET.rozpocet.chvat : SVET.rozpocet.pokoj; let k; do k = this.praca.next(); while (!k.done && k.value !== 'cakaj' && performance.now() - t0 < max); if (k.done) this.praca = null; return this.zmeraj(t0); }
    if (this.sused) { if (this.dS < -SVET.uvolni || !this.plny || (this.kam !== this.sused.id && d > -SVET.nacitaj && d > this.dS + 15)) { this.zrusSuseda(); this.osad(g.zone.id); } } else if (this.plny && d > -SVET.nacitaj) this.praca = this.stavaj(this.kam);
    if ((this.hostT = (this.hostT ?? 0) - dt) <= 0) { this.hostT = 1; this.hostia(); }
  }
  zmeraj(t0) { const t = performance.now() - t0; if (t > this.trvanie.najviac) this.trvanie.najviac = t; }
  /** Ako ďaleko je najbližší otvorený sused (`kam`), aký podiel má na svetle a oblohe a či treba pri prechode bez neho zahustiť hmlu. */
  okraj() {
    const g = this.g, id = g.zone.id, h = g.hero.pos, p = SVET.prelinanie / 2, L = spojeKraja(id); doSveta(id, h.x, h.z, W); this.X = W.x; this.Z = W.z; let d = -1e9; this.dS = -1e9;
    for (let i = 0; i < L.length; i++) { const s = L[i]; if (jeZatvoreny(s)) continue; const q = zaHranicou(s, id, W.x, W.z), k = druhy(s, id); if (q > d) { d = q; this.kam = k; } if (this.sused?.id === k) this.dS = q; }
    this.d = d; this.podiel = smooth(-p, p, d); this.opar = this.plny && (this.sused?.cely || d < -12) ? 0 : smooth(-24, -3, d) * smooth(26, 12, Math.min(chodnikLM(W.x, W.z), chodnikSveta(W.x, W.z)));
  }

  // ---- stavba suseda ----------------------------------------------------------
  *stavaj(id) {
    const g = this.g, t0 = performance.now(), K = new THREE.Group(), S = (this.sused = { id, koren: K, cely: false }); K.userData.id = id; const z = (S.zone = yield* postav(id, data.zones[id], K)); z.id = id; z.def = data.zones[id]; z.koren = K; yield;
    const L = [], mats = new Set(), modely = []; K.traverse((o) => { if (o.userData.model) modely.push(o); if (o.isMesh) { L.push(o); o.layers.set(SKRYTE); if (o.material.userData?.skin?.put) mats.add(o.material); } if (o.userData.grass) { o.userData.all ??= o.count; o.count = Math.floor(o.userData.all * g.gfx.grass); } }); oznac(K); this.osad(g.zone.id); yield;
    const M2 = g.meshes.sused(K); for (const m of M2.mats) mats.add(m); let hotovo = false; Promise.all([M2.ready, g.skins.pridaj([...mats])]).then(() => { hotovo = true; }, () => { hotovo = true; }); while (!hotovo) yield 'cakaj'; yield;
    for (const h of modely) h.traverse((o) => { if (o.isMesh && !L.includes(o)) { L.push(o); o.layers.set(SKRYTE); } });
    // preloženie shaderov si karta spraví bokom, hra zatiaľ ide ďalej
    g.scene.add(K); g.meshes.korene = [this.hlavny, K]; g.meshes.eye.set(1e9, 0, 0); let shad = false; g.renderer.compileAsync(K, g.camera, g.scene).then(() => { shad = true; }, () => { shad = true; }); const t1 = performance.now(); while (!shad && performance.now() - t1 < 6000) yield 'cakaj';
    const po = Math.ceil(L.length / 110); for (let i = 0; i < L.length; i++) { L[i].layers.set(0); if (i % (this.d > -25 ? po * 3 : po) === 0) yield 'cakaj'; } S.cely = true; this.osad(g.zone.id); this.trvanie.stavba = performance.now() - t0;
  }

  // ---- hranica ------------------------------------------------------------------
  /** Vymení hlavný kraj a suseda v jednej snímke. Obyvatelia nového kraja pribudnú v ďalších snímkach. */
  vymen(kam) {
    const g = this.g, t0 = performance.now(), odkial = g.zone.id, stary = g.zone, S = this.sused, H = g.horse, Y = g.yeti, h = g.hero, hosti = g.combat.chars.filter((c) => c.team === 'enemy' && c.active && c.ai.awake && !c.def.boss && !c.master && dist2(c.pos, h.pos) < 40), kon = { on: H.on, mounts: H.mounts, free: H.free }, let_ = [h.air, h.fly, h.vup], obor = Y.on && Y.angry ? { rig: Y.rig, late: 0 } : null, stopy = g.ext.stopy, cas = stopy.cas.array.slice(), rampa = stary.dispose;
    // čo ide s hrdinom, to upratovanie kraja nesmie vidieť
    this.pesi = true; g.combat.chars = g.combat.chars.filter((c) => !hosti.includes(c)); H.on = false; H.mounts = new Map(); H.free = null; if (obor) { Y.rig = null; Y.on = false; } stary.dispose = () => {}; g.clearZone(); stary.dispose = rampa; stary.map.vrat(); stary.lights.length = 0; stary.lights.push(...stary.svetla);
    H.on = kon.on; H.mounts = kon.mounts; H.free = kon.free; if (obor) { Y.rig = obor.rig; Y.on = true; } for (const c of hosti) g.combat.chars.push(c);
    const z = (g.zone = S.zone); g.zoneMap = g.combat.map = z.map; g.fx.heightAt = z.map.heightAt; const Kst = this.hlavny; this.hlavny = S.koren; this.sused = { id: odkial, koren: Kst, zone: stary, cely: true };
    this.prenes(odkial, kam, hosti, stopy, cas); g.env.natoc(rotKraja(kam), true); this.natoc(kam); this.zmena = true; g.env.mood = MOODS[z.def.environment]; g.meshes.korene = [this.hlavny, Kst]; g.meshes.eye.set(1e9, 0, 0); this.osad(kam); this.okraj(); g.audio.setZone(kam); g.ext.pocasie.prejdi(kam); g.checkpoint = h.pos.clone(); g.renderer.shadowMap.needsUpdate = true; g.areaNow = new Set();
    this.vnutro = obsah(g, kam); this.predstav(kam); this.po = { odkial, kam, hosti, let_ }; this.trvanie.vymena = performance.now() - t0; this.pesi = false; g.combat.navrat = SVET.navrat;
  }
  /** Prepočíta polohu všetkého, čo prechádza s hrdinom. Vo svete sa nič nepohne, zmenia sa iba súradnice. */
  prenes(a, b, hosti, stopy, cas) {
    const g = this.g, r = pootoc(a, b), dy = vyskaKde(a) - vyskaKde(b), bod = (p) => { if (!p) return; prevod(a, b, p.x, p.z, Q); p.x = Q.x; p.z = Q.z; if (p.y !== undefined) p.y += dy; }, smer = (v) => v?.applyAxisAngle(UP, r), Y = g.yeti, F = g.fx;
    for (const c of [...g.party, ...hosti]) { bod(c.pos); c.yaw = angDiff(0, c.yaw + r); if (c.vy !== undefined) c.vy = angDiff(0, c.vy + r); smer(c.knock); smer(c.move); if (c.dash) smer(c.dash.dir); if (c.goal?.x !== undefined) c.goal = null; if (c.ai?.home) bod(c.ai.home); } if (g.horse.on) g.horse.heading += r; if (g.horse.free) { bod(g.horse.free.pos); g.horse.free.yaw += r; }
    if (Y.on) { bod(Y.pos); Y.yaw += r; Y.body.yaw = Y.yaw; if (Y.leap) { bod(Y.leap.a); bod(Y.leap.b); } }
    g.camYaw += r; for (const p of [g.camPos, g.camLook, g.toPos, g.toLook, g.camera.position]) bod(p); g.camera.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(UP, r)); g.camera.updateMatrixWorld(true);
    const c = Math.cos(r), s = Math.sin(r); for (let i = 0; i < F.life.length; i++) { if (!(F.life[i] > 0)) continue; const k = i * 3; prevod(a, b, F.pos[k], F.pos[k + 2], Q); F.pos[k] = Q.x; F.pos[k + 1] += dy; F.pos[k + 2] = Q.z; const x = F.vel[k], z = F.vel[k + 2]; F.vel[k] = x * c + z * s; F.vel[k + 2] = z * c - x * s; } for (const l of F.live) { bod(l.obj.position); l.obj.rotation.y += r; } if (F.wave) bod(F.wave.p); for (const t of F.trails.values()) t.pts.length = 0; bod(F.flashL.position); bod(F.boltL.position); for (const f of g.hud.floats) bod(f.p);
    // stopy v snehu ostanú ležať tam, kde ich družina nechala
    prevod(a, b, 0, 0, Q); N.makeRotationY(r).setPosition(Q.x, dy, Q.z); for (let i = 0; i < stopy.mesh.count; i++) { stopy.mesh.getMatrixAt(i, M); stopy.mesh.setMatrixAt(i, M.premultiply(N)); } stopy.mesh.instanceMatrix.needsUpdate = true; stopy.cas.array.set(cas); stopy.cas.needsUpdate = true;
  }
  krokVnutra() {
    const g = this.g, P = this.po; this.pesi = true; const k = this.vnutro.next(); this.pesi = false; if (P.let_) { const h = g.hero; if (g.zoneMap.strop) { [h.air, h.fly, h.vup] = P.let_; P.let_ = null; } } if (!k.done) return; this.vnutro = null; this.navratili(P); this.predstavVsetkych(false); this.oblec(); this.uprac(); g.quests.zone !== P.kam && g.bus.emit('zone:enter', { zone: P.kam }); g.hud.toast(g.zone.def.name === undefined ? '' : 'Prechádzaš do kraja', g.zone.def.name); g.quests.enterZone(P.kam); g.save();
  }
  /** Povrchy predmetov a domov, ktoré pribudli po výmene. */
  oblec() { const g = this.g, L = []; for (const o of g.scene.children) if (o !== this.hlavny && o !== this.sused?.koren && o !== this.hory?.group) o.traverse((x) => { if (x.material?.userData?.skin?.put) L.push(x.material); if (x.userData.lod && !g.meshes.woods.includes(x)) g.meshes.woods.push(x); }); const M2 = g.meshes.sused(new THREE.Group(), g.scene.children.filter((o) => o !== this.hlavny && o !== this.sused?.koren && o !== this.hory?.group).flatMap((o) => { const q = []; o.traverse((x) => { if (x.userData.model && !g.meshes.list.includes(x)) q.push(x); }); return q; })); g.skins.pridaj([...L, ...M2.mats]); }
  /** Kto naháňal hrdinu tam aj späť, je zasa vo svojom kraji. Jeho čerstvý dvojník doma preto odíde. */
  navratili(P) { const g = this.g, L = g.combat.chars; for (const c of P.hosti) { c.ai.kraj ??= P.odkial; if (c.ai.kraj !== P.kam) continue; let n = null, bd = 6; for (const x of L) if (x !== c && x.id === c.id && x.team === 'enemy' && !P.hosti.includes(x)) { const d = dist2(x.pos, c.ai.home); if (d < bd) { bd = d; n = x; } } if (n) { g.dropView(n); L.splice(L.indexOf(n), 1); } } P.hosti = P.hosti.filter((c) => c.ai.kraj !== P.kam); }
  /** Kto hrdinu prenasledoval cez hranicu a vzdal to, zmizne, keď je z dohľadu; doma ho hrdina nájde znova. */
  hostia() { const g = this.g, P = this.po; if (!P?.hosti?.length || this.vnutro) return; P.hosti = P.hosti.filter((c) => { if (!c.active) return false; if (c.ai.awake || dist2(c.pos, g.hero.pos) < 38) return true; g.dropView(c); const i = g.combat.chars.indexOf(c); if (i >= 0) g.combat.chars.splice(i, 1); return false; }); }

  /** Prechod v hmle: krátke stmavnutie na tom istom mieste sveta. Kôň aj pohľad ostanú. */
  skok(kam) {
    const g = this.g, id = g.zone.id, h = g.hero; if (g.moving) return; g.moving = true; g.input.setEnabled(false); g.horse.keep = g.horse.on; const p = prevod(id, kam, h.pos.x, h.pos.z), yaw = (h.yaw + pootoc(id, kam)) * 180 / Math.PI, cam = g.camYaw + pootoc(id, kam), pitch = g.camPitch;
    this.skoky = (this.skoky ?? 0) + 1; return g.fade(() => { g.setZone(kam, [p.x, p.z, yaw]); g.camYaw = cam; g.camPitch = pitch; g.moving = false; g.input.setEnabled(true); g.bus.emit('zone:enter', { zone: kam }); g.hud.toast('Prechádzaš do kraja', data.zones[kam].name); g.quests.enterZone(kam); g.save(); }, '');
  }

  // ---- ukazovateľ -----------------------------------------------------------------
  /** Do susedného kraja vedie ukazovateľ po ceste cez hranicu, inam k žiariacej bráne. */
  cez(p) {
    const g = this.g, id = g.zone.id, s = spojeKraja(id).find((x) => druhy(x, id) === p.to), o = { x: p.pos[0], z: p.pos[1], h: 4.5, beam: 1 }; if (!s) return o; const L = s.a === id ? s.chodniky[0] : [...s.chodniky[0]].reverse(), h = g.hero.pos; doSveta(id, h.x, h.z, W);
    // najbližší bod cesty, ktorý je ešte pred hrdinom
    let i = 0, bd = 1e9; for (let k = 0; k < L.length; k++) { const d = Math.hypot(L[k][0] - W.x, L[k][1] - W.z); if (d < bd) { bd = d; i = k; } } if (bd < 9) i = Math.min(L.length - 1, i + 1); zoSveta(id, L[i][0], L[i][1], Q); o.x = Q.x; o.z = Q.z; o.h = 2.5; return o;
  }
}
/** Stromy a terén si pamätajú svoj kraj, aby sa vzdialenosť od kamery rátala v jeho súradniciach. */
function oznac(K) { K.traverse((o) => { if (o.userData.lod || o.userData.tile) o.userData.koren = K; }); }
