import { VODA as V, dychaj, let_, ponor } from '../combat/voda.js';

const L = V.let;
/** Hlboká voda v jazere a v mori: komu siaha nad ramená, ten sa topí. A let nad morom, na ktorý v polovici cesty nestačia žiadne krídla. */
export class Voda {
  constructor(game) { this.g = game; this.nuluj(); }
  nuluj() { this.s = { dych: 1, sila: 1 }; this.d = -99; this.breh = null; this.cas = 0; this.povedal = 0; this.stav = ''; this.tahaju = false; }
  *po() { const h = this.g.hero; this.nuluj(); this.uvolni(h); this.kresli(); }
  clear() { this.uvolni(this.g.hero); this.nuluj(); this.kresli(); }
  uvolni(h) { if (h) h.vode = h.bezSil = false; }

  tick(dt) {
    const g = this.g, h = g.hero, m = g.zoneMap, S = this.s; if (!h || !m) return; m.suchy = !!g.horse.on; if (this.breh && this.breh.zona !== g.zone.id) this.breh = null; // po prechode hranicou platia iné súradnice
    if (!m.hladina) { if (this.stav) { this.uvolni(h); this.kresli(); } return; } if (g.moving || g.state !== 'play') return;
    if (!h.active) { this.kresli(); return; } const p = h.pos;
    // voda: plávanie, dych a topenie
    h.ponor = ponor(h.height ?? 1.75, S.dych); const uber = dychaj(S, h.vode, dt);
    if (h.vode) {
      h.dodgeCd = Math.max(h.dodgeCd ?? 0, 0.2); if (!this.bolVode) { this.cas = 0; if (h.hover) { h.endForm(g.combat); g.hud.toast(...V.drak); } else if (S.dych > 0.9) g.hud.toast(...V.hlboko); }
      if ((this.cas -= dt) <= 0) { this.cas = 0.7; const y = m.hladina(p.x, p.z) + 0.05; g.audio.play('step_voda', null, 0.8, 0, 0.8); g.fx.burst({ x: p.x, y, z: p.z }, '#dff2f4', S.dych > 0 ? 5 : 11, { up: 1.6, speed: 1.4 }); }
      if (uber && h.hp > 0) { h.hp = Math.max(h.maxHp * V.minimum * 0.5, h.hp - uber * h.maxHp); h.hitT = Math.max(h.hitT ?? 0, 0.08); if (h.hp <= h.maxHp * V.minimum) this.zachran(); }
    } else if (!h.air) { h.bezSil = false; if (!this.breh) this.breh = { zona: g.zone.id, x: p.x, z: p.z }; else { this.breh.x = p.x; this.breh.z = p.z; } }
    this.bolVode = h.vode;
    // let nad morom
    const d = m.odBrehu ? m.odBrehu(p.x, p.z) : -99; if (h.air && h.fly) {
      const drzi = let_(S, d, this.d, dt), kde = d > L.dosah ? 2 : d > L.varuj ? 1 : 0; if (kde > this.povedal) { g.hud.toast(...(kde > 1 ? V.obrat : V.varovanie)); if (kde > 1) g.audio.play('low', null, 0.6); } this.povedal = kde && Math.max(kde, this.povedal);
      if (!drzi) { h.bezSil = true; h.fly = false; g.hud.toast(...V.pad); }
    } else if (!h.air) { S.sila = 1; this.povedal = 0; } this.d = d; this.kresli();
  }
  /** Komu dôjde dych aj sily, toho vlny vyplavia tam, kde naposledy stál na suchu. O postup ani veci nepríde. */
  zachran() {
    if (this.tahaju) return; this.tahaju = true; const g = this.g; g.moving = true; g.input.setEnabled(false);
    return g.fade(() => {
      const h = g.hero, m = g.zoneMap, b = this.breh ?? g.checkpoint ?? h.pos; h.hp = Math.max(h.hp, h.maxHp * V.zachrana); this.uvolni(h); h.air = h.fly = false; h.vup = 0; h.move.set(0, 0, 0); h.knock?.set(0, 0, 0);
      for (const [i, c] of g.party.entries()) { if (c !== h && !c.active) continue; c.pos.set(b.x + (c === h ? 0 : Math.sin(i * 2.1) * 1.4), 0, b.z + (c === h ? 0 : Math.cos(i * 2.1) * 1.4)); m.resolve(c.pos, c.radius); m.ground(c.pos); }
      this.s.dych = this.s.sila = 1; this.tahaju = this.bolVode = false; g.moving = false; g.input.setEnabled(true); this.kresli();
    }, V.zachranene);
  }
  /** Ukazovateľ dychu alebo sily na let; je vidieť, iba keď na ňom záleží. */
  kresli() {
    const e = this.el ??= globalThis.document?.getElementById('dych'); const h = this.g.hero, S = this.s, voda = S.dych < 0.995, let2 = !voda && !!h?.fly && this.d > L.varuj, k = voda ? (S.dych > 0 ? 'voda' : 'topi') : let2 ? 'let' : '';
    if (k !== this.stav) { this.stav = k; if (e) { e.className = k; e.hidden = !k; e.lastElementChild.textContent = { voda: V.ukaz.dych, topi: V.ukaz.topis, let: V.ukaz.sila }[k] ?? ''; } } if (!k || !e) return;
    const v = Math.round((voda ? S.dych : S.sila * Math.min(1, Math.max(0.25, 1 - (this.d - L.varuj) / (L.dosah - L.varuj) * 0.5))) * 100); if (v !== this.v) { this.v = v; e.firstElementChild.firstElementChild.style.transform = `scaleX(${v / 100})`; }
  }
}
