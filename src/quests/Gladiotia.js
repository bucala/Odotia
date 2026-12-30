import * as THREE from 'three';
import { damp, dist2, yawTo } from '../core/math.js';
import G from '../data/gladiotia.json' with { type: 'json' };
import { ZBRANI, otvorDvor, socha, stit, vatraOhna } from '../world/gladiotske.js';
import { PEVNOST } from '../world/paths.js';

const U = 'g_kral', BOSS = 'valgard', TRON = { x: 0, z: -58 }, KRUH = { x: PEVNOST.kruh[0], z: PEVNOST.kruh[1] }, KAMZ = 'g_kamziky', OHNE = 'g_ohne', S = G.sochy, V = new THREE.Vector3();
/** Majú všetci štyria králi v rukách to, čo im patrí? */
export const spravne = (ruky) => S.riesenie.every((z, i) => ruky[i] === z);

/** Skalisté mesto Gladiotia: kráľ Valgard a jeho štít, kamzíky, signálne ohne a Dvor štyroch kráľov. */
export class Gladiotia {
  constructor(game, Kamzik) { this.g = game; this.Kamzik = Kamzik; this.stado = []; this.ohne = []; this.sochy = []; }
  hotova(id) { const q = this.g.quests; return q.step > q.data.main.findIndex((m) => m.id === id); }
  stav(id) { return this.g.quests.side[id]?.state; }
  get ide() { const q = this.g.quests; return this.tu && q.started && q.here?.id === U; }
  get doma() { return (this.g.life.kamziky ??= []); }

  *po(id) {
    this.tu = id === 'gladiotia'; if (!this.tu) return; const g = this.g, s = g.scene, map = g.zoneMap, at = (x, z) => map.heightAt(x, z); this.boj = null; this.cas = 0;
    if (g.flags.valgard_boj) { delete g.flags.valgard_boj; g.addNpcs(); }
    this.stit = stit(s, this.hotova(U)); this.stit.position.set(...G.stit.pos); this.stit.position.y += PEVNOST.y; yield;
    for (const [x, z] of G.ohne.miesta) { const o = vatraOhna(s); o.g.position.set(x, at(x, z), z); map.add({ x, z, r: 0.75, h: 2 }); const f = { x, z, ...o, hori: false, svetlo: { pos: new THREE.Vector3(x, at(x, z) + 2.5, z), color: '#ff9a44', power: 2.4, flame: true, big: 2 } }; this.ohne.push(f); if (g.flags.ohne_gladiotie) this.zapal(f, true); } yield;
    this.ruky = g.flags.kralia_hotovo ? [...S.riesenie] : [...(g.life.kralia ?? S.zaciatok)]; for (const [i, [x, z]] of S.miesta.entries()) { const o = socha(s, i); o.g.position.set(x, at(x, z), z); o.g.rotation.y = yawTo({ x, z }, { x: PEVNOST.dvor[0], z: PEVNOST.dvor[1] }); map.add({ x, z, r: 0.95, h: 4 }); this.sochy.push({ x, z, ...o }); yield; } this.ukaz(); this.dvor = otvorDvor(s); this.dvor.position.set(PEVNOST.dvor[0], at(...PEVNOST.dvor), PEVNOST.dvor[1]); this.dvor.visible = !!g.flags.kralia_hotovo && !this.maDar; yield;
    if (this.stav(KAMZ)) yield* this.pusti();
  }
  clear() { const s = this.g.scene; for (const o of [this.stit, this.dvor, ...this.ohne.map((f) => f.g), ...this.sochy.map((f) => f.g)]) if (o) { s.remove(o); o.traverse((m) => m.geometry?.dispose()); } for (const c of this.stado) c.dispose(); this.stado = []; this.ohne = []; this.sochy = []; this.stit = this.dvor = null; this.tu = false; }
  bind(b) {
    const g = this.g;
    b.on('quest:complete', ({ quest }) => { if (quest.zone !== 'gladiotia') return; if (quest.id === U) this.poBoji(); g.addNpcs(); });
    b.on('side:start', ({ quest }) => { if (quest.id === KAMZ && this.tu && !this.stado.length) for (const _ of this.pusti()); });
  }

