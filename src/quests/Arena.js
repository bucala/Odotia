import * as THREE from 'three';
import dalej from '../data/dalej.json' with { type: 'json' };
import { reached } from '../data/index.js';
import { odmena, vlna } from '../combat/plus.js';
import { GONG } from '../world/pristav.js';

const A = dalej.arena;
/** Aréna pamäti: gong zavolá vlnu, medzi vlnami sa dá kedykoľvek odísť a pád nič nestojí. */
export class Arena {
  constructor(game) { this.g = game; this.clear(); }
  clear() { this.n = 0; this.bezi = false; this.t = 0; }
  get tu() { return this.g.zone?.id === 'arena'; }
  get stav() { const s = (this.g.life.arena ??= {}); s.rekord ??= 0; return s; }
  enter() { this.clear(); this.vita = this.tu && !this.stav.bol; }
  /** Tri ľahšie vlny hlavnej úlohy. Do rekordu sa nerátajú. */
  get skuska() { const q = this.g.quests; return this.tu && q.started && q.here?.id === A.skuska.uloha; }
  zlahci(m) { if (this.skuska) { m.hp *= A.skuska.hp; m.damage *= A.skuska.damage; } return m; }
  povedz(l) { for (const q of l) this.g.tell('bark', q); }
  near(t) { if (!this.tu || this.bezi || this.t > 0) return; const h = this.g.hero.pos, d = Math.hypot(h.x - GONG[0], h.z - GONG[1]); if (d < 3.4) t(d * 0.5, { label: this.n ? `Udrieť na gong (vlna ${this.n + 1})` : `Udrieť na gong${this.skuska ? ' (1. vlna z 3)' : this.stav.rekord ? ` (rekord: ${this.stav.rekord})` : ''}`, go: () => this.start() }); }
  target() { return this.tu && !this.bezi ? { x: GONG[0], z: GONG[1], h: 3.6, beam: 0 } : null; }
  start() {
    const g = this.g, V = this.skuska ? { boss: null, ludia: A.skuska.vlny[Math.min(this.n++, 2)] } : vlna(++this.n, (od) => reached(g.quests.step, od) || !!g.life.plus), h = g.hero.pos; this.bezi = true; g.audio.play('bell', { x: GONG[0], z: GONG[1] }, 0.9, 0, 0.62); g.fx.ring(new THREE.Vector3(GONG[0], 0.2, GONG[1]), 16, '#ffd890', 1.1); g.hud.toast(V.boss ? 'Aréna si spomenula na veľké meno' : `Súperi: ${V.ludia.length}`, `Vlna ${this.n}`); if (V.boss) this.povedz(A.boss);
    [...V.ludia, ...(V.boss ? [V.boss] : [])].forEach((typ, i, L) => { const a = Math.atan2(-h.x, -h.z) + (i - (L.length - 1) / 2) * 0.42, r = typ === V.boss ? 8 : 12.5, e = g.spawnEnemy(typ, Math.sin(a) * r, Math.cos(a) * r, 'arena'); e.ai.awake = typ !== V.boss; g.fx.burst(e.pos.clone().setY(1), '#9ac4ff', 18, { up: 4 }); });
  }
  hotovo() {
    const g = this.g, o = odmena(this.n), s = this.stav, skuska = this.skuska, novy = !skuska && this.n > s.rekord; this.bezi = false; this.t = A.prestavka; g.bag.coins += o.mince; g.coins(o.mince, g.hero); g.ext.najdi({ ruda: o.ruda, byliny: o.byliny }, g.hero.pos); for (const c of g.party) if (c.active) c.heal(c.maxHp * A.liecenie); g.fx.healing(g.hero.pos.clone(), '#ffe6a0');
    if (skuska) { const n = this.n; if (n >= 3) this.n = 0; g.audio.play('levelup'); g.hud.toast(n < 3 ? 'Udri na gong, keď si oddýchneš' : 'Cesta za Severnú bránu je voľná', `Vlna ${n} z 3 prežitá`); g.bus.emit('quest:waves', {}); g.save(); return; }
    if (novy) { s.rekord = this.n; if (A.odmena.body.includes(this.n)) { g.prog.points++; g.hud.toast('Bod vylepšenia je tvoj', `${this.n}. vlna prvý raz`); } if (this.n % 5 === 0) this.povedz(A.rekord); } g.audio.play('levelup'); g.hud.toast(novy ? 'Nový rekord' : `Rekord: ${s.rekord}`, `Vlna ${this.n} prežitá`); g.save();
  }
  tick(dt) { if (!this.tu) return; if (this.vita && !this.g.dialogue.active && this.g.state === 'play') { this.vita = false; this.stav.bol = true; this.povedz(A.vitaj); } if (this.t > 0) this.t -= dt; if (!this.bezi) return; const L = this.g.combat.chars; for (let i = 0; i < L.length; i++) if (L[i].team === 'enemy' && L[i].active) return; this.hotovo(); }
  /** Pád v aréne: hrdina sa postaví pri bráne a o nič nepríde. */
  smrt() {
    if (!this.tu) return false; const g = this.g; g.state = 'dead'; g.input.setEnabled(false); g.slow = 1.4; const n = this.n, skuska = this.skuska; setTimeout(() => { if (g.state === 'dead') g.rise(() => { g.setZone('arena'); g.hud.toast(skuska ? 'Skúška sa začína odznova' : `Rekord: ${this.stav.rekord}`, `Padol si vo vlne ${n}`.replace('Padol si', g.hero.def.gender === 'f' ? 'Padla si' : 'Padol si')); this.povedz(A.padol); }, 'arena', 'Aréna ťa stavia na nohy…'); }, g.fast ? 0 : 1900); return true;
  }
}
