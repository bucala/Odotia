import * as THREE from 'three';
import { dist2, yawTo } from '../core/math.js';
import B from '../data/bezmena.json' with { type: 'json' };
import { basen, lotos, miska, raketa, vol } from '../world/cinske.js';
import { PALAC } from '../world/paths.js';

const U = 'c_tong', BOSS = 'celong', TRON = { x: 0, z: -57 }, OHNE = 'c_ohnostroj', VOL = 'c_vol', R = B.rakety, V = B.vol, O = B.obdobia, P = new THREE.Vector3(), Q = new THREE.Vector3(), [DX, DZ] = PALAC.dvor;
/** Náhodná pieseň: žiadna raketa nejde dvakrát hneď po sebe. */
export const piesen = (n, r = Math.random) => { const L = []; while (L.length < n) { const x = Math.floor(r() * 5) % 5; if (x !== L.at(-1)) L.push(x); } return L; };

/** Mesto za púšťou: cisár Tong, drak Čelong, ohňostroj, železný vôl a záhrada štyroch období. */
export class Bezmena {
  /** `drak` vyrobí hlavu s telom, aby sa pravidlá dali skúšať aj bez grafiky. */
  constructor(game, drak) { this.g = game; this.vyrob = drak; this.rakety = []; this.misky = []; this.strely = []; this.nuluj(); }
  nuluj() { this.pis = null; this.kolo = 0; this.krok = 0; this.ukaz = -1; this.t = 0; this.tlak = 20; this.pridaj = 0; this.drzal = 0; this.nalate = []; this.chod = 0; }
  hotova(id) { const q = this.g.quests; return q.step > q.data.main.findIndex((m) => m.id === id); }
  stav(id) { return this.g.quests.side[id]?.state; }
  get ide() { const q = this.g.quests; return this.tu && q.started && q.here?.id === U; }

  *po(id) {
    this.tu = id === 'bezmena'; if (!this.tu) return; const g = this.g, s = g.scene, map = g.zoneMap, F = g.flags; this.boj = null; this.nuluj(); if (F.celong_boj) delete F.celong_boj;
    for (const [i, [x, z]] of R.miesta.entries()) { const o = raketa(s, R.farby[i], i); o.position.set(x, 0.6, z); map.add({ x, z, r: 0.4, h: 1.8 }); this.rakety.push({ x, z, g: o, i }); } yield;
    this.vol = vol(s); const [sx, sz] = PALAC.stroj; this.vol.g.position.set(sx, 0, sz + 0.4); this.vol.g.rotation.y = 0.9; this.vol.tlak.position.set(sx - 0.2, 0, sz + 4); map.add({ x: sx, z: sz + 0.4, r: 1.35, h: 3 }); map.add({ x: sx - 0.2, z: sz + 4, r: 0.3, h: 2 }); yield;
    for (const [i, [x, z]] of O.misky.entries()) { const o = miska(s, i); o.g.position.set(x, map.heightAt(x, z), z); map.add({ x, z, r: 0.5, h: 1.1 }); if (F.obdobia_hotovo) o.caj.visible = true; this.misky.push({ x, z, ...o }); } yield;
    this.kamen = basen(s); this.kamen.position.set(O.basen[0], map.heightAt(...O.basen), O.basen[1]); this.kamen.rotation.y = 1.9; map.add({ x: O.basen[0], z: O.basen[1], r: 0.6, h: 2 }); this.kvet = lotos(s); this.kvet.position.set(PALAC.rybnik[0], 1.12, PALAC.rybnik[1]); this.kvet.visible = !!F.obdobia_hotovo && !F.obdobia_dar; yield;
    this.drak = this.vyrob(s); yield;
  }
  clear() { const s = this.g.scene; for (const o of [this.vol?.g, this.vol?.tlak, this.kamen, this.kvet, ...this.rakety.map((f) => f.g), ...this.misky.map((f) => f.g)]) if (o) { s.remove(o); o.traverse((m) => m.geometry?.dispose()); } this.drak?.dispose(); this.drak = this.vol = this.kamen = this.kvet = null; this.rakety = []; this.misky = []; this.strely = []; this.tu = false; }
  bind(b) { b.on('quest:complete', ({ quest }) => { if (quest.zone !== 'bezmena') return; if (quest.id === U) this.poBoji(); this.g.addNpcs(); }); }

