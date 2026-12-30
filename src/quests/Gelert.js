import dama from '../data/dama.json' with { type: 'json' };
import { GELERT, HRAC, zahraj } from './dama.js';
import { over, skonci, zacni } from './stavky.js';
import { damaScreen, ponukaScreen } from '../ui/Dama.js';

const UL = 'p_dama';
/** Pán Hráč Gelert pri pníkovom stole v Tichej zátoke. */
export class Gelert {
  constructor(game) { this.g = game; }
  get D() { return (this.g.life.dama ??= {}); }
  get stav() { return this.g.quests.side[UL]?.state; }
  get ihla() { return this.D.vyhry > 0 ? dama.ozdoba : null; }
  enter(id) { this.tu = id === 'pristav'; if (this.tu) { this.n = null; if (!over(this.g.bag, this.D)) this.g.hud.toast('Stávka je späť v mešci', 'Partia sa nedala dohrať'); } }
  clear() { this.tu = false; this.n = null; this.g.audio.setMood({ stol: false }); }
  bind(b) { b.on('side:start', ({ quest }) => { if (quest.id === UL) this.hned = true; }); }
  popis(id) { return id === UL && this.D.hra ? 'Dohraj rozohranú partiu dámy' : null; }
  tick() {
    if (!this.tu) return; const g = this.g; this.n ??= g.npcs.find((x) => x.id === 'gelert'); if (this.n) this.n.go = ['active', 'done'].includes(this.stav) ? () => this.hraj() : undefined;
    const h = g.hero.pos, blizko = this.n && Math.hypot(h.x - this.n.pos.x, h.z - this.n.pos.z) < 13; if (blizko !== this.blizko) { this.blizko = blizko; g.audio.setMood({ stol: !!blizko }); }
    if (this.hned && g.state === 'play' && !g.dialogue.active) { this.hned = false; this.hraj(); }
  }
  hraj() { const g = this.g; g.ext.otvor((d) => { const spat = () => { d(); if (this.stav === 'return' && this.n) g.talk(this.n); }; if (this.D.hra) damaScreen(g, this, spat); else ponukaScreen(g, this, spat); }); }
  zacni(stavka, uroven) { const g = this.g; if (!zacni(g.bag, this.D, stavka, uroven)) return false; g.audio.play('pickup'); g.save(); return true; }
  /** Zahrá ťah a vráti výsledok, ak ním partia skončila. */
  tah(t) { const g = this.g, H = this.D.hra, kto = zahraj(H, t); if (kto === undefined) return undefined; g.audio.play(t.brane.length ? 'crepy' : 'step_drevo', null, t.brane.length ? 0.5 : 1.2); if (kto !== null) return this.koniec(kto); g.save(); return null; }
  koniec(kto) {
    const g = this.g, s = skonci(g.bag, this.D, kto), prva = kto === HRAC && !g.flags.dama_vyhra; g.audio.play(kto === HRAC ? 'levelup' : 'page'); if (prva) { g.raise('dama_vyhra'); g.hud.quest(); } g.save();
    if (!prva) this.povedz(kto === HRAC ? 'vyhra' : kto === GELERT ? 'prehra' : 'remiza'); this.vysledok = { kto, stavka: s, prva }; return kto;
  }
  vzdaj() { return this.koniec(GELERT); }
  povedz(k) { const l = dama.hlasky[k][0]; this.veta = l.text; this.g.audio.say(l.who, l.text); }
}