  // ---- kráľ ------------------------------------------------------------------
  popis(id) { if (id === U && this.ide && !this.g.flags.valgard_audiencia) return 'Choď za kráľom Valgardom do Kamennej siene'; return id === OHNE && this.cas > 0 ? `Zapáľ štyri signálne ohne: ${this.ohne.filter((f) => f.hori).length} zo 4, zostáva ${Math.ceil(this.cas)} s` : null; }
  kamUlohy(q) {
    if (!this.tu) return null; if (q.id === U && this.ide && !this.g.flags.valgard_audiencia) return [[TRON.x, TRON.z + 3]]; if (this.stav(q.id) !== 'active') return null;
    if (q.id === KAMZ) return this.stado.filter((c) => !c.doma).map((c) => [c.pos.x, c.pos.z]); return q.id === OHNE && !this.g.flags.ohne_gladiotie ? this.ohne.filter((f) => !f.hori).map((f) => [f.x, f.z]) : null;
  }
  audiencia() { const g = this.g; g.flags.valgard_audiencia = true; g.horse.off(); g.dialogue.play('g_kral', () => { g.audio.play('horn'); g.hud.toast('Kráľ na teba čaká na nádvorí', 'Kruh cti'); this.postav(); g.hud.quest(); g.save(); }); }
  postav() { const g = this.g; if (g.combat.chars.some((c) => c.id === BOSS && c.active)) return; g.raise('valgard_boj'); g.spawnGroup(BOSS); this.boj = g.combat.chars.find((c) => c.id === BOSS && c.active); this.boj.podoba = 0; g.fx.ring(new THREE.Vector3(KRUH.x, PEVNOST.y + 0.1, KRUH.z), PEVNOST.kruh[2], '#8ab0ff', 1.4); }
  /** V každej tretine súboja si kráľ vezme inú zbraň. */
  zbrane() {
    const c = this.boj, g = this.g; if (!c?.active || !c.view) return; const L = c.def.zbrane, n = Math.min(L.length - 1, c.ai.phase ?? 0); if (n === c.podoba) return; c.podoba = n; const p = c.view.group.position.clone(), y = c.view.group.rotation.y; g.dropView(c); g.view(c, L[n]); c.view.group.position.copy(p); c.view.group.rotation.y = y; g.audio.play('clang', c.pos, 1.2); g.fx.burst(c.pos.clone().setY(c.pos.y + 1.6), '#b8ccff', 30, { up: 4 });
  }
  poBoji() {
    const g = this.g, c = this.boj; delete g.flags.valgard_boj; const p = c?.pos ?? KRUH; if (this.tu) { if (c) { g.combat.chars = g.combat.chars.filter((x) => x !== c); g.dropView(c); } const n = g.zone.def.npcs.find((x) => x.id === BOSS); if (!g.npcs.some((x) => x.id === BOSS)) g.addNpc({ ...n, pos: [p.x, p.z, yawTo(p, g.hero.pos) * 57.3] }, { x: p.x, z: p.z }); } this.boj = null; this.praskni();
  }
  praskni() { const g = this.g; if (!this.stit) return; const [cely, zlomky] = this.stit.children; cely.visible = false; zlomky.visible = true; const p = this.stit.getWorldPosition(V).clone(); g.audio.play('crystal', p, 1.4, 0, 0.5); g.audio.play('vanish', p); g.fx.burst(p, '#a070ff', 60, { up: 3 }); g.fx.shake(0.4); }

