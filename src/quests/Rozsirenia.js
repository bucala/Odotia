import { DIELNA, korist, naPase, uvar, vylepsi } from './Dielna.js';
import { vynasob } from '../core/ladenie.js';
import { ROZKAZY, dalsiRozkaz } from '../combat/rozkazy.js';
import { nasob, preco, uprav, vratit, cestyPre } from '../combat/cesty.js';
import spolu from '../data/spolu.json' with { type: 'json' };
import { kronikaScreen } from '../ui/Kronika.js';
import { Pocasie } from '../render/pocasie.js';
import { Stopy } from '../render/stopy.js';
import { Film } from '../render/Film.js';
import { Rozbitne } from '../world/rozbitne.js';
import { Arena } from './Arena.js';
import { Nasledky } from './Nasledky.js';
import { Pristav } from './Pristav.js';
import { Hrbol } from './Hrbol.js';
import { Baziny } from './Baziny.js';
import { Obri } from './Obri.js';
import { Gelert } from './Gelert.js';
import { Karavana } from './Karavana.js';
import { Pust } from './Pust.js';
import { Zrkadla } from './Zrkadla.js';
import { DomBosorky } from './DomBosorky.js';
import { Mraz } from './Mraz.js';
import { Sepot } from './Sepot.js';
import { Ohen } from './Ohen.js';
import { Udalosti } from './Udalosti.js';
import { Mesto } from './Mesto.js';
import { Bossovia } from './Bossovia.js';
import { Pestre } from './Pestre.js';
import { Sireny } from './Sireny.js';
import { Pyramida } from './Pyramida.js';
import { Kamzik } from './Kamzik.js';
import { Gladiotia } from './Gladiotia.js';
import { Chodba } from './Chodba.js';
import { Bezmena } from './Bezmena.js';
import { Tunel } from './Tunel.js';
import { Ostrov } from './Ostrov.js';
import { Voda } from './Voda.js';
import { Plavba } from './Plavba.js';
import { kvakovaLodka } from '../render/lodka.js';
import { OPICKY } from '../render/opicky.js';
import { CelongLeti } from '../render/celongLeti.js';
import { Ciny } from './Ciny.js';
import { Drak } from './Drak.js';
import { Rad } from './Rad.js';
import { Otvoreny } from '../world/Otvoreny.js';
import { naraz } from '../world/kit.js';
import { Razcestnik } from './Razcestnik.js';
import { Prieskum } from './Prieskum.js';
import { Ukazovatele } from './Ukazovatele.js';
import { Znacky } from '../render/Znacky.js';
import { zosilni } from '../combat/plus.js';
import { UROVNE, uroven, zmierni } from '../combat/obtiaznost.js';
import dalej from '../data/dalej.json' with { type: 'json' };
import { ICONS } from '../ui/icons.js';
import { elixRow, flasa, kotlikScreen } from '../ui/Cesty.js';