  // ---- cisár a drak -----------------------------------------------------------
  popis(id) {
    if (id === U && this.ide && !this.g.flags.tong_audiencia) return 'Choď za cisárom Tongom do Dračej siene';
    if (id === VOL && this.tu && this.pec && !this.g.flags.vol_hotovy) return `Tlak ${Math.round(this.tlak)}: drž ho medzi ${V.pole[0]} a ${V.pole[1]}, ešte ${Math.ceil(V.drzat - this.drzal)} s`;
    return id === OHNE && this.pis && !this.g.flags.ohnostroj_hotovy ? `Zopakuj pieseň ${this.kolo + 1} z ${R.kola.length}: ${this.krok} z ${this.pis.length} rakiet` : null;
  }
  kamUlohy(q) {
    if (!this.tu) return null; if (q.id === U && this.ide && !this.g.flags.tong_audiencia) return [[TRON.x, TRON.z + 4]]; if (this.stav(q.id) !== 'active') return null;
    return q.id === VOL && !this.g.flags.vol_hotovy ? [V.kotol] : q.id === OHNE && !this.g.flags.ohnostroj_hotovy ? [PALAC.ohnostroj] : null;
  }
  audiencia() { const g = this.g; g.flags.tong_audiencia = true; g.horse.off(); g.dialogue.play('c_tong', () => { g.audio.play('roar'); g.hud.toast('Drak zostupuje na nádvorie', 'Čelong'); this.postav(); g.hud.quest(); g.save(); }); }
  postav() { const g = this.g; if (g.combat.chars.some((c) => c.id === BOSS && c.active)) return; g.raise('celong_boj'); g.spawnGroup(BOSS); this.boj = g.combat.chars.find((c) => c.id === BOSS && c.active); g.fx.ring(P.set(DX, PALAC.y + 0.1, DZ).clone(), PALAC.dvor[2], '#50f0c0', 1.4); }
  poBoji() { const g = this.g, c = this.boj; delete g.flags.celong_boj; if (c) { if (this.tu) { g.audio.play('roar', c.pos, 0.7); g.fx.burst(c.pos.clone().setY(c.pos.y + 2), '#50f0c0', 50, { up: 5 }); this.drak?.zober(c); } g.combat.chars = g.combat.chars.filter((x) => x !== c); g.dropView(c); } this.boj = null; }

  // ---- pieseň z ohňa -----------------------------------------------------------
  zacni() { this.kolo = 0; this.nova(); }
  nova() { const g = this.g; this.pis = piesen(R.kola[this.kolo]); this.krok = 0; this.ukaz = 0; this.t = 1.1; g.hud.toast(R.pozor[1], R.pozor[0]); g.hud.quest(); }
  vystrel(i, cas = 0.62) { const g = this.g, f = this.rakety[i], farba = R.farby[i]; g.audio.play('zap', f, 0.7, 0, R.tony[i]); this.strely.push({ x: f?.x ?? 0, z: f?.z ?? 0, y: 2, t: 0, cas, farba, i }); g.fx.dust(P.set(f?.x ?? 0, 0.8, f?.z ?? 0).clone(), 0.4, 7, '#cfc8c0'); }
  zvol(i) {
    const g = this.g; if (this.ukaz >= 0 || !this.pis) return; this.vystrel(i); if (this.pis[this.krok] !== i) { this.pis = null; g.audio.play('low', null, 0.8); g.hud.toast(R.zle[1], R.zle[0]); this.caka = 1.6; g.hud.quest(); return; }
    this.krok++; g.hud.quest(); if (this.krok < this.pis.length) return; this.kolo++; if (this.kolo < R.kola.length) { this.pis = null; g.hud.toast(R.dobre[1], R.dobre[0]); this.caka = 1.7; return; }
    this.pis = null; this.oslava = 5; g.hud.toast(R.hotovo[1], R.hotovo[0]); g.audio.play('quest'); g.raise('ohnostroj_hotovy'); g.hud.quest(); g.save();
  }
  ohne(dt) {
    const g = this.g; if (this.caka > 0 && (this.caka -= dt) <= 0) this.nova();
    if (this.ukaz >= 0 && this.pis && (this.t -= dt) <= 0) { if (this.ukaz < this.pis.length) { this.vystrel(this.pis[this.ukaz++]); this.t = R.krok; } else { this.ukaz = -1; g.hud.toast(R.teraz[1], R.teraz[0]); } }
    if (this.oslava > 0) { const p = this.oslava; this.oslava -= dt; if (Math.floor(p * 4) !== Math.floor(this.oslava * 4)) this.vystrel(Math.floor(p * 4) % 5, 0.8 + (p % 1) * 0.5); }
    if (this.pis && dist2(g.hero.pos, { x: PALAC.ohnostroj[0], z: PALAC.ohnostroj[1] }) > 24) { this.pis = null; this.ukaz = -1; g.hud.quest(); }
  }
  leta(dt) { const g = this.g, L = this.strely; for (let n = L.length - 1; n >= 0; n--) { const s = L[n]; s.t += dt; s.y += dt * 17; g.fx.particle(s.x, s.y, s.z, 0, -2, 0, s.farba, 0.5, 0.4, 0); if (s.t < s.cas) continue; L.splice(n, 1); P.set(s.x, s.y, s.z); g.fx.burst(P.clone(), s.farba, 46, { up: 2, speed: 8, size: 1.5, life: 1.1 }); g.fx.burst(P.clone(), '#fff4d0', 8 + s.i * 4, { up: 1, speed: 4 }); g.audio.play('boom', P, 0.55, 0, R.tony[s.i]); } }

