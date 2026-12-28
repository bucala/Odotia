import * as THREE from 'three';

const U = 'n_uspavanka', P = 'n_palica', TAG = 'cencule', D = new THREE.Vector3(), TON = [1, 1.19, 1.5];
/** Dve úlohy Mrazivého kraja: cencúle, ktoré uspia Yetoslava, a čarodej Ubrantal zapadnutý v záveji. */
export class Mraz {
  constructor(game) { this.g = game; }
  get cfg() { return this.g.data.life.mraz; }
  stav(id) { return this.g.quests.side[id]?.state; }
  get visia() { return !!this.g.flags.cencule_visia; }
  /** Koľko cencúľov už hrdina má. Ostanú mu, aj keď Yetoslava nahnevá alebo z kraja odíde. */
  get ma() { const g = this.g; let n = 0; for (const [i, p] of g.data.zones.mraz.props.entries()) if (p.tag === TAG && g.usedProps[`mraz:${i}`]) n++; return n; }

  enter(id) {
    this.tu = id === 'mraz'; this.zvuk = 0; if (!this.tu) return; const g = this.g; this.nove = true; this.n = this.ma; this.u = g.npcs.find((x) => x.id === 'ubrantal'); this.dole = this.stav(P) === 'return' || this.stav(P) === 'done' ? 0 : 1; if (this.visia) { this.zaves(); this.snezka(); }
  }
  clear() { if (this.trs) { this.g.scene.remove(this.trs); this.trs.children[0].geometry.dispose(); this.trs.children[0].material.dispose(); this.trs = null; } this.u = null; this.tu = false; }
  bind(b) { b.on('prop:used', ({ prop }) => { if (prop.tag === TAG) { this.n = this.ma; this.pocitaj(); this.cinkni(prop); this.g.hud.quest(); this.g.save(); } else if (prop.tag === 'zavej') { this.g.audio.play('dopad', this.g.hero.pos, 1); this.g.fx.dust(D.set(prop.x, this.g.zoneMap.heightAt(prop.x, prop.z) + 0.5, prop.z), 1.4, 26, '#f4f8ff', { up: 2.4 }); } }); b.on('side:start', ({ quest }) => { if (quest.id === U) this.pocitaj(); }); }
  pocitaj() { const s = this.g.quests.side[U]; if (s?.state === 'active') s.n = this.n; }
  /** Snežka po uspávanke už nehovorí, že Yetoslav počíta vločky. */
  snezka() { const n = this.g.npcs.find((x) => x.id === 'snezka'); if (n) n.idle = 'snezka_spi'; }

  text(id) { const o = id === U && this.stav(U) === 'active' ? this.g.data.quests.side.find((q) => q.id === U).objective : null; return o ? (this.ma >= 3 ? o.text2 : o.text) : null; }
  /** Kam vedie úloha na mape: k zvyšným cencúľom, s tromi k brlohu. */
  kde(q) { if (q.id !== U || this.stav(U) !== 'active') return null; if (this.ma >= 3) return [this.cfg.zaves]; return this.g.data.zones.mraz.props.filter((p, i) => p.tag === TAG && !this.g.usedProps[`mraz:${i}`]).map((p) => p.pos); }
  ciel(q) { const L = this.kde(q); if (!L) return null; const h = this.g.hero.pos; let b = L[0]; for (const p of L) if (Math.hypot(p[0] - h.x, p[1] - h.z) < Math.hypot(b[0] - h.x, b[1] - h.z)) b = p; return { x: b[0], z: b[1], h: 2.5, beam: 1 }; }

  near(t) {
    const g = this.g; if (!this.tu || this.stav(U) !== 'active' || this.n < 3 || this.visia || g.yeti.angry || g.fighting) return; const [x, z] = this.cfg.zaves, d = Math.hypot(g.hero.pos.x - x, g.hero.pos.z - z);
    if (d < 3) t(d * 0.3, { label: 'Zavesiť cencúle', go: () => this.uspi() });
  }
  uspi() { const g = this.g; this.zaves(); g.fx.burst(this.trs.position.clone(), '#c8f0ff', 34, { up: 2 }); this.zvuk = 0; this.snezka(); g.raise('cencule_visia'); g.hud.quest(); g.save(); }
  /** Tri cencúle visia nad vchodom do brlohu. */
  zaves() {
    if (this.trs) return; const g = this.g, [x, z] = this.cfg.zaves, v = [], n = [], o = new THREE.Object3D(); for (const [i, h] of [1.15, 1.5, 0.95].entries()) { o.position.set((i - 1) * 0.55, -h / 2, 0); o.rotation.set(Math.PI, 0, 0); o.updateMatrix(); const c = new THREE.ConeGeometry(0.12, h, 10).toNonIndexed().applyMatrix4(o.matrix); v.push(...c.attributes.position.array); n.push(...c.attributes.normal.array); c.dispose(); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); this.trs = new THREE.Group(); this.trs.add(new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: '#d8f4ff', emissive: '#7ac8f0', emissiveIntensity: 0.9, roughness: 0.1 }))); this.trs.position.set(x, g.zoneMap.heightAt(x, z) + this.cfg.vyska, z); g.scene.add(this.trs);
  }
  cinkni(p, v = 0.5) { this.i = ((this.i ?? 0) + 1) % 3; this.g.audio.play('crystal', D.set(p.x, this.g.hero.pos.y + 1, p.z), v, 0, TON[this.i]); }

  tick(dt) {
    if (!this.tu) return; const g = this.g, H = g.hero.pos; if (this.nove) { this.nove = false; for (const p of g.props) if (p.tag === TAG && !p.used && g.usedProps[p.key]) p.use(true); this.pocitaj(); g.hud.quest(); } // predmety a postup oblasť pripraví až po tomto súbore
    if ((this.zvuk -= dt) > 0) return; this.zvuk = 1.7 + (this.i ?? 0) * 0.6;
    if (this.visia) { const p = this.trs?.position; if (p && Math.hypot(p.x - H.x, p.z - H.z) < 34) this.cinkni(p, 0.22); return; }
    if (this.stav(U) !== 'active') return; for (const p of g.props) if (p.tag === TAG && !p.used && Math.hypot(p.x - H.x, p.z - H.z) < 26) { this.cinkni(p); return; }
  }
  view(dt) {
    if (!this.tu) return; if (this.trs) this.trs.rotation.x = Math.sin(this.g.time * 1.1) * 0.05; const n = this.u; if (!n || this.dole === 0) return;
    if (this.stav(P) === 'return') this.dole = Math.max(0, this.dole - dt / 1.1); n.rig.group.position.y = n.pos.y - 1.06 * this.dole;
  }
}
