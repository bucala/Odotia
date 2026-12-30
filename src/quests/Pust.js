import * as THREE from 'three';
import { dist2 } from '../core/math.js';
import P from '../data/pust.json' with { type: 'json' };
import { reached } from '../data/index.js';
import { makeRig } from '../render/models.js';
import { animateHuman } from '../render/anim.js';
import { RISA } from '../world/paths.js';
import { PEVNE, babkinKoberec, burka, lampaDzina, ruina, zmaz } from '../world/risa.js';

const U = 'u_lafta', KOLOS = 'kolos', [NX, NZ] = RISA.nadvorie, TRON = { x: -7, z: -60 }, V = new THREE.Vector3(), STOJ = { scale: 1, stat: () => 0, stunT: 0, dodgeT: 0, hitT: 0, active: true, anim: null }, D = P.duny;
/** Koberec z babkinej dielne visí na konci súku. Búrka stojí na východnom okraji Mustangovej pláne. */
const SUK = [53.6, 27.2, -0.55], BURKA = [140, -46, 11];
/** Je ruina `i` v čase `t` práve odkrytá? Vietor zasype vždy iba jednu z troch. */
export const odkryta = (i, t) => (t + i * D.zasypane) % (D.odkryte + D.zasypane) < D.odkryte;

/** Ríša faraóna Laftu: audiencia a Piesočný kolos, vietor v Stratených dunách, džin z lampy, koberec v súku a búrka na okraji stepi. */
export class Pust {
  constructor(game) { this.g = game; }
  hotova(id) { const q = this.g.quests; return q.step > q.data.main.findIndex((m) => m.id === id); }
  get ide() { const q = this.g.quests; return this.tu && q.started && q.here?.id === U; }

  enter(id) {
    this.tu = id === 'pust'; const g = this.g, s = g.scene; this.vZone = id; if (id === 'les' && !reached(g.quests.step, 'z_ozveny')) { const [x, z, r] = BURKA; this.stena = burka(s, x, g.zoneMap.heightAt(x, z) - 1, z, r); } if (!this.tu) return; const map = g.zoneMap; this.nove = true; this.boj = null;
    this.R = D.ruiny.map(([x, z, yaw], i) => { const y = map.heightAt(x, z), m = ruina(s, i, x, z, yaw), o = { i, x, z, y, yaw, m, k: odkryta(i, this.cas = this.cas ?? 0) ? 1 : 0, L: PEVNE[i].map(([a, b, r]) => ({ x: x + a * Math.cos(yaw) + b * Math.sin(yaw), z: z - a * Math.sin(yaw) + b * Math.cos(yaw), r, h: 3 })), pevna: false }; m.position.y = y - 4.4 * (1 - o.k); return o; });
    const [lx, lz, ly] = P.lampa, a = ly * Math.PI / 180; this.lampa = lampaDzina(s); this.lampa.position.set(lx + Math.sin(a) * 1.1, map.heightAt(lx + Math.sin(a) * 1.1, lz + Math.cos(a) * 1.1), lz + Math.cos(a) * 1.1); this.lampa.rotation.y = a; map.add({ x: this.lampa.position.x, z: this.lampa.position.z, r: 0.5, h: 1 });
    if (g.flags.koberec_hotovy) this.zaves(); if (!this.hotova(U)) { this.socha = makeRig('kolos'); this.socha.group.scale.setScalar(2.7); this.socha.group.position.set(NX, map.heightAt(NX, NZ - 11), NZ - 11); s.add(this.socha.group); animateHuman(this.socha, STOJ, 0.016, { speed: 0, idle: 0 }); this.sochaCol = map.add({ x: NX, z: NZ - 11, r: 1.5, h: 5 }); }
  }
  clear() { const s = this.g.scene; if (this.R) for (const r of this.R) zmaz(s, r.m); zmaz(s, this.lampa); if (this.koberec) { this.koberec.userData.zrus(); zmaz(s, this.koberec); } this.zrusSochu(); if (this.stena) { this.stena.material.dispose(); zmaz(s, this.stena); } this.R = this.lampa = this.koberec = this.stena = null; this.tu = false; }
  zrusSochu() { if (!this.socha) return; this.g.scene.remove(this.socha.group); this.socha.dispose(); this.g.zoneMap?.removeStatic(this.sochaCol); this.socha = null; }
  bind(b) {
    const g = this.g;
    b.on('quest:complete', ({ quest }) => { const n = quest.reward?.coins; if (n) { g.bag.coins += n; g.coins(n, g.hero); } if (quest.id === U) g.raise('lafta_poznany'); if (quest.zone === 'pust') g.addNpcs(); if (quest.id === 'z_ozveny') this.stena = null; });
    b.on('side:done', ({ quest }) => { if (quest.id === 'u_dzin') this.odletel(); if (quest.id === 'u_koberec' && this.tu) this.zaves(); });
    b.on('ability:used', ({ char, slot }) => { if (char.id === KOLOS && slot === 'a2') char.odkryje = (char.ability(slot)?.windup ?? 1) + 0.05; });
  }

