import * as THREE from 'three';
import { FARBA, erb } from '../ui/Znaky.js';
import { typ } from '../quests/Ukazovatele.js';

const NAJVIAC = 14, DALEKO = 46, MEDZERA = 0.14;
/** Žiara nad cieľom: nízky mäkký závoj a pár stúpajúcich iskier. Smer a vzdialenosť ukazuje kvapka, preto žiara nesmie prekážať vo výhľade. */
export const ziara = () => new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.5, 2.6, 24, 1, true).translate(0, 1.3, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color('#ffc83d') } }, vertexShader: 'varying vec2 vU; varying vec3 vN,vV; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vU=uv; vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 uC; uniform float uT; varying vec2 vU; varying vec3 vN,vV; float h(float n){return fract(sin(n*91.7)*4375.5);} void main(){ float s=vU.x*16., n=floor(s), y=fract(uT*(.1+.09*h(n))+h(n+7.)), f=abs(dot(normalize(vN),normalize(vV))), up=1.-vU.y; float isk=smoothstep(.27,0.,length(vec2((fract(s)-.5)*.62,(vU.y-y)*8.)))*(1.-y)*smoothstep(0.,.12,y)*step(.4,h(n+3.)); float a=up*up*up*.6*f*f+isk*1.1*smoothstep(0.,.5,f); gl_FragColor=vec4(uC*a,a); }' }));
const kocka = new THREE.Box3(), roh = new THREE.Vector3();
/** Skutočný vrch modelu nad miestom, kde stojí. Zmeria sa raz, preto značka sedí tesne nad vrecom aj nad obrom. */
function vrch(o, group, y) { if (o._vrch !== undefined) return o._vrch; let m = -Infinity; group.updateMatrixWorld(true); group.traverse((e) => { if (!e.isMesh || !e.visible || !e.geometry) return; if (!e.geometry.boundingBox) e.geometry.computeBoundingBox(); m = Math.max(m, kocka.copy(e.geometry.boundingBox).applyMatrix4(e.matrixWorld).max.y); }); return (o._vrch = m > y ? Math.min(7, m - y) : 2); }
/** Značky úloh vo svete: erb nad postavou, súperom či predmetom, nízka žiara a tenký kruh na zemi pri cieli. */
export class Znacky {
  constructor(game) { this.g = game; this.tex = {}; this.L = Array.from({ length: NAJVIAC }, () => ({ o: null, y: 0, k: '' })); this.n = 0; this.t = 0; this.farba = new THREE.Color(); }
  textura(druh, znak) { const k = `${druh}:${znak}`; if (this.tex[k]) return this.tex[k]; const c = document.createElement('canvas'); c.width = c.height = 128; erb(c.getContext('2d'), 64, 62, 42, druh, znak); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (this.tex[k] = t); }
  priprav() {
    if (this.pool) return; const g = this.g; this.pool = this.L.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.visible = false; s.renderOrder = 5; g.scene.add(s); return s; });
    this.kruh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uC: { value: this.farba } }, vertexShader: 'varying vec2 vP; void main(){vP=position.xz/1.4; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec2 vP; void main(){ float d=length(vP), a=atan(vP.y,vP.x)+uT*.25, w=fract(uT*.35); float r=smoothstep(.045,0.,abs(d-.72))*(.75+.45*smoothstep(.2,.5,abs(fract(a*.63662)-.5)))+smoothstep(.05,0.,abs(d-(.72*w)))*w*(1.-w)*1.8+smoothstep(.7,0.,d)*.14; gl_FragColor=vec4(uC*r,r); }' })); this.kruh.visible = false; g.scene.add(this.kruh);
  }
  clear() { this.n = 0; if (this.pool) for (const s of this.pool) s.visible = false; if (this.kruh) this.kruh.visible = false; }
  daj(o, p, y, druh, znak) { if (this.n >= NAJVIAC) return; const h = this.g.hero.pos; if (Math.hypot(p.x - h.x, p.z - h.z) > DALEKO) return; const q = this.L[this.n++]; q.o = o; q.p = p; q.y = y; q.druh = druh; q.znak = znak; }
  /** Čo treba práve označiť. Stačí štyrikrát za sekundu. */
  zozbieraj() {
    const g = this.g, Q = g.quests, c = Q.current, tu = c?.zone === g.zone.id ? c : null; this.n = 0;
    for (const n of g.npcs) { if (!g.homes.sees(n)) continue; const y = 1.88 * (n.scale ?? 1) + MEDZERA; const o = tu?.objective; if (o?.type === 'talk' && o.npc === n.id) { this.daj(n, n.pos, y, 'hlavna', 'talk'); continue; } let s = null; for (const q of Q.data.side) { const t = Q.side[q.id]?.state; if ((t === 'return' && q.giver === n.id) || (t === 'active' && q.zone === g.zone.id && q.objective.type === 'talk' && q.objective.npc === n.id)) { s = typ(q, Q.side[q.id]); break; } } if (s) this.daj(n, n.pos, y, 'vedlajsia', s); else if (n.offer) this.daj(n, n.pos, y, 'ponuka', 'ponuka'); }
    if (tu) this.uloha(tu, 'hlavna'); for (const q of Q.data.side) if (q.zone === g.zone.id && Q.side[q.id]?.state === 'active') this.uloha(q, 'vedlajsia');
  }
  uloha(q, druh) {
    const g = this.g, o = q.objective; if (o.type === 'kill') { for (const c of g.combat.chars) if (c.active && c.team === 'enemy' && o.groups.includes(c.group)) this.daj(c, c.pos, this.nadSuperom(c), druh, c.def.boss ? 'boss' : 'kill'); }
    else if (o.type === 'collect' || o.type === 'interact') for (const p of g.props) if (p.tag === o.tag && !p.used) this.daj(p, p, (p.group ? vrch(p, p.group, p.group.position.y) : p.h ?? 1.2) + MEDZERA, druh, o.type);
  }
  /** Nad hlavou, u zraneného nad jeho pruhom zdravia. */
  nadSuperom(c) { const lift = (c.def.lift ?? 0) * 1.4, hlava = c.view && !lift ? vrch(c, c.view.group, c.pos.y) : c.height * 1.25 + lift; return Math.max(hlava, c.hp < c.maxHp ? c.height * 1.42 + lift + 0.08 : 0) + MEDZERA; }
  /** Výška tesne nad označeným cieľom, null ak pri ňom erb nie je. */
  nad(t) { for (let i = 0; i < this.n; i++) { const q = this.L[i]; if (Math.abs(q.p.x - t.x) < 0.3 && Math.abs(q.p.z - t.z) < 0.3) return q.y; } return null; }
  tick(dt) { if ((this.t -= dt) > 0) return; this.t = 0.25; this.zozbieraj(); }
  /** Erb má na obrazovke stále rovnakú veľkosť ako bublina pri texte úlohy (#q-znak), zblízka aj z diaľky. */
  view(dt) {
    const g = this.g; if (!g.hero || !g.zone) return; this.priprav(); const cas = g.time, ticho = g.dialogue.active || g.state !== 'play', map = g.zone.map, C = g.target, cam = g.camera, bod = (innerWidth > 760 ? 37 : 34) * 2 / (innerHeight * cam.projectionMatrix.elements[5]), kvapka = C && Math.hypot(C.x - g.hero.pos.x, C.z - g.hero.pos.z) >= 4;
    for (let i = 0; i < NAJVIAC; i++) { const s = this.pool[i], q = this.L[i]; if (i >= this.n || ticho || q.o.used || q.o.active === false || (kvapka && Math.abs(q.p.x - C.x) < 0.3 && Math.abs(q.p.z - C.z) < 0.3)) { s.visible = false; continue; } const k = `${q.druh}:${q.znak}`; if (s.k !== k) { s.k = k; s.material.map = this.textura(q.druh, q.znak); s.material.needsUpdate = true; } const p = q.p, y = p.y ?? map.heightAt(p.x, p.z); s.visible = true; const d = cam.position.distanceTo(roh.set(p.x, y + q.y, p.z)), v = bod * Math.max(0.3, -roh.applyMatrix4(cam.matrixWorldInverse).z); s.scale.setScalar(v); s.position.set(p.x, y + q.y + v * 0.42 + Math.sin(cas * 2.6 + i) * v * 0.06, p.z); s.material.opacity = Math.min(1, Math.max(0, (d - 1.6) / 1.4)); }
    const t = g.target, on = g.beam.visible; this.farba.set(FARBA[g.ukaz.druh] ?? FARBA.hlavna); g.beam.material.uniforms.uC.value.copy(this.farba); g.beam.material.uniforms.uT.value = cas; this.kruh.visible = on; if (on) { this.kruh.position.set(t.x, map.heightAt(t.x, t.z) + 0.14, t.z); this.kruh.material.uniforms.uT.value = cas; }
  }
}
