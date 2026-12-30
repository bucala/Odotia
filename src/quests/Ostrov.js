import * as THREE from 'three';
import { angDiff, dist2, yawTo } from '../core/math.js';
import O from '../data/ostrov.json' with { type: 'json' };

const K = O.kruh, [CX, CZ] = K.pos, X = O.preteky, Z = O.zlodej, W = O.veci, R = O.rebus, UL = 'ov_lod', UP = 'ov_preteky', P = new THREE.Vector3(), DVERE = [38.6, CZ], VON = K.r + 2.6;
const stupne = (x, z) => (Math.atan2(x - CX, -(z - CZ)) * 180 / Math.PI + 360) % 360, medzi = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
/** Štyri stavy sochy v náhodnom poradí: každý sa ukáže práve raz. */
export const poradie = (r = Math.random) => { const L = K.stavy.map((_, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
/** Kam má hrdina vykročiť: uhol cesty so znakom, alebo vchod, keď socha nič neskrýva. */
export const spravne = (stav, znaky) => { const z = K.stavy[stav].znak; return z === 'spat' ? K.vchod : K.cesty[znaky.indexOf(z)]; };
/** Koľko mincí opica schmatne; chudobného nechá na pokoji a na jednom hrdinovi si nenahrabe priveľa. */
export const korist = (mince, stratene, r = Math.random) => (mince < Z.nechaj || stratene >= Z.strop ? 0 : Math.min(Z.strop - stratene, Z.min + Math.floor(r() * (Z.max - Z.min + 1))));
/** Prečíta slovo z otočených kameňov: z každého obrázka prvé písmeno. */
export const slovo = (kamene) => kamene.map((k, i) => R.kamene[i][k][0]).join('').toUpperCase();

/** Opičí ostrov: tri úlohy, zlodejská tlupa, kruh štyroch ciest, obrázkové dvere a poklad v jaskyni. */
export class Ostrov {
  /** `dielna` vyrába to, čo je vidieť. Bez nej sa pravidlá dajú skúšať aj mimo prehliadača. */
  constructor(game, dielna) { this.g = game; this.D = dielna; this.nuluj(); }
  nuluj() { this.opice = []; this.vsade = []; this.zlodej = null; this.zt = Z.pauza[0] * 0.5; this.beh = null; this.g.preteky = false; this.kolo = 0; this.rad = null; this.von = false; this.hotove = false; this.kruh = this.brana = null; }
  get s() { return (this.g.life.opice ??= { banany: 0, vzate: [], dal: [], stratene: 0, kamene: [...R.zaciatok] }); }
  stav(id) { return this.g.quests.side[id]?.state; }

  *po(id) {
    this.tu = id === 'ostrov'; this.dnu = id === 'jaskyna'; this.nuluj(); const g = this.g, F = g.flags, map = g.zoneMap, D = this.D; if (!D) return;
    if (this.dnu) { if (!F.opice_poklad) { this.plast = D.plast(g.scene); this.plast.position.set(O.poklad.pos[0], 1.86, O.poklad.pos[1]); } this.hotove = true; if (!F.jaskyna_prva) { F.jaskyna_prva = true; g.tell('bark', O.poklad.prvy); } return; } if (!this.tu) return;
    for (const [i, o] of W.opice.entries()) { const m = D.opica(g, 'opica', o.pos, i * 2); m.co = i; m.drzi = D.vec(g.scene, o.co, o.farba); m.drzi.visible = false; this.opice.push(m); map.add({ x: o.pos[0], z: o.pos[1], r: 0.4, h: 1.2 }); yield; }
    for (const [i, [dx, dz]] of [[-4.6, 2.2], [4.7, 1.6]].entries()) { const m = D.opica(g, i ? 'opica' : 'opica_c', [O.kral[0] + dx, O.kral[1] + dz], 0.6); m.tanec = true; m.faza = i * 1.7; this.opice.push(m); yield; }
    this.posol = D.opica(g, 'opica_c', [X.start[0] + 1.6, X.start[1] + 0.6], 1); this.opice.push(this.posol); yield; this.lupic = D.opica(g, 'opica', Z.start[0], 0); this.lupic.skry(); this.opice.push(this.lupic); yield;
    this.obruce = [0, 1].map((i) => D.obruc(g.scene, i)); yield; const soch = yield* D.socha(g.scene), y = map.heightAt(CX, CZ); soch.g.position.set(CX, y + 0.75, CZ); soch.g.scale.setScalar(1.5); this.podstavec = D.podstavec(g.scene); this.podstavec.position.set(CX, y - 0.1, CZ); map.add({ x: CX, z: CZ, r: 1.3, h: 3 }); yield;
    const znaky = {}; for (const s of K.stavy) if (s.znak !== 'spat') { znaky[s.znak] = D.znak(g.scene, s.znak); yield; } const zavoj = D.zavoj(g.scene); zavoj.g.position.set(CX + K.r + 0.6, map.heightAt(CX + K.r + 0.6, CZ) - 0.1, CZ); zavoj.g.rotation.y = -Math.PI / 2; yield; this.kruh = { soch, znaky, zavoj, t: F.opice_kruh ? 1 : 0 }; zavoj.otvor(this.kruh.t); if (!F.opice_kruh) this.kc = map.add({ x: CX + K.r + 0.6, z: CZ, hx: 0.5, hz: 2.6, rot: 0, h: 40 }); this.nove();
    const d = D.dvere(g.scene), dy = map.heightAt(...DVERE); d.position.set(DVERE[0] - 0.1, dy, DVERE[1]); d.rotation.y = -Math.PI / 2; const kam = R.kamene.map((L, i) => { const a = (i - 2.5) * Math.PI / 6, k = D.kotuc(d, L[this.s.kamene[i]]); k.g.position.set(Math.sin(a) * 1.72, 2 + Math.cos(a) * 1.72, 0.42); return { ...k, a: 0, z: DVERE[1] + Math.sin(a) * 1.72 }; }); this.brana = { d, kam, t: F.opice_dvere ? 1 : 0, dy }; yield;
    this.vaky = W.banany.map(([x, z]) => ({ x, z })); this.hotove = true; if (!F.ostrov_prvy) { F.ostrov_prvy = true; g.tell('bark', O.prvy); }
  }
  clear() { const s = this.g.scene; for (const o of this.opice) { o.zrus(); if (o.drzi) this.zahod(o.drzi); } for (const o of [this.kruh?.soch.g, this.kruh?.zavoj.g, ...Object.values(this.kruh?.znaky ?? {}), this.brana?.d, this.podstavec, this.plast, ...(this.obruce ?? [])]) if (o) this.zahod(o, s); this.podstavec = this.plast = this.obruce = this.posol = this.lupic = this.kc = null; this.nuluj(); this.tu = this.dnu = false; }
  zahod(o) { o.parent?.remove(o); o.traverse((m) => m.geometry?.dispose()); }

  // ---- úlohy na mape a v zozname -------------------------------------------------
  popis(id) {
    if (id === UL && this.stav(UL) === 'active' && !this.g.flags.veci_perly) return `Veci kapitánky Perly: ${this.s.dal.length} z ${W.opice.length}, banány vo vaku: ${this.s.banany}`;
    return id === UP && this.beh?.k >= 0 ? `Kruh ${Math.min(this.beh.ja + 1, X.kruhy.length)} z ${X.kruhy.length}` : null;
  }
  kamUlohy(q) {
    if (!this.tu || this.stav(q.id) !== 'active') return null; if (q.id === UP && !this.g.flags.preteky_vyhra) return [this.beh?.k >= 0 ? X.kruhy[this.beh.ja] : X.start]; if (q.id !== UL || this.g.flags.veci_perly) return null;
    return this.s.banany ? W.opice.filter((_, i) => !this.s.dal.includes(i)).map((o) => o.pos) : W.banany.filter((_, i) => !this.s.vzate.includes(i));
  }

  near(t) {
    const g = this.g, F = g.flags; if (g.fighting || !this.hotove || this.beh) return; const h = g.hero.pos, L = (x, z) => Math.hypot(h.x - x, h.z - z), S = this.s, C = (kde, r, k, label, go) => { const d = L(...kde); if (d < r) t(d * k, { label, go }); };
    if (this.dnu) { if (!F.opice_poklad) C([O.poklad.pos[0], O.poklad.pos[1] + 3], 3.2, 0.4, O.poklad.label, () => this.poklad()); return; }
    if (this.stav(UL) === 'active' && !F.veci_perly) { for (const [i, p] of W.banany.entries()) if (!S.vzate.includes(i)) C(p, 2.4, 0.6, W.odtrhni, () => this.odtrhni(i)); for (const [i, o] of W.opice.entries()) if (!S.dal.includes(i)) C(o.pos, 2.4, 0.5, S.banany ? W.vymen.replace('{co}', o.co) : W.nemas, () => this.vymen(i)); }
    if (this.stav(UP) && (this.stav(UP) !== 'active' || !F.preteky_vyhra)) C(X.start, 2.6, 0.6, X.label, () => this.start());
    if (this.stav('ov_kraby') === 'done') C(O.babka, 2.6, 0.45, O.piesen.label, () => g.dialogue.play('piesen', () => { g.raise('cit_piesen'); g.save(); }, O.piesen.text));
    C(O.vzor, 2.8, 0.6, O.vzorNapis.label, () => { g.audio.play('low', null, 0.6); g.dialogue.play('napis', () => { g.raise('cit_vzor'); g.save(); }, O.vzorNapis.text); }); if (!F.opice_kruh) C([CX, CZ], 3.2, 0.6, K.pozri, () => { g.raise('cit_kruh'); g.hud.toast(K.stavy[this.rad[this.kolo]].text, 'Kamenná opica'); });
    if (F.opice_kruh && !F.opice_dvere && h.x > DVERE[0] - 4.4 && Math.abs(h.z - CZ) < 3.4) { t(1.6, { label: R.citaj, go: () => { g.dialogue.play('napis', () => { g.raise('cit_rebus'); g.save(); }, R.napis); } }); if (h.x > DVERE[0] - 3.1) { let b = 0; for (let i = 1; i < 6; i++) if (Math.abs(this.brana.kam[i].z - h.z) < Math.abs(this.brana.kam[b].z - h.z)) b = i; t(0.4, { label: R.otoc.replace('{n}', b + 1).replace('{co}', R.kamene[b][S.kamene[b]]), go: () => this.otoc(b) }); } }
  }

  // ---- výmenný obchod -------------------------------------------------------------
  odtrhni(i) { const g = this.g, S = this.s; S.vzate.push(i); S.banany++; g.audio.play('page', null, 0.7); g.fx.burst(P.set(W.banany[i][0], 1.8, W.banany[i][1]).clone(), '#f0c830', 14, { up: 2 }); g.hud.toast(W.mas[1].replace('{n}', S.banany), W.mas[0]); g.hud.quest(); g.save(); }
  vymen(i) { const g = this.g, S = this.s; if (!S.banany) { g.audio.play('ui', null, 0.6); g.hud.toast('Banánovníky s ovocím rastú kraj chodníkov', W.nemas); return; } S.banany--; S.dal.push(i); g.tell('bark', W.opice[i].slovo); g.audio.play('coin'); if (S.dal.length === W.opice.length) { g.raise('veci_perly'); g.hud.toast(W.hotovo[1], W.hotovo[0]); } g.hud.quest(); g.save(); }

  // ---- preteky ---------------------------------------------------------------------
  start() { const g = this.g; g.horse?.off(); this.beh = { k: -X.odpocet.length, t: 0, ja: 0, on: 0, v: 0 }; g.preteky = true; if (this.lupic && this.zlodej) this.zmizni(); this.posol?.pos.set(X.start[0] + 1.6, 0, X.start[1] + 0.6); g.hud.toast(X.odpocet[0], 'Pripraviť sa'); }
  /** Jeden krok pretekov; `h` je hrdina. Vráti výsledok, keď sa rozhodlo. */
  bezi(dt, h, posol) {
    const b = this.beh, g = this.g, n = X.kruhy.length; if (b.k < 0) { b.t += dt; if (b.t > 0.8) { b.t = 0; b.k++; g.audio.play(b.k ? 'ui' : 'horn', null, 0.7); g.hud.toast(X.odpocet[X.odpocet.length + b.k] ?? X.odpocet.at(-1), 'Štart'); if (!b.k) { b.t = 0; g.hud.quest(); } } return null; }
    b.t += dt; if (Math.hypot(h.x - X.kruhy[b.ja][0], h.z - X.kruhy[b.ja][1]) < X.r) { b.ja++; g.audio.play('coin', null, 0.7); g.hud.quest(); if (b.ja >= n) return 'vyhra'; }
    const c = X.kruhy[b.on], d = Math.hypot(posol.x - c[0], posol.z - c[1]); b.v += (X.rychlost - b.v) * Math.min(1, dt * 3); if (d < 0.8) { b.on++; if (b.on >= n) return 'prehra'; if (b.on > b.ja && b.on % 3 === 0) g.tell('bark', X.krik[(b.on / 3 - 1) % X.krik.length]); } else { posol.x += (c[0] - posol.x) / d * b.v * dt; posol.z += (c[1] - posol.z) / d * b.v * dt; }
    return Math.hypot(h.x - X.kruhy[b.ja][0], h.z - X.kruhy[b.ja][1]) > 45 ? 'daleko' : null;
  }
  koniec(v) { const g = this.g, L = X[v]; this.beh = null; g.preteky = false; g.hud.toast(L[0], L[1]); if (v === 'vyhra') { g.audio.play('quest'); if (!g.flags.preteky_vyhra && this.stav(UP) === 'active') { g.raise('preteky_vyhra'); g.save(); } } else g.audio.play('low', null, 0.7); g.hud.quest(); }

  // ---- zlodejská opica -------------------------------------------------------------
  zmizni() { this.zlodej = null; this.lupic?.skry(); this.zt = Z.pauza[0] + Math.random() * (Z.pauza[1] - Z.pauza[0]); }
  lup(dt) {
    const g = this.g, h = g.hero, o = this.lupic, z = this.zlodej; if (!z) { if ((this.zt -= dt) > 0) return; const L = Z.start.filter(([x, q]) => { const d = Math.hypot(h.pos.x - x, h.pos.z - q); return d > 11 && d < 34; }); if (!L.length || h.fly || Math.hypot(h.pos.x - CX, h.pos.z - CZ) < 16) { this.zt = 6; return; } const [x, q] = L[Math.floor(Math.random() * L.length)]; o.ukaz(x, q); this.zlodej = { t: 0, n: 0, v: 0 }; g.audio.play('page', o.pos, 0.5); return; }
    z.t += dt; const d = dist2(o.pos, h.pos); if (!z.n) { o.chod(h.pos, 7.4, dt); if (z.t > 14) return this.zmizni(); if (d > 1.15) return; const n = korist(g.bag.coins, this.s.stratene); z.t = 0; if (!n) { g.tell('bark', Z.chudobny); z.n = -1; } else { z.n = n; g.bag.coins -= n; this.s.stratene += n; g.audio.play('coin'); g.hud.toast(Z.ukradol[0].replace('{n}', n), Z.ukradol[1]); g.tell('bark', Z.kric[Math.floor(Math.random() * Z.kric.length)]); g.save(); } const a = yawTo(h.pos, o.pos) + (Math.random() - 0.5); z.a = a; return; }
    const kraj = Math.hypot(o.pos.x, o.pos.z) > 38; if (kraj) z.a += angDiff(z.a, Math.atan2(-o.pos.x, -o.pos.z)) * Math.min(1, dt * 3); else if (o.stoji > 0.4) { z.a += 1.3; o.stoji = 0; } P.set(o.pos.x + Math.sin(z.a) * 5, 0, o.pos.z + Math.cos(z.a) * 5); o.chod(P, z.t < 1.2 ? 7.8 : Math.max(4.4, 6.7 - z.t * 0.1), dt);
    if (z.n > 0 && z.t > 1.2 && d < 1.7) { g.bag.coins += z.n; this.s.stratene -= z.n; g.coins?.(z.n, h); g.hud.toast(Z.chytil[0].replace('{n}', z.n), Z.chytil[1]); g.tell('bark', Z.vrat); g.fx.dust(o.pos.clone(), 1, 12); g.save(); this.zmizni(); } else if (z.t > 22 || d > 30 || (z.n < 0 && z.t > 5)) { if (z.n > 0) g.hud.toast(Z.usiel[0], Z.usiel[1]); this.zmizni(); }
  }

  // ---- kruh štyroch ciest -----------------------------------------------------------
  nove() { this.kolo = 0; this.rad = poradie(); this.rozloz(); }
  /** Znaky sa po každom kroku presunú na iné cesty a socha zmení postoj. */
  rozloz() { const L = K.stavy.map((s) => s.znak).filter((z) => z !== 'spat'); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } this.znaky = L; const k = this.kruh; if (!k) return; const map = this.g.zoneMap; for (const [i, id] of L.entries()) { const a = K.cesty[i] * Math.PI / 180, o = k.znaky[id], x = CX + Math.sin(a) * (K.r - 0.6), z = CZ - Math.cos(a) * (K.r - 0.6); o.position.set(x, map.heightAt(x, z) + 2.1, z); o.rotation.y = -a; o.visible = !this.g.flags.opice_kruh; } k.soch.ukaz(this.g.flags.opice_kruh ? 'nic' : K.stavy[this.rad[this.kolo]].id); }
  /** Hrdina vyšiel z kruhu v smere `uhol`. Vráti, či ho cesta vráti do stredu. */
  vykroc(uhol) {
    const g = this.g, ma = spravne(this.rad[this.kolo], this.znaky), dobre = medzi(uhol, ma) < 20, spat = medzi(uhol, K.vchod) < 20; if (!dobre) { this.nove(); if (spat) return false; g.hud.toast(K.zle[0], K.zle[1]); g.audio.play('low', null, 0.8); return true; }
    if (++this.kolo < K.kola) { g.hud.toast(K.dobre[0], K.dobre[1]); g.audio.play('quake', null, 0.35); this.rozloz(); return true; }
    this.kolo = 0; g.raise('opice_kruh'); if (this.kc) g.zoneMap.removeStatic(this.kc); this.kc = null; this.rozloz(); g.hud.toast(K.hotovo[0], K.hotovo[1]); g.audio.play('quest'); g.gainXp(160); g.save(); return true;
  }
  /** Cesta sa stočí a vráti družinu k soche. */
  vrat() { const g = this.g; g.moving = true; g.input.setEnabled(false); g.fade(() => { for (const [i, c] of g.party.entries()) { c.pos.set(CX + [0, 1.6, -1.6, 0.8][i], 0, CZ + [4.4, 5.4, 5.4, 6][i]); g.zoneMap.ground(c.pos); c.move?.set(0, 0, 0); c.air = c.fly = !!c.hover; c.vup = 0; c.yaw = c.vy = Math.PI; } g.camYaw = Math.PI; g.snapCam = true; g.moving = false; g.input.setEnabled(true); }, 'Cesta sa stáča'); }
  sleduj(h) { if (this.g.flags.opice_kruh || this.g.moving) return; const d = Math.hypot(h.x - CX, h.z - CZ); if (d < K.r) { if (!this.von) { this.von = true; if (!this.g.flags.kruh_prvy) { this.g.flags.kruh_prvy = true; this.g.hud.toast(K.prvy[0], K.prvy[1]); } } return; } if (!this.von || d < VON) return; this.von = false; if (this.vykroc(stupne(h.x, h.z))) this.vrat(); }

  // ---- dvere, poklad a kráľ -----------------------------------------------------------
  otoc(i) { const g = this.g, S = this.s, L = R.kamene[i]; S.kamene[i] = (S.kamene[i] + 1) % L.length; const k = this.brana?.kam[i]; if (k) { k.a = Math.PI * 2; k.ukaz(L[S.kamene[i]]); } g.audio.play('clang', null, 0.4, 0, 0.5); if (R.slovo.every((s, n) => R.kamene[n][S.kamene[n]] === s)) { g.raise('opice_dvere'); g.audio.play('quake'); g.fx.shake(0.4); g.hud.toast(R.hotovo[0], R.hotovo[1]); g.gainXp(200); } g.save(); }
  poklad() {
    const g = this.g, T = O.poklad; g.audio.play('coin'); g.dialogue.play('napis', () => { if (g.flags.opice_poklad) return; g.raise('opice_poklad'); if (this.plast) this.plast.visible = false; const id = O.dar[g.hero.id]; g.bag.add(id); g.ext.nasledky.dar({ picks: T.dar.picks, ruda: T.dar.ruda }); g.bag.coins += T.dar.mince; g.gainXp(240); g.prog.points++; g.foundLoot({ item: id, coins: T.dar.mince, picks: T.dar.picks }, T.vezmi[0]); g.hud.toast(T.vezmi[1], T.vezmi[0]); g.save(); }, T.text);
  }
  odkaz() { const g = this.g, n = g.npcs.find((x) => x.id === 'makakus'); if (!n || n.go || this.stav(UP) !== 'done') return; n.go = () => { n.talking = true; g.dialogue.play('odkaz', () => { n.talking = false; n.go = undefined; g.raise('opice_hotovo'); g.gainXp(160); g.hud.toast(O.odkazHotovo[0], O.odkazHotovo[1]); g.audio.play('quest'); g.save(); }, O.odkaz); }; }

  tick(dt) {
    if (!this.tu || !this.hotove) return; const g = this.g, F = g.flags, h = g.hero; if (F.opice_poklad && !F.opice_hotovo) this.odkaz(); if (g.dialogue.active) return; this.sleduj(h.pos);
    if (this.beh) { if (h.ride || h.fly || !h.active || g.fighting) return this.koniec('daleko'); const p = this.posol, x = p.pos.x, z = p.pos.z, v = this.bezi(dt, h.pos, p.pos); if (this.beh?.k >= 0) p.krok(x, z, dt); if (v) this.koniec(v); return; } this.posol.domov(X.start[0] + 1.6, X.start[1] + 0.6, dt);
    if (this.zlodej && g.fighting) this.zmizni(); if (!g.fighting && !h.ride) this.lup(dt);
  }
  view(dt) {
    if (this.plast?.visible) this.plast.rotation.y += dt * 0.12; if (!this.tu || !this.hotove) return; const g = this.g, t = g.time, S = this.s, ul = this.stav(UL) === 'active'; for (const o of this.opice) { o.view(dt, g); if (o.drzi) { o.drzi.visible = ul && !S.dal.includes(o.co) && o.videt; if (o.drzi.visible) { o.drzi.position.set(o.pos.x, o.pos.y + 1.62 + Math.sin(t * 2 + o.co) * 0.05, o.pos.z); o.drzi.rotation.y = t * 0.8; } } }
    const k = this.kruh, F = g.flags; if (F.opice_kruh && k.t < 1) { k.t = Math.min(1, k.t + dt * 0.45); k.zavoj.otvor(k.t); } for (const id in k.znaky) { const o = k.znaky[id]; if (o.visible) o.rotation.z = Math.sin(t * 1.3 + o.position.x) * 0.09; } const b = this.brana; for (const c of b.kam) if (c.a > 0) { c.a = Math.max(0, c.a - dt * 7); c.g.rotation.y = c.a; }
    if (F.opice_dvere && b.t < 1) b.t = Math.min(1, b.t + dt * 0.4); b.d.position.z = DVERE[1] + b.t * 3.9; b.d.rotation.z = -b.t * 1.75; b.d.position.y = b.dy; const beh = this.beh; for (const [i, o] of this.obruce.entries()) { const c = beh && X.kruhy[beh.ja + i]; o.visible = !!c; if (c) { o.position.set(c[0], g.zoneMap.heightAt(c[0], c[1]) + 1.7, c[1]); const p = X.kruhy[beh.ja + i - 1] ?? X.start; o.rotation.y = Math.atan2(c[0] - p[0], c[1] - p[1]); o.rotation.z = t; } }
  }
}
