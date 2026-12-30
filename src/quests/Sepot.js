import { Z, pokoj, vyber } from './pokoj.js';

const S = Z.sepot, KRAJE = new Set(['mesto', 'les', 'hrad', 'baziny', 'mraz', 'pust', 'gladiotia', 'bezmena']);
/** Tmar sa hrdinovi ozve v noci alebo keď je zranený. Kto ho počúva, má ťažšie finále; `life.sepot` = počet odpovedí. */
export class Sepot {
  constructor(game) { this.g = game; this.t = 90; }
  get s() { const s = (this.g.life.sepot ??= {}); s.ano ??= 0; s.nie ??= 0; s.bolo ??= []; return s; }
  bind(b) { b.on('boss:engaged', ({ char }) => { if (char.id === 'tmar') this.finale(char); }); }
  /** Každá odpoveď Tmara posilní. Kto mu nikdy neodpovedal, počuje, že ho to hnevá. */
  finale(c) {
    const g = this.g, n = Math.min(this.s.ano, S.najviac); if (c.sepot) return; c.sepot = true; if (n) { const k = 1 + S.sila.hp * n; c.maxHp *= k; c.hp *= k; c.addBuff('sepot', { damage: 1 + S.sila.damage * n }, 1e9); } if (n) g.tell('bark', S.tmar.poznam); else if (this.s.nie) g.tell('bark', S.tmar.cudzi);
  }
  tick(dt) {
    const g = this.g; if ((this.t -= dt) > 0) return; this.t = 2; if (g.life.epilog || !KRAJE.has(g.zone.id) || g.quests.step > g.data.stepOf('f_tmar') || !pokoj(g)) return; const zle = g.hero.hp / g.hero.maxHp < S.zdravie, noc = g.ext.pocasie.noc > 0.6; if (!zle && !noc) return;
    const s = vyber(S.slova, g.quests.step, g.flags, this.s.bolo).filter((x) => (x.zdravie ? zle : noc)).at(-1); if (s) this.ozvi(s);
  }
  ozvi(s) {
    const g = this.g; this.t = S.pauza * (0.8 + Math.random() * 0.5); this.s.bolo.push(s.id); g.audio.play('low', null, 0.7);
    g.dialogue.play('sepot', () => { const ano = g.flags.sepot_teraz; delete g.flags.sepot_teraz; if (!ano) { this.s.nie++; g.hud.toast(S.odmietnute[1], S.odmietnute[0]); } else { this.s.ano++; for (const c of g.party) if (c.active) { c.heal(c.maxHp); g.fx.healing(c.pos.clone(), '#8a60ff'); } g.hud.toast(S.vypocute[1], S.vypocute[0]); } g.save(); }, [{ who: s.who, text: s.text, choices: [{ text: S.volby[0], set: { flag: 'sepot_teraz' }, next: [S.ano] }, { text: S.volby[1], next: [S.nie] }] }]);
  }
}
