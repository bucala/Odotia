import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { dist2, yawTo } from '../core/math.js';
import { HLADINA, MAJAK } from '../world/pristav.js';
import { Z } from './pokoj.js';

const S = Z.sireny, U = S.uloha, SKUPINA = 'sireny', KTO = Object.fromEntries(Z.ludia.map((l) => [l.id, l])), [SX, SZ] = S.skala, MOLO = [8, -32.4], LUC = Math.atan2(SX - MAJAK[0], SZ - (MAJAK[1])), BOD = new THREE.Vector3(), SPICKA = new THREE.Vector3();
/** Tichá zátoka: spev od skál, ktorý v noci volá rybárov do mora, a Oliver s prútom na konci móla. Postup je v `life.sireny`. */
export class Sireny {
  constructor(game) { this.g = game; this.ludia = []; this.zeny = []; }
  get stav() { return this.g.quests.side[U]?.state; }
  get s() { const s = (this.g.life.sireny ??= {}); s.budia ??= []; return s; }
  get hotovo() { return !!this.g.flags.sireny_hotovo; }
  /** 0 rybári, 1 svetlo, 2 rozhovor, 3 boj */
  get krok() { return this.g.flags.sireny_boj ? 3 : this.s.svetlo ? 2 : this.s.budia.length >= 3 ? 1 : 0; }
  bind(b) { b.on('side:start', ({ quest }) => { if (quest.id === U && this.tu) this.postav(); }); }
  enter(id) { this.tu = id === 'pristav'; if (!this.tu) return; this.skaly(); this.prut(); if (this.stav) this.postav(); }
  clear() { for (const o of [this.k, this.vlasec, this.plavak, this.ryba]) if (o) { this.g.scene.remove(o); o.traverse((m) => m.geometry?.dispose()); } this.k = this.vlasec = this.plavak = this.ryba = this.oliver = null; this.ludia = []; this.zeny = []; this.tu = false; }
  skaly() { const k = new Kit({ add() {} }, 93), g = this.g; for (const [x, z] of [S.skala, ...S.ostatne]) { k.rock(x, HLADINA - 0.35, z, 1.6, { solid: false, color: '#8a9094' }); k.rock(x + 1.3, HLADINA - 0.7, z + 0.7, 0.9, { solid: false, color: '#7a8488' }); k.rock(x - 1.2, HLADINA - 0.8, z - 0.5, 1, { solid: false, color: '#9aa0a0' }); } this.k = k.finish(g.scene); }
  /** Rybári stoja otočení k moru, sirény sa ukážu, až keď na ne dopadne svetlo. */
  postav() {
    const g = this.g; if (!this.hotovo) for (const [i, [x, z, a]] of S.rybari.entries()) { const id = `rybar${i + 1}`; if (this.s.budia.includes(i) || g.npcs.some((n) => n.id === id)) continue; const n = g.addNpc({ ...KTO[id], pos: [x, z, a], pose: 'mumble', drunk: true }, { x, z }); n.go = () => this.prebud(n, i); this.ludia.push(n); }
    if (this.s.svetlo && !g.flags.sireny_boj) this.ukaz(); if (g.flags.sireny_boj && !this.hotovo && g.cleared(SKUPINA)) this.boj();
  }
  ukaz() { const g = this.g; if (this.zeny.length) return; for (const [i, [x, z, a]] of [[...S.skala, 0], ...S.ostatne].entries()) { const n = g.addNpc({ ...KTO.sirena, id: i ? `sirena${i}` : 'sirena', silent: true, pose: i ? 'let' : 'sit', pos: [x, z, a] }, { x, z }); if (i) n.pose = 'sit'; n.pos.y = HLADINA + 0.62; n.rig.group.position.copy(n.pos); this.zeny.push(n); g.fx.burst(n.pos.clone().setY(n.pos.y + 0.6), '#a8f0e0', 18, { up: 3 }); } }
  prebud(n, i) { const g = this.g; if (this.s.budia.includes(i)) return; n.talking = true; g.audio.play('dodge'); g.fx.burst(n.pos.clone().setY(n.pos.y + 1.4), '#a8e0ff', 20, { up: 3 }); n.drunk = false; n.rig.group.rotation.set(0, n.yaw, 0); n.pose = null; g.dialogue.play(n.id, () => { n.talking = false; this.s.budia.push(i); n.silent = true; n.go = undefined; n.path = [[n.pos.x * 0.8, 6.5]]; n.speed = 1.6; n.rest = 0; if (this.krok === 1) g.audio.play('quest'); g.hud.quest(); g.save(); }, [S.zobudeni[i]]); }
  near(t) {
    if (!this.tu || this.stav !== 'active' || this.hotovo) return; const g = this.g, h = g.hero.pos, k = this.krok; if (k === 1 && g.veza.in && g.veza.vyska > g.veza.v.sp.top - 0.4) t(0.4, { label: S.svetlo, go: () => this.otoc() }); if (k === 2 && !g.fighting) { const d = Math.hypot(h.x - MOLO[0], h.z - MOLO[1]); if (d < 3.4) t(d * 0.4, { label: S.rec, go: () => this.rec() }); }
  }
  otoc() { const g = this.g; this.s.svetlo = true; g.audio.play('gate', null, 0.7); this.ukaz(); g.tell('bark', S.zasvietene); g.hud.quest(); g.save(); }
  rec() { const g = this.g, n = this.zeny[0]; if (n) n.talking = true; g.dialogue.play('sireny', () => { if (n) n.talking = false; if (g.flags.sireny_boj) this.boj(); else this.uzavri('mier'); }, S.rozhovor); }
  boj() { const g = this.g; for (const n of this.zeny) if (g.npcs.includes(n)) { g.fx.burst(n.pos.clone(), '#a8f0e0', 26, { up: 5 }); g.dropNpc(n); } this.zeny = []; g.spawnGroup(SKUPINA); for (const c of g.combat.chars) if (c.group === SKUPINA) { c.ai.awake = true; g.fx.burst(c.pos.clone().setY(c.pos.y + 1), '#a8f0e0', 26, { up: 5 }); } this.bezi = true; g.audio.play('bubble'); g.hud.quest(); g.save(); }
  uzavri(ako) { const g = this.g; this.bezi = false; g.hud.toast(S.koniec[ako][1], S.koniec[ako][0]); if (ako === 'mier') g.audio.play('bell', { x: MOLO[0], z: MOLO[1] }, 0.7, 0, 1.3); g.raise('sireny_hotovo'); g.save(); }
  tick() { if (this.tu && !this.oliver && this.g.flags.oliver_tu) this.prut(); if (this.bezi && this.g.cleared(SKUPINA)) this.uzavri('boj'); }
  popis(id) { return id === U && this.stav === 'active' ? S.kroky[this.krok] : null; }
  kamUlohy(q) { if (q.id !== U || this.stav !== 'active') return null; const k = this.krok; return k === 0 ? S.rybari.filter((_, i) => !this.s.budia.includes(i)).map(([x, z]) => [x, z]) : k === 1 ? [[MAJAK[0], -13.2]] : [MOLO]; }
  /** Kým sa úloha nedokončí, lúč majáka stojí na skalách. */
  mieri(m) { if (!this.s.svetlo || this.hotovo) return false; m.rotation.order = 'YXZ'; m.rotation.y = LUC; m.rotation.x = Math.atan2(m.position.y - HLADINA - 1, Math.hypot(SX - m.position.x, SZ - m.position.z)); return true; }