  // ---- faraón a kolos -------------------------------------------------------
  popis(id) { return id === U && this.ide && !this.g.flags.lafta_audiencia ? 'Choď za faraónom do paláca pri pyramíde' : null; }
  kamUlohy(q) { return q.id === U && this.ide && !this.g.flags.lafta_audiencia ? [[TRON.x + 2, TRON.z]] : null; }
  audiencia() {
    const g = this.g; g.flags.lafta_audiencia = true; g.horse.off(); g.dialogue.play('u_lafta', () => { g.fx.shake(0.75); g.audio.play('quake'); g.audio.play('roar', { x: NX, z: NZ }, 1.4); g.dialogue.play('u_lafta_zem', () => { this.ozi(); g.hud.toast('Na nádvorí sa pohla socha', 'Zem sa trasie'); g.hud.quest(); g.save(); }); });
  }
  ozi() { const g = this.g; if (g.combat.chars.some((c) => c.id === KOLOS)) return; this.zrusSochu(); g.spawnGroup(KOLOS); this.boj = g.combat.chars.find((c) => c.id === KOLOS); this.boj.yaw = 0; g.fx.dust(this.boj.pos.clone(), 3, 40, '#e8c890', { up: 3 }); }
  kryt(c, on) { const L = c.view?.parts?.kryt; if (L) for (const m of [L].flat()) m.visible = on; }
  /** Zrkadlo v hrudi: kým je zakryté, údery sa od kameňa odrážajú. Odkryje ho iba úder oboma päsťami do zeme. */
  zrkadlo(dt) {
    const c = this.boj, g = this.g; if (!c?.active) { if (c) { this.kryt(c, false); } return; } const Q = c.def.zrkadlo;
    if (c.odkryje > 0 && (c.odkryje -= dt) <= 0) { c.otvoreny = Q.otvorene; g.audio.play('crystal', c.pos, 1, 0, 0.7); g.fx.burst(V.copy(c.pos).setY(c.pos.y + 4).clone(), '#a070ff', 26, { up: 3 }); if (!g.flags.kolos_rada) { g.flags.kolos_rada = true; g.hud.toast('Teraz ho udri, kým sa nenarovná', 'Zrkadlo je odkryté'); } }
    const o = c.otvoreny > 0; if (o) c.otvoreny -= dt; else c.addBuff('kryt', { block: Q.kryt }, 0.12); this.kryt(c, !o);
    if (!o && c.hp < c.maxHp && !c.varoval && (c.kamenny = (c.kamenny ?? 0) + dt) > 6) { c.varoval = true; g.hud.toast('Počkaj, kým udrie oboma päsťami', 'Kameň sa nedá prebiť'); }
  }