  // ---- železný vôl --------------------------------------------------------------
  uhlie() { const g = this.g; if (!this.pec) { this.pec = true; g.hud.toast(V.prvy[1], V.prvy[0]); } this.pridaj += V.hore; g.audio.play('fire', { x: V.kotol[0], z: V.kotol[1] }, 0.6); g.fx.dust(P.set(V.kotol[0], 1.4, V.kotol[1]).clone(), 0.4, 7, '#4a4440'); }
  para() { const g = this.g; this.tlak = Math.max(0, this.tlak - V.dole); this.pridaj *= 0.4; g.audio.play('wind', { x: V.ventil[0], z: V.ventil[1] }, 0.6); g.fx.dust(P.set(V.ventil[0], 2.2, V.ventil[1]).clone(), 0.5, 14, '#f4f4f4', { up: 3, size: 1.1 }); }
  kotol(dt) {
    const g = this.g; if (!this.pec || g.flags.vol_hotovy) return; const p = Math.min(this.pridaj, dt * 17); this.pridaj -= p; this.tlak = Math.max(0, this.tlak + p - V.vychladne * dt * (this.pridaj > 0 ? 0.3 : 1)); if (this.tlak > 100) { this.tlak = 25; this.pridaj = 0; this.drzal = 0; g.audio.play('boom', { x: V.kotol[0], z: V.kotol[1] }); g.fx.dust(P.set(PALAC.stroj[0], 2.4, PALAC.stroj[1]).clone(), 1.6, 40, '#e8e8e8', { up: 4, size: 1.6 }); g.fx.shake(0.3); g.hud.toast(V.vybuch[1], V.vybuch[0]); }
    const s = Math.ceil(this.drzal); if (this.tlak >= V.pole[0] && this.tlak <= V.pole[1]) this.drzal += dt; else this.drzal = Math.max(0, this.drzal - dt * 0.5); const n = Math.round(this.tlak / 2); if (n !== this.zn || Math.ceil(this.drzal) !== s) { this.zn = n; g.hud.quest(); }
    if (this.drzal < V.drzat) return; g.hud.toast(V.hotovo[1], V.hotovo[0]); g.audio.play('horn'); g.raise('vol_hotovy'); g.hud.quest(); g.save();
  }

  // ---- záhrada štyroch období ------------------------------------------------------
  nalej(i) {
    const g = this.g, L = this.nalate; if (L.includes(i)) return; L.push(i); this.misky[i].caj.visible = true; g.audio.play('crystal', this.misky[i], 0.6, 0, 0.8 + L.length * 0.12); g.fx.dust(P.set(this.misky[i].x, this.misky[i].g.position.y + 1.1, this.misky[i].z).clone(), 0.15, 6, '#fff8f0', { up: 1.6 }); if (L.length < 4) return;
    if (O.riesenie.every((m, k) => L[k] === m)) { g.raise('obdobia_hotovo'); this.kvet.visible = true; Q.copy(this.kvet.position); g.audio.play('crown', Q); g.fx.pillar(Q.clone(), 1.6, '#ffe08a', 2.4, 14); g.hud.toast(O.hotovo[1], O.hotovo[0]); g.tell('bark', O.slova); g.save(); return; } this.nalate = []; for (const m of this.misky) m.caj.visible = false; g.audio.play('low', null, 0.7); g.hud.toast(O.zle[1], O.zle[0]);
  }
  vezmi() { const g = this.g, item = O.dar[g.hero.id], p = this.kvet.position.clone().setY(this.kvet.position.y + 1.2); g.raise('obdobia_dar'); this.kvet.visible = false; if (!g.bag.items.includes(item)) g.bag.add(item); g.bag.coins += 40; g.fx.supernova(p, 4, '#ffe08a', 'light'); g.audio.play('levelup'); g.save(); g.foundLoot({ item, coins: 40, picks: 0 }, O.hotovo[0]); }

