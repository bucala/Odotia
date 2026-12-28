import { dist2 } from '../core/math.js';
import * as THREE from 'three';
import { HRBOL, IZBY, REBRIKY, STOL, pri, svetla } from '../world/hrbol.js';

const D = new THREE.Vector3(), [VX, VZ] = pri(0, 1.7), [HX, HZ] = pri(0.85, 2), DOMA = 'fusal_doma', U = [0, 1.1, -1.1, 0.6], W = [0, 0.5, 0.6, 1.1];
/** Fusalov hrbol: kde rodina práve je, jednorazové repliky pri domčeku, zmenšenie pri dvierkach a tri poschodia vnútri. */
export class Hrbol {
  constructor(game) { this.g = game; }
  get cfg() { return this.g.data.life.hrbol; }
  get volna() { return this.g.quests.side.s_fusal?.state === 'done'; }
  /** Rodina je doma, až keď hrdina po splnení úlohy odíde z hradu. */
  clear() { const g = this.g; if (g.zone?.id === 'hrad' && g.quests?.side && this.volna) g.flags[DOMA] = true; if (this.okna) { g.scene.remove(this.okna); this.okna = null; } this.ide = 0; this.dym = 0; this.mensi(1); this.velka(1); }
  bind(b) { b.on('side:done', ({ quest }) => { if (quest.id === 's_fusal') this.fusal(); }); }
  /** Po splnení úlohy už Fusal na hrade o pomoc neprosí. */
  fusal() { const n = this.g.npcs.find((x) => x.id === 'fusal'); if (n && this.g.zone.id === 'hrad') n.idle = 'fusal_hrbol'; }
  /** Pirri si prášok nedala, preto je vnútri veľká. */
  velka(k) { const p = this.g.party?.find((c) => c.immortal); if (p?.view) p.view.group.scale.setScalar(p.scale * k); }
  mensi(k) { for (const c of this.g.party ?? []) if (c.view && !c.immortal) c.view.group.scale.setScalar(c.scale * k); }
  enter(id) {
    const g = this.g; this.les = id === 'les'; this.dnu = id === 'hrbol'; if (this.dnu) this.velka(1.75); if (this.volna) this.fusal(); if (!this.les) return;
    if (g.flags[DOMA]) { this.okna = svetla(g.zoneMap.heightAt(...HRBOL)); g.scene.add(this.okna); }
  }
  povedz(L) { for (const l of L) this.g.tell('bark', { ...l }); }
  raz(f, L) { const g = this.g; if (g.flags[f]) return; g.flags[f] = true; this.povedz(L); g.save(); }
  tick(dt) {
    if (!this.les) return; const g = this.g, H = g.hero.pos, d = Math.hypot(H.x - HRBOL[0], H.z - HRBOL[1]), doma = g.flags[DOMA];
    if (this.ide > 0) { this.ide -= dt; H.x = this.x; H.z = this.z; g.hero.move.set(0, 0, 0); this.mensi(0.4 + 0.6 * Math.max(0, this.ide / 0.9)); if (this.ide <= 0) { this.ide = 0; g.travel('hrbol'); } return; }
    if (doma && d < 60 && (this.dym -= dt) <= 0) { this.dym = 0.34; const [x, z] = pri(0.7, -2.1); g.fx.dust(D.set(x, g.zoneMap.heightAt(...HRBOL) + 2.8, z), 0.08, 1, '#c8c4bc', { up: 1.5, speed: 0.12, size: 0.42, life: 2.6 }); }
    if (d < 10 && !g.fighting && !g.dialogue.active) { if (doma) this.raz('hrbol_navsteva', this.cfg.navsteva); else if (!this.volna) this.raz('hrbol_prazdny', this.cfg.prazdny); }
  }
  near(t) {
    const g = this.g, H = g.hero.pos; if (g.fighting || this.ide) return;
    if (this.les) { const d = Math.hypot(H.x - VX, H.z - VZ); if (d < 2) t(d * 0.4, { label: g.flags[DOMA] ? 'Vojsť do hrbola' : 'Nazrieť do okienka', go: () => (g.flags[DOMA] ? this.vojst() : g.hud.toast('Tma a zamknuté dvierka', 'Fusalov hrbol')) }); return; }
    if (!this.dnu) return; const n = Math.max(0, IZBY.findIndex((x) => Math.abs(H.x - x) < 20)), x0 = IZBY[n], pri2 = (i, kam, label) => { const [x, z] = REBRIKY[i], d = Math.hypot(H.x - x0 - x, H.z - z - 0.7); if (d < 1.7) t(d, { label, go: () => this.lez(kam, i) }); };
    if (n < 2) pri2(n, n + 1, 'Vyliezť po rebríku'); if (n > 0) pri2(n - 1, n - 1, 'Zliezť po rebríku');
    if (!n && !g.flags.hrbol_oddych) { const d = Math.hypot(H.x - STOL[0], H.z - STOL[1]); if (d < 2.6) t(d * 0.4, { label: 'Oddýchnuť si pri stole', go: () => this.oddych() }); }
  }
  /** Ho nasype prášok: najprv repliky, potom sa družina pred dvierkami zmenší. */
  vojst() {
    const g = this.g, ho = g.npcs.find((n) => n.id === 'ho'); if (ho) { ho.pos.set(HX, 0, HZ); g.zoneMap.ground(ho.pos); ho.yaw = ho.yaw0 = Math.atan2(g.hero.pos.x - HX, g.hero.pos.z - HZ); ho.rest = 3; ho.rig.group.position.copy(ho.pos); }
    const dalej = () => { const p = g.hero.pos; this.x = p.x; this.z = p.z; this.ide = 0.9; g.audio.play('buff', p, 0.7); for (const c of g.party) if (!c.immortal && dist2(c.pos, p) < 12) g.fx.burst(c.pos.clone().setY(c.pos.y + 1.7), '#c8f08a', 26, { up: 2 }); };
    if (g.flags.hrbol_vstup) return dalej(); g.flags.hrbol_vstup = true; g.dialogue.play('hrbol_vstup', dalej, this.cfg.vstup);
  }
  lez(kam, i) {
    const g = this.g, [x, z] = REBRIKY[i]; if (g.moving) return; g.moving = true; g.input.setEnabled(false); g.audio.play('creak', null, 0.8);
    g.fade(() => { g.party.forEach((c, j) => { c.pos.set(IZBY[kam] + x - Math.sign(x) * U[j], 0, z + 1.3 + W[j]); g.zoneMap.resolve(c.pos, c.radius); g.zoneMap.ground(c.pos); c.move.set(0, 0, 0); c.yaw = c.vy = 0; }); g.camYaw = 0; g.snapCam = true; g.moving = false; g.input.setEnabled(true); }, this.cfg.izby[kam]);
  }
  oddych() { const g = this.g; g.flags.hrbol_oddych = true; for (const c of g.party) if (c.active) { c.hp = c.maxHp; c.mana = c.maxMana; } g.fx.healing(g.hero.pos.clone(), '#ffd98a'); g.audio.play('purr', null, 0.4); g.hud.toast('Fusalov hrbol', this.cfg.oddych); g.save(); }
}