/** Rozšírenia hry na jednom mieste: denník, rozkazy, cesty hrdinov, dielňa a ďalšie časti v `diely`. Game.js volá iba tento súbor. */
export class Rozsirenia {
  constructor(game) { this.g = game; this.pocasie = new Pocasie(game); this.stopy = new Stopy(game); this.film = new Film(game); this.rozbitne = new Rozbitne(game); this.arena = new Arena(game); this.nasledky = new Nasledky(game); this.pristav = new Pristav(game); this.prieskum = new Prieskum(game); this.mraz = new Mraz(game); this.rad = new Rad(game); game.ukaz = new Ukazovatele(game); this.znacky = new Znacky(game); this.svet = new Otvoreny(game); this.razcestnik = new Razcestnik(game); this.sireny = new Sireny(game); this.ciny = new Ciny(game); this.udalosti = new Udalosti(game); this.diely = [this.sireny, this.ciny, this.udalosti, new Sepot(game), new Ohen(game), new Mesto(game), new Bossovia(game), new Pestre(game), new Pyramida(game), new Gladiotia(game, Kamzik), new Chodba(game), new Bezmena(game, (s) => new CelongLeti(s)), new Tunel(game), new Ostrov(game, OPICKY), new Voda(game), new Plavba(game, kvakovaLodka), new Drak(game), this.svet, this.razcestnik, this.prieskum, this.mraz, this.rad, this.znacky, this.pocasie, this.stopy, this.film, this.rozbitne, this.arena, this.nasledky, this.pristav, new Hrbol(game), new DomBosorky(game), new Baziny(game), new Obri(game), new Karavana(game), new Zrkadla(game), new Pust(game), (this.gelert = new Gelert(game))]; }
  pridaj(...d) { this.diely.push(...d); }
  /** Udalosti sa viažu pri každej novej hre, lebo tá má vlastný EventBus. */
  bind(b) {
    const g = this.g; g.combat.rozbi = this.rozbitne; b.on('spolu', ({ id }) => { const L = (g.life.spolu ??= {}); if (!Object.keys(L).length) for (const l of spolu.prvy) g.tell('bark', l); L[id] = (L[id] ?? 0) + 1; g.hud.toast('Spoločný útok', Object.values(spolu.dvojice).find((d) => d.id === id).nazov); g.pad.buzz(220, 0.8); }); b.on('odraz', () => g.pad.buzz(160, 0.9));
    b.on('enemy:killed', ({ char }) => { if (!char.master) this.najdi(korist(char.def, char.id), char.pos); }); for (const d of this.diely) d.bind?.(b);
  }
  clear() { for (const d of this.diely) d.clear?.(); }
  enter(id) { naraz(this.po(id)); }
  *po(id) { const g = this.g, r = g.life.rozkaz; g.combat.rozkaz = Object.hasOwn(ROZKAZY, r ?? '') ? r : 'volne'; g.combat.odraz.okno = UROVNE[uroven(g.life)].okno; this.majster(); for (const d of this.diely) { if (typeof d.po === 'function') yield* d.po(id); else d.enter?.(id); yield; } this.panel(); this.uvod(); }
  near(t) { for (const d of this.diely) d.near?.(t); }
  /** Kým sa kraj po prechode hranicou zaľudňuje, príhody čakajú, inak by hľadali predmety, ktoré ešte nestoja. */
  tick(dt) { this.svet.tick(dt); this.prieskum.tick(dt); if (this.svet.pracuje) return; for (const d of this.diely) if (d !== this.svet && d !== this.prieskum) d.tick?.(dt); }
  view(dt) { for (const d of this.diely) d.view?.(dt); }
  target() { for (const d of this.diely) { const t = d.target?.(); if (t) return t; } return null; }
  /** Krok viacdielnej vedľajšej úlohy pre zoznam úloh aj mapu. */
  text(id) { if (id === 's_kat') return this.g.kat.text; for (const d of this.diely) { const t = d.popis?.(id); if (t) return t; } return null; }
  /** Miesta rozrobenej úlohy, ktorá má vlastný súbor, a najbližšie z nich pre lúč. */
  kde(q) { for (const d of this.diely) { const L = d.kamUlohy?.(q); if (L) return L; } return null; }
  kam(q) { const L = this.kde(q); if (!L?.length) return null; const h = this.g.hero.pos; let b = L[0]; for (const p of L) if (Math.hypot(p[0] - h.x, p[1] - h.z) < Math.hypot(b[0] - h.x, b[1] - h.z)) b = p; return { x: b[0], z: b[1], h: 2.5, beam: 1 }; }
  /** Čo stojí v denníku, keď už hlavná úloha nie je. */
  epilog() { return this.pristav.text(); }
  /** Pevný záber kamery: film s bossom alebo zasadnutie Rádu. */
  get oko() { return this.film.on ? this.film.eye : this.rad.eye; }
  ciel() { return this.target() ?? this.pristav.ciel(); }
  /** Postava smie v oblasti padnúť bez následkov (aréna). */
  smrt() { for (const d of this.diely) if (d.smrt?.()) return true; return false; }
  /** Nová hra+ začína súpermi z konca príbehu a pridáva; v aréne rozhoduje aj číslo vlny. */
  krok(step) { const g = this.g; return g.life.plus ? Math.max(step, g.data.PRIBEH - 1) : step; }
  sila(m, boss) { return zmierni(vynasob(this.arena.zlahci(zosilni(m, boss, this.g.life.plus ?? 0, this.arena.tu ? this.arena.n : 0)), boss ? 'boss' : 'nepriatel'), uroven(this.g.life)); }
  uvod() { if (!this.g.life.plus || this.g.flags.plus_uvod) return; this.g.raise('plus_uvod'); for (const l of dalej.plus.uvod) this.g.tell('bark', l); }
  /** Po obyčajnom rozhovore: kto má dielňu, ten ju otvorí. */
  poReci(n) { const g = this.g; if (DIELNA.varenie.includes(n.id)) { this.kotlik = n.id; this.otvor((d) => kotlikScreen(g, d)); return true; } for (const d of this.diely) if (d.poReci?.(n)) return true; return false; }
  otvor(f) { const g = this.g; if (g.state !== 'play' || g.dialogue.active) return; g.halt(); f(() => g.resume()); }
  dennik(k) { this.otvor((d) => kronikaScreen(this.g, d, { karta: k })); }