  // ---- Oliver loví ryby --------------------------------------------------------
  prut() {
    const g = this.g, n = g.npcs.find((x) => x.id === 'oliver'); if (!this.tu || !n || this.oliver) return; this.oliver = n; n.pose = 'lov'; const G = new THREE.Group(), drevo = new THREE.MeshStandardMaterial({ color: '#8a6a40', roughness: 0.7 }), kov = new THREE.MeshStandardMaterial({ color: '#b8a070', metalness: 0.7, roughness: 0.4 });
    const tyc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, -0.45], [0, 0, 0.6], [0, 0.04, 1.6], [0, -0.04, 2.6]].map((p) => new THREE.Vector3(...p))), 18, 0.016, 6), drevo), cievka = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12).rotateZ(Math.PI / 2), kov); cievka.position.set(0, -0.05, 0.12); G.add(tyc, cievka); G.rotation.x = -0.35; tyc.castShadow = true; g.scene.add(G); this.tyc = G; this.konec = new THREE.Object3D(); this.konec.position.set(0, -0.04, 2.6); G.add(this.konec);
    this.vlasec = new THREE.Group(); this.nit = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3)), new THREE.LineBasicMaterial({ color: '#e8f0f4', transparent: true, opacity: 0.55 })); this.nit.frustumCulled = false; this.vlasec.add(this.nit, G); g.scene.add(this.vlasec);
    this.plavak = new THREE.Group(); this.plavak.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 9), new THREE.MeshStandardMaterial({ color: '#d8442c', roughness: 0.4 })), new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6).translate(0, 0.1, 0), new THREE.MeshStandardMaterial({ color: '#f4efe0' }))); g.scene.add(this.plavak); this.dom = new THREE.Vector3(n.pos.x - 0.5, HLADINA, n.pos.z - 4.6);
    this.ryba = new THREE.Group(); const sup = new THREE.MeshStandardMaterial({ color: '#a8c4d0', metalness: 0.45, roughness: 0.3 }); this.ryba.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10).scale(0.42, 1.7, 0.8), sup), new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 4).scale(0.3, 1, 1).translate(0, -0.27, 0), sup)); this.ryba.visible = false; g.scene.add(this.ryba);
    const k = new Kit({ add() {} }, 94); k.cyl('wood', 0, 0, 0, 0.19, 0.23, 0.34, '#7a5a3a', 14); k.cyl('metal', 0, 0.26, 0, 0.225, 0.23, 0.03, '#6a6a70', 14); k.cyl('metal', 0, 0.29, 0, 0.2, 0.2, 0.02, '#5a8a9a', 14); const v = k.finish(this.plavak.parent); g.scene.remove(v); v.position.set(n.pos.x + 0.85, n.pos.y, n.pos.z + 0.2); this.vlasec.add(v); this.lov = 6;
  }
  /** Pokoj, záber, vytiahnutá ryba a nový hod. */
  view(dt) {
    const n = this.oliver, g = this.g; if (!n) return; const on = dist2(n.pos, g.hero.pos) < 60; this.vlasec.visible = this.plavak.visible = on; if (!on) { this.ryba.visible = false; return; } this.lov -= dt; const u = this.lov, t = g.time, P = this.plavak.position; n.pose = u < 1.7 ? 'zaber' : 'lov';
    const ruka = n.rig.b.handR; ruka.updateWorldMatrix(true, false); ruka.getWorldPosition(BOD); this.tyc.position.copy(BOD); this.tyc.rotation.set(-0.42 - (u < 1.7 ? 0.55 * Math.sin(Math.min(1, (1.7 - u) / 0.5) * 1.57) : 0) + Math.sin(t * 1.1) * 0.02, n.yaw, 0, 'YXZ'); this.konec.updateWorldMatrix(true, false); this.konec.getWorldPosition(SPICKA);
    if (u > 1.2) { P.copy(this.dom); P.y += Math.sin(t * 1.7) * 0.03 - (u < 2.4 ? Math.abs(Math.sin(t * 11)) * 0.16 : 0); if (u < 2.4 && !this.cak) { this.cak = true; g.audio.play('step_voda', this.dom, 0.9); g.fx.burst(this.dom.clone(), '#d8f0ff', 14, { up: 2.4 }); } } else { const k = Math.min(1, (1.2 - u) / 0.9); P.lerpVectors(this.dom, SPICKA, k * 0.55); P.y += Math.sin(k * Math.PI) * 0.8; this.ryba.visible = true; this.ryba.position.copy(P); this.ryba.position.y -= 0.42; this.ryba.rotation.set(Math.sin(t * 22) * 0.5, t * 3, 0); }
    const A = this.nit.geometry.attributes.position; for (let i = 0; i < 9; i++) { const k = i / 8; A.setXYZ(i, SPICKA.x + (P.x - SPICKA.x) * k, SPICKA.y + (P.y + 0.1 - SPICKA.y) * k - Math.sin(k * Math.PI) * (u < 2.4 ? 0.02 : 0.28), SPICKA.z + (P.z - SPICKA.z) * k); } A.needsUpdate = true; if (u <= -0.9) { this.lov = 11 + Math.random() * 8; this.cak = false; this.ryba.visible = false; }
  }
}
