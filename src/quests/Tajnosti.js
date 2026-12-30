import { naraz } from '../world/kit.js';
import * as THREE from 'three';
import { damp, dist2 } from '../core/math.js';
import { SIRKA, vec } from '../world/taje.js';
import { dalsi, skupiny, smery } from './hadanky.js';

const P = new THREE.Vector3(), STOJ = { kamen: 2.3, socha: 2.3, tabula: 2.2, znacka: 2.2, nakova: 2.2 };
/** Tri supertajné hádanky a miesta za nimi. Údaje sú v tajomstva.json, predmety v zones.json → taj. */
export class Tajnosti {
  constructor(game) { this.g = game; this.veci = []; this.dar = null; this.zero(); }
  get cfg() { return this.g.data.tajomstva; }
  zero() { this.rad = []; this.chyby = 0; this.casy = []; this.zhasni = 0; }
  /** Komora, v ktorej práve hrdina je. */
  get komora() { return this.cfg.komory[this.g.zone?.id]; }
  enter(id) { naraz(this.po(id)); }
  *po(id) {
    const g = this.g, map = g.zoneMap; this.tu = Object.entries(this.cfg).find(([, c]) => c.zone === id)?.[1] ?? null;
    for (const d of g.zone.def.taj ?? []) { const o = vec(g.scene, d, this.cfg), [x, z] = d.pos, w = { d, x, z, ...o, col: map.add({ x, z, r: SIRKA[d.kind], h: d.kind === 'tabula' ? 1 : 2.4 }) }; o.group.position.set(x, map.heightAt(x, z), z); if (d.kind === 'socha') { w.dir = g.flags[this.tu.flag] ? this.tu.smery[d.id] : 2; w.yaw = this.uhol(w.dir); o.top.rotation.y = w.yaw; } else o.group.rotation.y = d.yaw * Math.PI / 180; if (this.tu && g.flags[this.tu.flag]) o.svit?.(true); this.veci.push(w); yield; }
    const K = this.komora; if (!K) return; this.volno = !!g.flags[K.flag]; if (!this.volno) { g.spawnGroup(K.skupina); if (!g.flags[`${K.flag}_vstup`]) { g.raise(`${K.flag}_vstup`); this.say(K.vstup); } }
  }
  /** Smery 0 až 3 sú sever, východ, juh a západ, tak ako na minimape. */
  uhol(n) { return Math.PI - n * Math.PI / 2; }
  clear() { for (const w of this.veci) { this.g.scene.remove(w.group); w.group.traverse((o) => o.geometry?.dispose()); } this.veci = []; this.tu = null; this.zero(); }
  say(l) { for (const q of l ?? []) this.g.tell('bark', q); }
  near(t) {
    const g = this.g, h = g.hero.pos; if (g.fighting) return;
    for (const w of this.veci) { const d = dist2(h, w), k = w.d.kind; if (d > STOJ[k]) continue; const o = this.ponuka(w); if (o) t(d * 0.7, o); }
    const K = this.komora; if (K && this.volno) { const d = Math.hypot(h.x - K.oltar[0], h.z - K.oltar[1]); if (d < 2.4 && !g.bag.items.includes(K.odmena[g.hero.id])) t(d * 0.5, { label: 'Vziať dar', go: () => this.vezmi(K) }); }
  }
  ponuka(w) {
    const g = this.g, { kind, id } = w.d, C = this.tu, done = C && g.flags[C.flag];
    if (kind === 'tabula') return { label: 'Prečítať nápis', go: () => { g.audio.play('low', null, 0.6); g.raise(`cit_${id}`); g.dialogue.play('napis', null, this.cfg.tabule[id]); } };
    if (kind === 'znacka') return { label: 'Prezrieť značku', go: () => { g.audio.play('page', null, 0.6); g.raise(`cit_${id}`); g.hud.toast(C.slova[w.d.n], C.znacka); } };
    if (done) return null;
    if (kind === 'kamen') return this.rad.includes(id) ? null : { label: `Dotknúť sa kameňa: ${C.mena[id]}`, go: () => this.dotyk(w) };
    if (kind === 'socha') return { label: `Otočiť sochu: ${C.mena[id]} (hľadí ${C.svet[w.dir]})`, go: () => this.otoc(w) };
    return { label: 'Udrieť na nákovu', go: () => this.uder(w) };
  }
  at(w, y = 1.5) { return P.set(w.x, this.g.zoneMap.heightAt(w.x, w.z) + y, w.z).clone(); }
  dotyk(w) {
    const g = this.g, C = this.tu, r = dalsi(this.rad, w.d.id, C.poradie); w.svit(true); g.audio.play('crystal', w, 0.9, 0, 0.8 + this.rad.length * 0.14); g.fx.burst(this.at(w, 1.8), '#a8c4ff', 22, { up: 3 });
    if (r) { this.rad = r; if (r.length === C.poradie.length) this.hotovo(); return; } this.rad = []; this.zhasni = 0.7;
  }
  otoc(w) { const g = this.g, C = this.tu; w.dir = (w.dir + 1) % 4; w.yaw -= Math.PI / 2; g.audio.play('gate', w, 0.45); g.fx.dust?.(this.at(w, 0.4)); if (smery(Object.fromEntries(this.veci.filter((q) => q.dir !== undefined).map((q) => [q.d.id, q.dir])), C.smery)) this.hotovo(); }
  uder(w) { const g = this.g, C = this.tu; this.casy.push(g.time); if (this.casy.length > 24) this.casy.shift(); const n = skupiny(this.casy, C.pauza).length; g.audio.play('clang', w, 0.9, 0, 0.7 + n * 0.12); g.fx.burst(this.at(w, 1.3), ['#ffd98a', '#ffb04a', '#ff7a2a', '#ff4a1a'][Math.min(3, n - 1)], 20, { up: 5 }); }
  chyba() { const g = this.g, C = this.tu; this.chyby++; g.audio.play('low', null, 0.8); this.say(C.rada && this.chyby % 3 === 0 ? C.rada : C.zle); }
  hotovo() {
    const g = this.g, C = this.tu, p = Object.values(g.zone.def.portals).find((q) => q.flag === C.flag).pos, at = P.set(p[0], g.zoneMap.heightAt(...p), p[1]).clone(); this.casy = []; for (const w of this.veci) w.svit?.(true);
    g.raise(C.flag); g.fx.pillar(at, 2, '#ffe6a0', 2.6, 14); g.fx.ring(at, 9, '#ffe6a0', 1.2); g.fx.shake(0.5, at); g.audio.play('quake', at); g.audio.play('crown', at); g.hud.toast(...C.titul); this.say(C.hotovo); g.save();
  }
  vezmi(K) {
    const g = this.g, item = K.odmena[g.hero.id], prvy = !g.flags[`${K.flag}_dar`], c = { item, coins: prvy ? 40 : 0, picks: prvy ? 2 : 0 }, at = P.set(K.oltar[0], 1.2, K.oltar[1]).clone(); g.raise(`${K.flag}_dar`); g.bag.add(item); g.bag.coins += c.coins; g.bag.picks += c.picks;
    g.fx.supernova(at, 5, '#ffe6a0', 'light'); g.audio.play('levelup'); g.save(); g.foundLoot(c, K.titul); this.say(K.dar);
  }
  tick(dt) {
    const g = this.g, C = this.tu, K = this.komora; if (this.zhasni > 0 && (this.zhasni -= dt) <= 0) { for (const w of this.veci) w.svit?.(false); this.chyba(); }
    for (let i = 0; i < this.veci.length; i++) { const w = this.veci[i]; if (w.top) { w.top.rotation.y = damp(w.top.rotation.y, w.yaw, 7, dt); w.group.visible = dist2(g.hero.pos, w) < 60; } }
    if (C && this.casy.length && !g.flags[C.flag] && C.udery && g.time - this.casy.at(-1) > C.ticho) { const s = skupiny(this.casy, C.pauza); if (s.length >= C.udery.length || g.time - this.casy.at(-1) > 5) { this.casy = []; if (s.join() === C.udery.join()) this.hotovo(); else if (s.length > 1 || s[0] > 3) this.chyba(); } }
    if (C && !g.flags[`${C.flag}_videl`] && !g.fighting) { const p = g.zone.def.portals.find((q) => q.flag === C.flag).pos; if (Math.hypot(g.hero.pos.x - p[0], g.hero.pos.z - p[1]) < C.r) { g.raise(`${C.flag}_videl`); this.say(C.prvy); } }
    if (K) { if (!this.volno && g.cleared(K.skupina)) { this.volno = true; g.raise(K.flag); this.say(K.volne); g.audio.play('crystal'); g.save(); } if (!g.bag.items.includes(K.odmena[g.hero.id]) && Math.random() < dt * 9) g.fx.particle(K.oltar[0] + (Math.random() - 0.5) * 0.7, 1.1, K.oltar[1] + (Math.random() - 0.5) * 0.7, 0, 0.8, 0, '#ffe6a0', 0.07, 1.6, 0.02); }
  }
}