  // ---- kamzíky ---------------------------------------------------------------
  *pusti() {
    const g = this.g, K = G.kamziky, M = g.data.quests.side.find((q) => q.id === KAMZ).objective.miesta, vsetci = this.stav(KAMZ) !== 'active'; for (const [i, m] of M.entries()) {
      const doma = vsetci || this.doma.includes(i), c = new this.Kamzik(g, { model: 'kamzik', id: `kamzik_${i}`, at: doma ? [K.kosiar[0] - 1.4 + i * 1.4, K.kosiar[1] + (i % 2) * 1.2] : m, home: doma ? [...K.kosiar, 2.6] : [...m, 4], speed: 0.8, run: K.rychlost, fear: doma ? 0 : K.strach, radius: 0.42, push: 0.45, voice: 'koza', call: ['koza', 25, 70, 0.5], keep: true }); c.i = i; c.doma = doma; this.stado.push(c); yield;
    }
  }
  kamziky(dt) {
    const g = this.g, K = G.kamziky, [x, z] = K.kosiar; for (const c of this.stado) {
      if (!g.dialogue.active) c.tick(dt); if (c.doma) continue; const d = Math.hypot(c.pos.x - x, c.pos.z - z);
      if (d < K.r) { c.doma = true; c.fear = 0; c.flee = 0; c.wait = 1; c.goal = null; c.home = [x, z, 2.6]; if (!this.doma.includes(c.i)) this.doma.push(c.i); g.audio.play('koza', c.pos, 0.9); g.fx.burst(c.pos.clone().setY(c.pos.y + 1), '#ffe6a0', 18, { up: 3 }); g.hud.toast(K.doma, `${this.doma.length} z 3`); const q = g.quests.side[KAMZ]; if (q?.state === 'active') q.n = this.doma.length - 1; g.bus.emit('quest:bring', { tag: 'kamziky' }); g.hud.quest(); g.save(); }
      else { const M = g.data.quests.side.find((q) => q.id === KAMZ).objective.miesta[c.i]; if (c.spat || Math.hypot(c.pos.x, c.pos.z) > 76 || d > Math.hypot(M[0] - x, M[1] - z) + 14) this.navrat(c, M); }
    }
  }

  /** Kto zablúdi priďaleko od košiara, obíde hrdinu a vráti sa na svoje miesto. */
  navrat(c, M) { c.spat = Math.hypot(c.pos.x - M[0], c.pos.z - M[1]) > 4; c.fear = c.spat ? 0 : G.kamziky.strach; c.flee = 0; c.obid = 0; c.wait = 0; c.speed = c.spat ? 3.4 : 0.8; c.goal = c.spat ? { x: M[0], z: M[1] } : null; if (c.spat && dist2(c.pos, this.g.hero.pos) > 26) { c.pos.set(M[0], 0, M[1]); this.g.zoneMap.ground(c.pos); } }

  // ---- signálne ohne -----------------------------------------------------------
  zapal(f, ticho) { if (f.hori) return; const g = this.g; f.hori = true; f.plamen.visible = true; g.zone.lights.push(f.svetlo); if (ticho) return; g.audio.play('fire', f, 0.9); g.fx.burst(f.svetlo.pos.clone(), '#ffb060', 30, { up: 5 }); if (!this.ohne.every((x) => x.hori)) { if (!(this.cas > 0)) { this.cas = G.ohne.cas; g.hud.toast(`Do štyroch ohňov za ${G.ohne.cas} sekúnd`, G.ohne.zapal); } g.hud.quest(); return; } this.cas = 0; g.hud.toast(G.ohne.hotovo[1], G.ohne.hotovo[0]); g.audio.play('horn'); g.raise('ohne_gladiotie'); g.hud.quest(); g.save(); }
  zhasni() { const g = this.g; for (const f of this.ohne) if (f.hori) { f.hori = false; f.plamen.visible = false; const L = g.zone.lights, i = L.indexOf(f.svetlo); if (i >= 0) L.splice(i, 1); g.fx.dust(f.svetlo.pos.clone(), 0.8, 10, '#6a6a70', { up: 2 }); } this.cas = 0; g.audio.play('low', null, 0.7); g.hud.toast(G.ohne.zhasol, 'Vietor bol rýchlejší'); g.hud.quest(); }