  // ---- duny, džin a súk -----------------------------------------------------
  vietor(dt) {
    const g = this.g, h = g.hero, blizko = dist2(h.pos, { x: RISA.duny[0], z: RISA.duny[1] }) < 48; this.cas += dt;
    for (const r of this.R) {
      const on = odkryta(r.i, this.cas), ciel = on ? 1 : 0; if (r.k !== ciel) { r.k = on ? Math.min(1, r.k + dt / 3) : Math.max(0, r.k - dt / 3); const k = r.k * r.k * (3 - 2 * r.k); r.m.position.y = r.y - 4.4 * (1 - k); if (blizko && Math.random() < dt * 14) g.fx.dust(V.set(r.x + (Math.random() - 0.5) * 6, r.y + 0.3, r.z + (Math.random() - 0.5) * 5).clone(), 1.6, 5, '#e8c890', { up: 1.6, life: 1.4 }); }
      if (on && r.k > 0.95 && !r.pevna) { r.pevna = true; for (const o of r.L) o.col = g.zoneMap.add(o); } else if (!on && r.pevna) { r.pevna = false; for (const o of r.L) g.zoneMap.removeStatic(o.col); }
    }
    for (const p of g.props) if (p.tag === 'vlna' && !g.usedProps[p.key]) { const r = this.R[p.ruina], vidno = r.k > 0.9; p.used = !vidno; p.group.visible = r.k > 0.35; p.group.position.y = r.m.position.y + 0.12; }
  }
  /** Džin sa vynorí z lampy, keď je hrdina blízko. */
  dzin(dt) { const n = this.g.npcs.find((x) => x.id === 'dzin'); if (!n) return; const g = this.g, d = dist2(g.hero.pos, n.pos), chce = d < 9 || n.talking ? 1 : 0; n.von = (n.von ?? 0) + (chce - (n.von ?? 0)) * Math.min(1, dt * 3.4); n.silent = n.von < 0.6; if (chce && n.von < 0.5 && Math.random() < dt * 20) g.fx.dust(this.lampa.position.clone().setY(this.lampa.position.y + 1), 0.4, 3, '#4a90e0', { up: 2.4 }); if (n.col) { g.zoneMap.removeStatic(n.col); n.col = null; } }
  odletel() { const g = this.g, n = g.npcs.find((x) => x.id === 'dzin'); if (n) { g.fx.vanish(n.pos.clone(), '#5aa8ff'); g.fx.pillar(n.pos.clone(), 0.8, '#5aa8ff', 1.4, 18); g.audio.play('vanish', n.pos); } g.raise('dzin_prec'); }
  zaves() { if (this.koberec) return; const g = this.g, k = babkinKoberec(g.scene); k.position.set(SUK[0], g.zoneMap.heightAt(SUK[0], SUK[1]), SUK[1]); k.rotation.y = SUK[2]; this.koberec = k; g.zoneMap.add({ x: SUK[0], z: SUK[1], hx: 1.4, hz: 0.12, rot: SUK[2], h: 3 }); }

  /** Kým príbeh nepustí hrdinu na východ, búrka ho na okraji stepi iba jemne otočí. */
  odmietni(dt) { const g = this.g, h = g.hero, [x, z, r] = BURKA, dx = h.pos.x - x, dz = h.pos.z - z, d = Math.hypot(dx, dz) || 1, k = (r + 3.5 - d) / 3.5; if (k <= 0) { this.vnutri = Math.max(0, (this.vnutri ?? 0) - dt); return; } const v = 16 * Math.min(1, k) * dt; h.pos.x += dx / d * v; h.pos.z += dz / d * v; g.zoneMap.resolve(h.pos, h.radius); if (k > 0.4) { const w = Math.atan2(dx, dz); if (g.horse.on) { g.horse.heading = w; g.horse.v = Math.min(g.horse.v, 4); } else h.yaw = w; } if (!(this.vnutri > 0)) { g.audio.play('wind', null, 0.8); g.hud.toast('Cesta na východ je zatiaľ zaviata', 'Piesočná búrka'); } this.vnutri = 6; }

  tick(dt) {
    if (this.vZone === 'les' && this.stena) { this.odmietni(dt); return; } if (!this.tu) return; const g = this.g, h = g.hero.pos, F = g.flags, lafta = g.npcs.find((n) => n.id === 'lafta');
    if (this.nove) { this.nove = false; for (const p of g.props) if (p.tag === 'vlna') { let k = 0, b = 1e9; for (const r of this.R) { const d = Math.hypot(r.x - p.x, r.z - p.z); if (d < b) { b = d; k = r.i; } } p.ruina = k; } }
    if (lafta) lafta.silent = !F.lafta_audiencia && !this.hotova(U);
    if (this.ide && !g.dialogue.active && !g.quests.busy) { if (!F.lafta_audiencia) { if (dist2(h, TRON) < 9.5 && !g.fighting) this.audiencia(); } else if (!this.boj && this.g.state === 'play') this.ozi(); }
    this.zrkadlo(dt); this.vietor(dt); this.dzin(dt);
  }
  view() { const g = this.g; if (this.stena) this.stena.material.uniforms.uT.value = g.time; if (!this.tu) return; const n = g.npcs.find((x) => x.id === 'dzin'); if (n) { const k = Math.max(0.001, n.von ?? 0); n.rig.group.scale.setScalar(k * (n.scale ?? 1)); n.rig.group.position.y = n.pos.y + 0.25 * k + Math.sin(g.time * 1.4) * 0.07 * k; } }
}
