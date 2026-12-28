import * as THREE from 'three';
import { FARBA, erb } from '../ui/Znaky.js';
import { typ } from '../quests/Ukazovatele.js';

const NAJVIAC = 14, DALEKO = 46;
/** Značky úloh vo svete: erb nad postavou, súperom či predmetom, svetelný stĺp a pulzujúci kruh na zemi pri cieli. */
export class Znacky {
  constructor(game) { this.g = game; this.tex = {}; this.L = Array.from({ length: NAJVIAC }, () => ({ o: null, y: 0, s: 1, k: '' })); this.n = 0; this.t = 0; this.farba = new THREE.Color(); }
  textura(druh, znak) { const k = `${druh}:${znak}`; if (this.tex[k]) return this.tex[k]; const c = document.createElement('canvas'); c.width = c.height = 128; erb(c.getContext('2d'), 64, 62, 42, druh, znak); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (this.tex[k] = t); }
  priprav() {
    if (this.pool) return; const g = this.g; this.pool = this.L.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.visible = false; s.renderOrder = 5; g.scene.add(s); return s; });
    this.kruh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: this.farba } }, vertexShader: 'varying vec2 vP; void main(){vP=position.xz/2.8; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec2 vP; void main(){ float d=length(vP), a=atan(vP.y,vP.x)+uT*.5, w=fract(uT*.55); float r=smoothstep(.06,0.,abs(d-.55))*(.55+.45*step(.35,fract(a*1.9099))); r+=smoothstep(.09,0.,abs(d-(.3+w*.65)))*(1.-w)*.7; r+=smoothstep(.5,0.,d)*.12; gl_FragColor=vec4(uC*r,r); }' })); this.kruh.visible = false; g.scene.add(this.kruh);
  }
  clear() { this.n = 0; if (this.pool) for (const s of this.pool) s.visible = false; if (this.kruh) this.kruh.visible = false; }
  daj(o, p, y, s, druh, znak) { if (this.n >= NAJVIAC) return; const h = this.g.hero.pos; if (Math.hypot(p.x - h.x, p.z - h.z) > DALEKO) return; const q = this.L[this.n++]; q.o = o; q.p = p; q.y = y; q.s = s; q.druh = druh; q.znak = znak; }
  /** Čo treba práve označiť. Stačí štyrikrát za sekundu. */
  zozbieraj() {
    const g = this.g, Q = g.quests, c = Q.current, tu = c?.zone === g.zone.id ? c : null; this.n = 0;
    for (const n of g.npcs) { if (!g.homes.sees(n)) continue; const y = 2.32 * (n.scale ?? 1) + (n.scale ? 0.35 : 0); const o = tu?.objective; if (o?.type === 'talk' && o.npc === n.id) { this.daj(n, n.pos, y, 0.8, 'hlavna', 'talk'); continue; } let s = null; for (const q of Q.data.side) { const t = Q.side[q.id]?.state; if ((t === 'return' && q.giver === n.id) || (t === 'active' && q.zone === g.zone.id && q.objective.type === 'talk' && q.objective.npc === n.id)) { s = typ(q, Q.side[q.id]); break; } } if (s) this.daj(n, n.pos, y, 0.7, 'vedlajsia', s); else if (n.offer) this.daj(n, n.pos, y, 0.66, 'ponuka', 'ponuka'); }
    if (tu) this.uloha(tu, 'hlavna'); for (const q of Q.data.side) if (q.zone === g.zone.id && Q.side[q.id]?.state === 'active') this.uloha(q, 'vedlajsia');
  }
  uloha(q, druh) {
    const g = this.g, o = q.objective; if (o.type === 'kill') { for (const c of g.combat.chars) if (c.active && c.team === 'enemy' && o.groups.includes(c.group)) this.daj(c, c.pos, c.height * 1.32 + 0.55, 0.42, druh, c.def.boss ? 'boss' : 'kill'); }
    else if (o.type === 'collect' || o.type === 'interact') for (const p of g.props) if (p.tag === o.tag && !p.used) this.daj(p, p, (p.h ?? 1.2) + 0.7, 0.52, druh, o.type);
  }
  tick(dt) { if ((this.t -= dt) > 0) return; this.t = 0.25; this.zozbieraj(); }
  view(dt) {
    const g = this.g; if (!g.hero || !g.zone) return; this.priprav(); const cas = g.time, ticho = g.dialogue.active || g.state !== 'play', map = g.zone.map;
    for (let i = 0; i < NAJVIAC; i++) { const s = this.pool[i], q = this.L[i]; if (i >= this.n || ticho || q.o.used || q.o.active === false) { s.visible = false; continue; } const k = `${q.druh}:${q.znak}`; if (s.k !== k) { s.k = k; s.material.map = this.textura(q.druh, q.znak); s.material.needsUpdate = true; } const p = q.p, y = p.y ?? map.heightAt(p.x, p.z); s.visible = true; s.position.set(p.x, y + q.y + Math.sin(cas * 2.6 + i) * 0.05, p.z); const d = g.camera.position.distanceTo(s.position); s.scale.setScalar(q.s * Math.min(2.4, Math.max(1, d / 13))); s.material.opacity = Math.min(1, Math.max(0, (d - 1.6) / 1.4)); }
    const t = g.target, on = g.beam.visible; this.farba.set(FARBA[g.ukaz.druh] ?? FARBA.hlavna); g.beam.material.uniforms.uC.value.copy(this.farba); this.kruh.visible = on; if (on) { this.kruh.position.set(t.x, map.heightAt(t.x, t.z) + 0.14, t.z); this.kruh.material.uniforms.uT.value = cas; }
  }
}