  near(t) {
    if (!this.tu || !this.drak || this.g.fighting) return; const g = this.g, h = g.hero.pos, F = g.flags, D = (x, z) => Math.hypot(h.x - x, h.z - z);
    if (this.stav(OHNE) === 'active' && !F.ohnostroj_hotovy) { if (this.pis && this.ukaz < 0) { for (const f of this.rakety) { const d = D(f.x, f.z); if (d < 1.5) t(d * 0.5, { label: R.mena[f.i], go: () => this.zvol(f.i) }); } } else if (!this.pis && !(this.caka > 0)) { const d = D(...PALAC.ohnostroj); if (d < 4.2) t(d * 0.3, { label: R.label, go: () => this.zacni() }); } }
    if (this.stav(VOL) === 'active' && !F.vol_hotovy) { const a = D(...V.kotol), b = D(...V.ventil); if (a < 2.4) t(a * 0.5, { label: V.uhlie, go: () => this.uhlie() }); if (this.pec && b < 2.4) t(b * 0.5, { label: V.para, go: () => this.para() }); }
    const c = D(...O.basen); if (c > 22) return; if (F.obdobia_hotovo) { const d = D(this.kvet.position.x, this.kvet.position.z); if (!F.obdobia_dar && d < 2.4) t(d * 0.3, { label: O.vezmi, go: () => this.vezmi() }); return; }
    if (c < 2.4) t(c * 0.5, { label: O.citaj, go: () => { g.audio.play('page', null, 0.6); g.dialogue.play('napis', () => { g.raise('cit_obdobia'); g.save(); }, O.napis); } }); for (const [i, m] of this.misky.entries()) { const d = dist2(h, m); if (d < 2.1 && !this.nalate.includes(i)) t(d * 0.5, { label: O.nalej, go: () => this.nalej(i) }); }
  }
  tick(dt) {
    if (!this.tu || !this.drak) return; const g = this.g, F = g.flags, tong = g.npcs.find((n) => n.id === 'tong'); if (tong) tong.silent = !this.hotova(U);
    if (this.ide && !g.dialogue.active && !g.quests.busy) { if (!F.tong_audiencia) { if (dist2(g.hero.pos, TRON) < 9 && !g.fighting) this.audiencia(); } else if (!this.boj && g.state === 'play') this.postav(); } this.ohne(dt); this.kotol(dt);
  }
  view(dt) {
    if (!this.tu || !this.drak) return; const g = this.g, o = this.vol, ide = !!g.flags.vol_hotovy, T = ide ? 58 : this.tlak; this.leta(dt); o.rucicka.rotation.z = (0.75 - T / 100 * 1.5) * Math.PI + Math.sin(g.time * 19) * 0.015; if (ide || this.pec) { const k = ide ? 1 : T / 100; o.g.position.y = Math.abs(Math.sin(g.time * 7)) * 0.035 * k; o.g.rotation.z = Math.sin(g.time * 7) * 0.012 * k; if ((this.dym = (this.dym ?? 0) - dt) <= 0) { this.dym = 0.34 / (0.3 + k); const y = o.g.rotation.y; g.fx.dust(P.set(o.g.position.x + Math.sin(y) * 0.5, 3.8, o.g.position.z + Math.cos(y) * 0.5), 0.2, 3, '#d8d8d8', { up: 2.2, size: 1.1, life: 1.5 }); } }
    if (this.kvet.visible) this.kvet.rotation.y = g.time * 0.5; this.drak?.view(dt, g, this.boj?.active ? this.boj : null);
  }
}