  // ---- Dvor štyroch kráľov -------------------------------------------------------
  get maDar() { return !!this.g.flags.kralia_dar; }
  ukaz() { for (const [i, o] of this.sochy.entries()) o.zbrane.forEach((w, j) => { w.visible = j === this.ruky[i]; }); }
  podaj(i) { const g = this.g, o = this.sochy[i]; this.ruky[i] = (this.ruky[i] + 1) % ZBRANI; g.life.kralia = this.ruky; this.ukaz(); g.audio.play('clang', o, 0.7, 0, 0.8 + this.ruky[i] * 0.06); g.fx.dust(V.set(o.x, o.g.position.y + 0.6, o.z).clone(), 0.7, 6); if (spravne(this.ruky)) this.zhoda(); }
  zhoda() { const g = this.g, p = this.dvor.position.clone(); g.raise('kralia_hotovo'); this.dvor.visible = true; g.audio.play('quake', p); g.audio.play('crown', p); g.fx.shake(0.45); g.fx.pillar(p, 1.6, '#8ab0ff', 2.4, 14); g.hud.toast(S.hotovo[1], S.hotovo[0]); g.tell('bark', S.slova); g.save(); }
  vezmi() { const g = this.g, item = S.dar[g.hero.id], p = this.dvor.position.clone().setY(this.dvor.position.y + 1.4); g.raise('kralia_dar'); this.dvor.visible = false; if (!g.bag.items.includes(item)) g.bag.add(item); g.bag.coins += 40; g.fx.supernova(p, 4, '#a8c4ff', 'light'); g.audio.play('levelup'); g.save(); g.foundLoot({ item, coins: 40, picks: 0 }, S.hotovo[0]); }

  near(t) {
    if (!this.tu || this.g.fighting) return; const g = this.g, h = g.hero.pos; if (this.stav(OHNE) === 'active' && !g.flags.ohne_gladiotie) for (const f of this.ohne) if (!f.hori) { const d = dist2(h, f); if (d < 2.6) t(d * 0.4, { label: G.ohne.label, go: () => this.zapal(f) }); }
    const D = Math.hypot(h.x - PEVNOST.dvor[0], h.z - PEVNOST.dvor[1]); if (D > 14) return; if (g.flags.kralia_hotovo) { if (!this.maDar && D < 2.9) t(D * 0.3, { label: 'Vziať zbraň štyroch kráľov', go: () => this.vezmi() }); return; }
    if (D < 2.7) t(D * 0.5, { label: S.citaj, go: () => { g.audio.play('low', null, 0.6); g.dialogue.play('napis', () => { g.raise('cit_kralia'); g.save(); }, S.napis); } }); for (const [i, o] of this.sochy.entries()) { const d = dist2(h, o); if (d < 2.5) t(d * 0.6, { label: `${S.mena[i]}: podať inú zbraň`, go: () => this.podaj(i) }); }
  }
  tick(dt) {
    if (!this.tu) return; const g = this.g, F = g.flags, kral = g.npcs.find((n) => n.id === BOSS); if (kral) kral.silent = !this.hotova(U);
    if (this.ide && !g.dialogue.active && !g.quests.busy) { if (!F.valgard_audiencia) { if (dist2(g.hero.pos, TRON) < 9 && !g.fighting) this.audiencia(); } else if (!this.boj && g.state === 'play') this.postav(); }
    this.zbrane(); this.kamziky(dt); if (this.cas > 0) { const s = Math.ceil(this.cas); this.cas -= dt; if (this.cas <= 0) this.zhasni(); else if (Math.ceil(this.cas) !== s) { g.hud.quest(); if (this.cas < 10) g.audio.play('ui'); } }
  }
  view(dt) {
    if (!this.tu) return; const g = this.g; for (const c of this.stado) c.view(dt); for (const f of this.ohne) if (f.hori) { const k = 1 + Math.sin(g.time * 11 + f.x) * 0.1; f.plamen.scale.set(1, k, 1); f.plamen.rotation.y = g.time * 1.7; }
    if (this.stit && this.stit.children[0].visible) { const o = this.stit.children[0]; o.rotation.z = Math.sin(g.time * 0.4) * 0.015; o.scale.setScalar(damp(o.scale.x, 1 + Math.max(0, Math.sin(g.time * 1.1)) * 0.02, 5, dt)); } if (this.dvor?.visible) this.dvor.children[0].rotation.y = g.time * 0.6;
  }
}
