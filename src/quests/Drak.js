/** Premena na draka: Mussuh si na ňu spomenie až po páde Bistuska. Dovtedy má vlastný super Hnev lesa. */
export const KUZLO = 'm_k_drak';
export class Drak {
  constructor(game) { this.g = game; this.caka = false; }
  bind(b) { b.on('flag:set', ({ flag }) => { if (flag === 'drak') this.caka = true; }); }
  /** Kto hru zavrel skôr, než si Mussuh spomenul, dostane kúzlo po návrate. */
  enter() { const g = this.g; if (g.flags.drak && g.hero.id === 'mussuh' && !g.bag.items.includes(KUZLO)) this.caka = true; }
  /** Oznámi sa až po rozhovore, aby ho nezakryl. Kto má iné kúzlo z truhlice či tajomstva, tomu ostane nasadené. */
  tick() {
    const g = this.g; if (!this.caka || g.dialogue.active) return; this.caka = false; if (g.hero.id !== 'mussuh') { g.hud.toast('V priepasti ti pomôže premenou', 'Mussuh si spomenul na draka'); return; }
    const svoje = g.bag.get(g.bag.on.spell).tier === 0; g.bag.add(KUZLO); if (svoje) g.equip(KUZLO); g.audio.play('levelup'); g.fx.supernova(g.hero.pos.clone(), 5, '#ff7a30', 'fire'); g.hud.toast(svoje ? 'Nový super útok' : 'Nové kúzlo nájdeš vo výbave', 'Premena na draka'); g.save();
  }
}