  // ---- rozkazy --------------------------------------------------------------
  rozkaz(r, ticho) { const g = this.g; r ??= dalsiRozkaz(g.combat.rozkaz); g.combat.rozkaz = g.life.rozkaz = r; g.audio.play('ui'); this.panel(); if (!ticho) g.hud.toast(ROZKAZY[r].popis, `Rozkaz: ${ROZKAZY[r].nazov}`); }
  /** Dve ikony vedľa denníka: rozkaz družine a elixír na páse. Stav družiny vľavo dole je iba na pozeranie, ovládanie cez neho prechádza. */
  panel() {
    const g = this.g, e = document.getElementById('b-druz'), x = document.getElementById('b-elix'); if (!e || !g.bag) return; const p = naPase(g.bag), r = g.combat.rozkaz, k = `${r}|${p}|${p && g.bag.elix[p]}`; if (this.kluc === k && e.childElementCount) return; this.kluc = k;
    const R = ROZKAZY[r], t = `Rozkaz družine: ${R.nazov}`; e.innerHTML = g.pad.key('order') + ICONS[r]; e.title = `${t} (T). ${R.popis}`; e.setAttribute('aria-label', t); e.classList.toggle('on', r !== 'volne');
    x.hidden = !p; if (!p) return; const E = DIELNA.elixiry[p]; x.innerHTML = `${g.pad.key('potion')}${flasa(E.farba)}<b>${g.bag.elix[p]}</b>`; x.title = `${E.nazov} (G): ${E.popis}`; x.setAttribute('aria-label', `Vypiť: ${E.nazov}`);
  }

  // ---- dielňa a elixíry -----------------------------------------------------
  najdi(m, at) { const g = this.g; let i = 0; for (const [k, n] of Object.entries(m)) { if (!n) continue; g.bag.mat[k] = (g.bag.mat[k] ?? 0) + n; const s = DIELNA.suroviny[k]; if (at) g.fx.text({ pos: at, height: 1.1 + i++ * 0.35 }, `+${n} ${s.nazov}`, 'coin'); } }
  kuj(id) { const g = this.g; if (!vylepsi(g.bag, id)) return false; g.applyMods(); g.audio.play('forge'); g.save(); const l = DIELNA.slova.hotovo; g.audio.say(l.who, l.text); return true; }
  uvar(e) { const g = this.g; if (!uvar(g.bag, e)) return false; g.audio.play('napoj'); g.save(); const l = DIELNA.slova.uvarene; g.audio.say(l.who, l.text); this.panel(); return true; }
  vypi() {
    const g = this.g, H = g.hero, id = naPase(g.bag); if (g.state !== 'play' || g.dialogue.active || !H.active) return; if (!id) { g.hud.toast('Varí ich bylinkárka Agáta v meste', 'Nemáš žiadny elixír'); return; }
    const E = DIELNA.elixiry[id]; if (E.liec && H.hp >= H.maxHp) { g.hud.toast('Zdravie máš plné', E.nazov); return; } if (E.buff && H.buffs.some((b) => b.id === `elixir_${id}` && b.t > 5)) { g.hud.toast('Ešte účinkuje', E.nazov); return; }
    g.bag.elix[id]--; if (E.liec) { H.heal(H.maxHp * E.liec); g.fx.healing(H.pos.clone(), E.farba); } else H.addBuff(`elixir_${id}`, E.buff, E.trvanie, E.farba); g.fx.burst(H.pos.clone().setY(H.pos.y + 1.2), E.farba, 20, { up: 3 }); g.audio.play('napoj'); this.panel(); g.save();
  }
  vyber(id) { this.g.bag.pas = id; this.g.audio.play('ui'); this.panel(); }
  riadok() { return elixRow(this.g.bag); }

  // ---- cesty hrdinov --------------------------------------------------------
  get ma() { return this.g.prog.cesta; }
  nasob(stat) { const h = this.g.hero; return h ? nasob(h.id, this.ma, stat) : 1; }
  schopnosti(h, a) { return uprav(h.id, this.ma, a); }
  majster() { const g = this.g, u = g.hero && cestyPre(g.hero.id).flatMap((c) => c.uzly).find((x) => x.majster && this.ma?.[x.id]); g.combat.majster.id = u?.majster ?? null; }
  nauc(id) { const g = this.g, H = g.hero.id; if (preco(H, this.ma, g.prog.points, id)) return false; const u = cestyPre(H).flatMap((c) => c.uzly).find((x) => x.id === id); g.prog.points -= u.cena; (g.prog.cesta ??= {})[id] = true; this.obnov(); g.audio.play(u.majster ? 'levelup' : 'forge'); return true; }
  zabudni() { const g = this.g; if (g.fighting) return; g.prog.points += vratit(g.hero.id, this.ma); g.prog.cesta = {}; this.obnov(); g.audio.play('page'); }
  obnov() { const g = this.g; if (!g.hero.form) { g.dress2(g.hero); g.hud.buildActions(); } g.applyMods(); this.majster(); g.save(); }
}
