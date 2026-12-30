import { Vector3 } from 'three';
import data from '../data/obtiaznost.json' with { type: 'json' };
import { dist2 } from '../core/math.js';
import { vrch, spodok } from './vyska.js';

const O = data.odraz;
/** Obrana v pravej chvíli: štít, stena alebo korunka zdvihnuté tesne pred úderom ranu zastavia, omráčia súpera a otvoria protiútok. Gadin úder vráti, Mussuh pošle kúzlo späť, Belle má istý ďalší zásah. */
export class Odraz {
  constructor(world) { this.w = world; this.okno = data.urovne[data.predvolena].okno; }
  /** Hrdina práve zdvihol obranu. Drak ani iná premena obranu nemajú. */
  zdvihol(c, slot) { if (slot === 'defense' && c === this.w.hero && !c.form) { c.odrazT = this.w.time + this.okno; c.odrazene = false; } }
  caka(c) { return c === this.w.hero && c.active && (c.odrazT ?? -1) >= this.w.time; }
  /** Rana na hrdinu. Vráti true, ak ju obrana zastavila. Jedno zdvihnutie zastaví všetko, čo v okne príde, ale odplata je iba raz. */
  rana(src, dst, base) {
    if (src.team === dst.team || !this.caka(dst)) return false; if (dst.odrazene) return true; this.odplata(dst, src);
    if (dst.id === 'gadin') this.w.hit(dst, src, Math.max(O.gadin.najmenej, src.damageOut(base) * O.gadin.vrati), { knock: 5, color: dst.def.abilities.defense.color });
    else if (dst.id === 'mussuh') this.w.hit(dst, src, Math.max(O.mussuh.najmenej, src.damageOut(base) * O.mussuh.zblizka), { knock: 7, color: dst.def.abilities.defense.color }); return true;
  }
  /** Strela letí na Mussuha: pred stenou sa otočí a letí späť na toho, kto ju poslal. */
  strela(c, a, pos) {
    const h = this.w.hero; if (c.team !== 'enemy' || h?.id !== 'mussuh' || h.odrazene || !this.caka(h) || dist2(pos, h.pos) > O.mussuh.dosah) return false;
    this.odplata(h, c); if (!c.active) return true; const d = new Vector3(c.pos.x, (vrch(c) + spodok(c)) / 2, c.pos.z).sub(pos); if (d.lengthSq() < 0.01) d.set(0, 0, 1);
    this.w.addProjectile(h, { ...a, damage: Math.max(O.mussuh.najmenej, c.damageOut(a.damage) * O.mussuh.strela), range: d.length() + 6, speed: a.speed * 1.3 }, pos.clone(), d.normalize()); return true;
  }
  odplata(h, src) {
    const w = this.w; h.odrazene = true; if (src.active) { const t = src.def.boss ? O.boss : O.omracenie; src.stunT = Math.max(src.stunT, t); src.queue = []; src.dash = null; src.lockT = 0; src.addBuff('otvoreny', { krehky: O.otvoreny.krehky }, O.otvoreny.cas, '#ffe08a'); }
    const cd = h.cooldowns.defense; if (cd) cd.t = Math.min(cd.t, cd.max * O.obnova); h.lockT = 0; if (h.id === 'belle') { h.isty = w.time + O.belle.cas; h.addBuff('isty', {}, O.belle.cas, '#ffd36a'); }
    const p = h.pos.clone(); p.y += h.height * 0.6; w.fx.text(h, h.id === 'belle' ? O.belle.napis : O.napis, 'spolu'); w.fx.burst(p, '#ffe9a8', 22, { speed: 6, life: 0.35 }); w.fx.ring(h.pos.clone(), 2.2, h.def.abilities.defense.color, 0.35); w.fx.sound('clang', h.pos); w.fx.shake(0.12, h.pos); w.bus.emit('odraz', { char: h, source: src });
  }
  /** Belle po odraze: ďalšia rana je vždy kritická. */
  isty(src) { if (!(src.isty >= this.w.time)) return false; src.isty = -1; src.buffs = src.buffs.filter((b) => b.id !== 'isty'); return true; }
}
