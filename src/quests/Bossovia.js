import * as THREE from 'three';
import { Kit } from '../world/kit.js';
import { Z } from './pokoj.js';

const L = Z.bossovia.lustre, P = Z.bossovia.peklo;
/** Čo v súbojoch robí samotná sieň: Smilenusa sa dá nalákať pod luster a okolo Bistuska sa pri každej fáze zmenší miesto. */
export class Bossovia {
  constructor(game) { this.g = game; this.lustre = []; this.B = new THREE.Vector3(); }
  bind(b) { b.on('boss:engaged', ({ char }) => { if (L.boss.includes(char.id)) this.zaves(char); if (char.id === P.boss) this.oblast(char); }); }
  clear() { for (const l of this.lustre) this.zmaz(l.k); this.lustre = []; if (this.kruh) { this.zmaz(this.kruh); this.kruh.material.dispose(); } this.kruh = this.kto = this.mag = null; }
  zmaz(o) { this.g.scene.remove(o); o.geometry?.dispose(); o.traverse?.((x) => x.geometry?.dispose()); }
  zaves(c) {
    if (this.lustre.length) return; const g = this.g; this.kto = c; for (const [i, [x, z]] of L.miesta.entries()) { const k = new Kit({ add() {} }, 97 + i); k.add('metal', new THREE.TorusGeometry(1.15, 0.07, 8, 30).rotateX(Math.PI / 2), 0, 0, 0, 0, 0, 0, '#c89a48'); k.add('metal', new THREE.TorusGeometry(0.6, 0.05, 8, 24).rotateX(Math.PI / 2), 0, 0.34, 0, 0, 0, 0, '#c89a48'); k.cyl('metal', 0, 0, 0, 0.04, 0.04, 9, '#5a5048', 6); for (let j = 0; j < 10; j++) { const a = j * 0.628; k.cyl('plaster', Math.sin(a) * 1.15, 0.05, Math.cos(a) * 1.15, 0.05, 0.05, 0.22, '#f0e4c8', 7); k.add('glow', new THREE.SphereGeometry(0.06, 7, 6).scale(1, 1.7, 1), Math.sin(a) * 1.15, 0.36, Math.cos(a) * 1.15, 0, 0, 0, '#ffb04a'); } const o = k.finish(g.scene); o.position.set(x, L.vyska, z); this.lustre.push({ k: o, x, z, t: 0, stav: 0 }); }
    this.rec = 5;
  }
  /** Oheň ide od kraja siene dovnútra. Pri prvej fáze stojí za stĺpmi, s každou ďalšou postúpi. */
  oblast(c) { this.mag = c; this.faza = 0; this.R = 0; }
  tick(dt) {
    const g = this.g; if (this.kto) this.luster(dt); const m = this.mag; if (!m) return; if (!m.active) { if (this.kruh) { this.zmaz(this.kruh); this.kruh = null; } this.mag = null; return; } const f = m.ai?.phase ?? 0;
    if (f > this.faza) { this.faza = f; if (f === 1) g.tell('bark', P.slovo); if (!this.kruh) { this.kruh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float t; void main(){ float a=u.x*150.; float n=.5+.25*sin(a+t*3.)+.16*sin(a*2.7-t*5.)+.1*sin(a*5.3+t*9.); float f=smoothstep(n,n*.25,u.y); gl_FragColor=vec4(mix(vec3(1.4,.3,.05),vec3(1.8,1.1,.35),f*(1.-u.y)),f*.75); }' })); g.scene.add(this.kruh); this.R = P.od + 1; } g.fx.shake(0.4); g.audio.play('quake', m.pos); }
    if (!this.kruh) return; const ciel = P.od - this.faza * P.krok; this.R += Math.max(-dt * 1.4, ciel - this.R); this.kruh.material.uniforms.t.value += dt; this.kruh.position.set(P.stred[0], g.zoneMap.heightAt(...P.stred), P.stred[1]); this.kruh.scale.set(this.R, 2.1, this.R); if ((this.krok = (this.krok ?? 0) - dt) > 0) return; this.krok = 0.8;
    for (const c of g.party) if (c.active && !c.immortal && Math.hypot(c.pos.x - P.stred[0], c.pos.z - P.stred[1]) > this.R - 0.4) g.combat.area(m, c.pos.clone(), 0.3, P.sila, { color: '#ff7a2c' });
  }
  luster(dt) {
    const g = this.g, c = this.kto; if (!c.active) { this.kto = null; return; } if (this.rec > 0 && (this.rec -= dt) <= 0) g.tell('bark', L.slovo);
    for (const l of this.lustre) {
      if (l.stav === 2) continue; if (l.stav === 0) { const pod = Math.hypot(c.pos.x - l.x, c.pos.z - l.z) < L.polomer * 0.8; l.t = pod && this.rec <= 0 ? l.t + dt : Math.max(0, l.t - dt); if (l.t > 0.35) { l.stav = 1; l.t = L.cas; this.B.set(l.x, g.zoneMap.heightAt(l.x, l.z), l.z); g.fx.telegraph(this.B.clone(), L.polomer, L.cas, '#ffb04a'); g.audio.play('chain', this.B, 1); } continue; }
      l.t -= dt; const u = l.t / L.cas; if (l.t > 0) { l.k.rotation.z = Math.sin(g.time * 26) * 0.05 * (1 - u); if (u < 0.28) l.k.position.y = L.vyska * (u / 0.28) ** 0.5 + 0.25; continue; } l.stav = 2; l.k.rotation.z = 0.12; l.k.position.y = this.zem(l) + 0.2; this.dopad(l, c);
    }
  }
  zem(l) { return this.g.zoneMap.heightAt(l.x, l.z); }
  dopad(l, c) {
    const g = this.g, p = this.B.set(l.x, this.zem(l), l.z).clone(); g.fx.smash(p, L.polomer, '#ffb04a'); g.fx.fire(p, L.polomer * 0.8, 40, '#ff9a4a', { up: 3, life: 0.9 }); g.fx.shake(0.6, p); g.audio.play('break', p); g.audio.play('boom', p, 0.7); l.k.children.forEach((m) => { m.visible = true; }); g.combat.area(c, p, L.polomer, L.sila, { knock: 6, color: '#ffb04a' });
    if (Math.hypot(c.pos.x - l.x, c.pos.z - l.z) < L.polomer) { const n = Math.min(c.hp - 1, c.maxHp * L.podiel); c.hp -= n; c.stunT = Math.max(c.stunT, L.omracenie); g.fx.text(c, `${Math.round(n)}`, 'crit'); g.raise('cin_luster'); g.tell('bark', L.zasah); }
  }
}
