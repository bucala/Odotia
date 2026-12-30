import * as THREE from 'three';
import { MOODS } from './environment.js';
import { POCASIE, stav, tma } from '../world/cas.js';
import ZONY from '../data/zones.json' with { type: 'json' };
import { DAZD, MOKRO } from '../world/ziva.js';
import { clamp, damp } from '../core/math.js';

const HORE = new THREE.Vector3(0, 1, 0), ROZ = {}, naladu = (id) => (ROZ[id] ??= rozober(MOODS[id])), SVETIDLA = [new THREE.Vector3(...MOODS.night.sun).normalize(), new THREE.Vector3(...MOODS.night.disc).normalize()];
const farby = ['sunColor', 'top', 'mid', 'low', 'hemiA', 'hemiB', 'fog', 'cloudA', 'cloudB', 'mist'];
const SMER = new THREE.Vector3(MOODS.forest.sun[0], 0, MOODS.forest.sun[2]).normalize(), vyskaSlnka = (id) => { const [x, y, z] = MOODS[id].sun; return y / Math.hypot(x, z); }, nalada = (id) => ZONY[id].environment, PLNA = [0, 0.0001, 0.55];
const typ = (id) => (!POCASIE.kraje[id] ? '' : POCASIE.kraje[id].sneh ? 'sneh' : POCASIE.kraje[id].dazd ? 'dazd' : '');
/** Nálada rozobratá na čísla a farby, aby sa dve dali miešať bez vytvárania objektov. */
function rozober(m) { const C = (x) => new THREE.Color(x); return { sunColor: C(m.sunColor), top: C(m.sky[0]), mid: C(m.sky[1]), low: C(m.sky[2]), hemiA: C(m.hemi[0]), hemiB: C(m.hemi[1]), fog: C(m.fog[0]), cloudA: C(m.cloud[0]), cloudB: C(m.cloud[1]), mist: C(m.mist.color), sunI: m.sunI, hemiI: m.hemi[2], fogD: m.fog[1], cover: m.cover, exposure: m.exposure, env: m.env, rays: m.rays, mistD: m.mist.density, mistM: m.mist.max }; }
const cisla = ['sunI', 'hemiI', 'fogD', 'cover', 'exposure', 'env', 'rays', 'mistD', 'mistM'];
const BUDOVY = 1400, B = new THREE.Vector3(22, 13, 22), SIVA = new THREE.Color();

/** Dážď, búrka, sneh a striedanie dňa a noci. Zrážky sú jedna sieť, ktorú posúva karta; svetlo sa mieša z pripravených nálad. */
export class Pocasie {
  constructor(game) { this.g = game; this.dazd = this.sneh = this.mokro = this.oblak = 0; this.stav = 'jasno'; this.zvysok = 0; this.blesk = 0; this.hrom = []; this.dalsi = 6; this.kluc = -1; this.night = rozober(MOODS.night); this.mix = rozober(MOODS.dusk); this.mdir = new THREE.Vector3(...MOODS.night.sun).normalize(); this.mdisc = new THREE.Vector3(...MOODS.night.disc).normalize(); this.sieta(); }
  sieta() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(BUDOVY * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = 0;
    this.u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uB: { value: B }, uSneh: { value: 0 }, uA: { value: 0 }, uFar: { value: new THREE.Color() } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: `attribute vec4 aS; uniform float uT,uSneh; uniform vec3 uC,uB; varying vec2 vQ; varying float vF;
void main(){ vec3 v=mix(vec3(1.6,-17.-aS.w*5.,.7),vec3(.7+sin(uT*.8+aS.w*6.)*.05,-1.5-aS.w*.8,.3),uSneh); vec3 p=aS.xyz*uB+v*uT; p.xz+=uSneh*vec2(sin(uT*1.3+aS.w*40.),cos(uT*1.1+aS.w*31.))*.35; p=mod(p-uC,uB)-uB*vec3(.5,.35,.5); vec3 w=p+uC;
 vec3 up=normalize(v),d=normalize(w-cameraPosition),r=normalize(cross(up,d)); vec3 o=mix(r*position.x*.013+up*(position.y-.5)*(.5+aS.w*.3),(r*position.x+normalize(cross(d,r))*(position.y-.5))*(.035+aS.w*.035),uSneh);
 vQ=vec2(position.x*2.,position.y*2.-1.); float L=length(w-cameraPosition); vF=smoothstep(.5,2.,L)*(1.-smoothstep(8.,12.,length(p.xz))); gl_Position=projectionMatrix*viewMatrix*vec4(w+o,1.); }`,
      fragmentShader: `varying vec2 vQ; varying float vF; uniform float uSneh,uA; uniform vec3 uFar; void main(){ float a=mix((1.-abs(vQ.x))*(1.-vQ.y*vQ.y)*.42,smoothstep(1.,.35,length(vQ))*.9,uSneh)*vF*uA; if(a<.01) discard; gl_FragColor=vec4(uFar,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 12; 
  }
  /** Vonku je iba tam, kde to povedia údaje; v noci zlodeja a počas merania výkonu sa počasie nemení. */
  get vonku() { const g = this.g; return !!POCASIE.kraje[g.zone?.id] && !g.thief.night && !g.bench; }
  get noc() { return this.vonku ? tma(this.g.life.cas ?? 0) : 0; }
  clear() { if (this.g.ext.svet.pesi) return; this.hrom.length = 0; this.blesk = 0; MOKRO.value = DAZD.value = 0; this.mesh.visible = false; }
  enter(id) {
    const g = this.g; if (g.ext.svet.pesi) return; g.scene.add(this.mesh); this.kluc = -1; this.dazd = this.sneh = this.mokro = this.oblak = 0; if (!POCASIE.kraje[id]) { this.stav = 'jasno'; return; }
    if (Math.random() < POCASIE.prve && g.quests.step > 2) { this.zmen(stav(id, Math.random())); const s = this.stav; if (s !== 'jasno') { this.oblak = 1; this.dazd = s === 'sneh' ? 0 : 1; this.sneh = s === 'sneh' ? 1 : 0; this.mokro = this.dazd; } } else { this.stav = 'jasno'; this.zvysok = 60 + Math.random() * 120; } this.svetlo();
  }
  /** Prechod cez hranicu bez opony: dážď sa v mraze zmení na sneh a naopak, oblaky ostanú. Na samej hranici zrážky ustanú, takže výmenu nevidno. */
  prejdi(id) { const t = typ(id); if (this.stav !== 'jasno') this.stav = !t ? 'jasno' : t === 'dazd' && this.stav === 'burka' ? 'burka' : t; const v = Math.max(this.dazd, this.sneh); this.sneh = t === 'sneh' ? v : 0; this.dazd = t === 'dazd' ? v : 0; }
  zmen(s) { this.stav = s; const [a, b] = POCASIE.trva; this.zvysok = a + Math.random() * (b - a); this.dalsi = 5 + Math.random() * 8; }
  tick(dt) {
    const g = this.g; if (!this.vonku) return; g.life.cas = (g.life.cas ?? 0) + (g.dialogue.active ? 0 : dt); if ((this.zvysok -= dt) <= 0) this.zmen(stav(g.zone.id, Math.random()));
  }
  view(dt) {
    const von = this.vonku, g = this.g, s = von ? this.stav : 'jasno', mokre = s === 'dazd' || s === 'burka', k = 0.22; this.oblak = damp(this.oblak, s === 'jasno' ? 0 : s === 'burka' ? 1.25 : 1, k, dt); this.dazd = damp(this.dazd, mokre && this.oblak > 0.55 ? (s === 'burka' ? 1 : 0.72) : 0, 0.5, dt); this.sneh = damp(this.sneh, s === 'sneh' ? 1 : 0, 0.4, dt); this.mokro = damp(this.mokro, mokre ? 1 : 0, mokre ? 0.09 : 0.03, dt);
    const h = g.hero, dnu = !!g.homes.now || (g.zone.id === 'hrad' && (g.zoneMap.strop?.(h.pos) ?? 99) < 8) || !!g.veza.in; this.dnu = dnu; MOKRO.value = von ? this.mokro : 0; DAZD.value = von ? this.dazd : 0;
    const S = g.ext.svet, A = von && !dnu ? Math.max(this.dazd, this.sneh) * (S.tu && S.kam && typ(S.kam) !== typ(g.zone.id) ? Math.min(1, (0.5 - S.podiel) * 3.2) : 1) : 0, m = this.mesh; m.visible = A > 0.03; if (m.visible) { const u = this.u; u.uT.value += dt; u.uC.value.copy(g.camera.position); u.uSneh.value = this.sneh > this.dazd ? 1 : 0; u.uA.value = A; m.geometry.instanceCount = Math.round(BUDOVY * clamp(0.3 + (g.gfx?.particles ?? 1) * 0.7, 0.35, 1) * A); if (this.dazd > 0.3 && (this.cvrk = (this.cvrk ?? 0) - dt) <= 0) { this.cvrk = 0.05; for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, d = 1 + Math.random() * 8, x = h.pos.x + Math.cos(a) * d, z = h.pos.z + Math.sin(a) * d; g.fx.particle(x, g.zoneMap.heightAt(x, z) + 0.05, z, 0, 0.9, 0, '#b8c8d8', 0.05, 0.16, 6); } } }
    if (s === 'burka' && this.dazd > 0.5 && (this.dalsi -= dt) <= 0) { this.dalsi = 7 + Math.random() * 14; this.blysk(); }
    for (let i = this.hrom.length - 1; i >= 0; i--) if ((this.hrom[i].t -= dt) <= 0) { g.audio.play('hrom', null, this.hrom[i].v * (dnu ? 0.45 : 1)); this.hrom.splice(i, 1); }
    if (this.blesk > 0) this.blesk = Math.max(0, this.blesk - dt * 3.4); if (von) this.svetlo();
  }
  blysk() { const g = this.g, a = Math.random() * 6.28, d = 60 + Math.random() * 70, c = g.hero.pos; this.blesk = 1; const p = new THREE.Vector3(c.x + Math.cos(a) * d, 48, c.z + Math.sin(a) * d), q = p.clone().setY(2); q.x += Math.random() * 14 - 7; if (!this.dnu) g.fx.lightning(p, q, '#cfdcff'); this.hrom.push({ t: d / 70, v: clamp(1.25 - d / 180, 0.4, 1) }); }
  /** Svetlo, obloha a hmla podľa tmy a oblakov. Keď sa nič nemení, nepočíta sa nič. */
  svetlo() {
    const g = this.g, e = g.env, zak = g.zone.def.environment, N = this.noc * POCASIE.tma, O = clamp(this.oblak, 0, 1.25), F = this.blesk > 0 ? this.blesk * (g.look.tlmene ? 0.12 : 0.6 + 0.4 * Math.sin(this.blesk * 40)) : 0, S = g.ext.svet, pd = S.podiel, hm = S.opar, k = (Math.round(N * 250) * 1e6 + Math.round(O * 120) * 1e3 + Math.round(F * 60)) * 1e4 + Math.round(pd * 60) * 100 + Math.round(hm * 40); if (k === this.kluc && this.zak === zak && this.kam === S.kam) return; this.kluc = k; this.kam = S.kam;
    if (this.zak !== zak || S.zmena) { S.zmena = false; this.zak = zak; const d = MOODS[zak].disc, r = g.env.rot; this.base = rozober(MOODS[zak]); this.smer = SMER.clone().applyAxisAngle(HORE, -r); this.sdir = new THREE.Vector3(...MOODS[zak].sun).normalize(); this.sdisc = S.tu ? this.sdir : d ? new THREE.Vector3(...d).normalize() : this.sdir; this.mdir.copy(SVETIDLA[0]).applyAxisAngle(HORE, -r); this.mdisc.copy(SVETIDLA[1]).applyAxisAngle(HORE, -r); }
    // v otvorenom svete svieti jedno slnko: strana oblohy je spoločná, výšku, farby a hmlu mieša kraj so susedom
    let ps = zak === 'desert' ? 1 : 0; if (S.tu) { const kam = S.kam ? nalada(S.kam) : zak, a = naladu(zak), b = naladu(kam); for (const f of farby) this.base[f].copy(a[f]).lerp(b[f], pd); for (const c of cisla) this.base[c] = a[c] + (b[c] - a[c]) * pd; const x = MOODS[zak].kraj ?? PLNA, y = MOODS[kam].kraj ?? PLNA, u = e.u, va = vyskaSlnka(zak), vb = vyskaSlnka(kam); u.uSneh.value = x[0] + (y[0] - x[0]) * pd; u.uDial.value = x[1] + (y[1] - x[1]) * pd; u.uOpar.value = x[2] + (y[2] - x[2]) * pd; this.sdir.copy(this.smer).setY(va + (vb - va) * pd).normalize(); ps += ((kam === 'desert' ? 1 : 0) - ps) * pd; }
    const A = this.base, Z = this.night, M = this.mix; for (const f of farby) M[f].copy(A[f]).lerp(Z[f], N); for (const c of cisla) M[c] = A[c] + (Z[c] - A[c]) * N;
    // súmrak: slnko najprv zoslabne a zmení farbu, mesiac prevezme svetlo, až keď je slabé; vtedy sa smer tieňov vymení nenápadne
    const luna = this.noc > 0.5, slab = Math.abs(this.noc - 0.5) * 2, dusk = this.noc > 0 && this.noc < 1 ? 1 - slab : 0; M.sunI = (luna ? Z.sunI : A.sunI) * (0.12 + 0.88 * slab); M.sunColor.copy(luna ? Z.sunColor : A.sunColor); if (!luna) M.sunColor.lerp(SIVA.set('#ff8a4a'), dusk * 0.6); M.low.lerp(SIVA.set('#e8804a'), dusk * 0.45); M.cloudB.lerp(SIVA.set('#f09060'), dusk * 0.5); e.dir.copy(luna ? this.mdir : this.sdir); e.disc.copy(luna ? this.mdisc : this.sdisc);
    const o = Math.min(1, O), siv = (c, x, t) => { const l = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; SIVA.setRGB(l * 0.9, l * 0.98, l * 1.1).multiplyScalar(t); c.lerp(SIVA, x * o); }; for (const f of ['top', 'mid', 'low']) siv(M[f], 0.85, f === 'low' ? 0.5 : 0.8); siv(M.fog, 0.7, 0.8); siv(M.cloudA, 0.8, 0.75); siv(M.cloudB, 0.9, 0.5); siv(M.sunColor, 0.6, 1); siv(M.mist, 0.6, 0.85); M.sunI *= 1 - 0.68 * o; M.hemiI *= 1 - 0.12 * O; M.fogD *= (1 + 0.42 * O) * (1 + hm * 7); M.cover += (0.28 - M.cover) * o; M.rays *= 1 - o; M.env *= 1 - 0.3 * o; M.mistD *= 1 + 0.12 * o;
    M.hemiI += F * 3.2; M.exposure *= 1 + F * 0.25; if (ps > 0 && N > 0) { const n = N * ps; M.top.lerp(SIVA.set('#060d2c'), n * 0.7); M.mid.lerp(SIVA.set('#12265c'), n * 0.7); M.low.lerp(SIVA.set('#2a4a86'), n * 0.6); M.fog.lerp(SIVA.set('#1c3468'), n * 0.6); M.sunColor.lerp(SIVA.set('#5f8cff'), n); M.hemiA.lerp(SIVA.set('#2f5cf4'), n); M.hemiB.lerp(SIVA.set('#1c3190'), n); } if (F > 0) { M.top.lerp(SIVA.set('#c8d4ff'), F * 0.35); M.mid.lerp(SIVA, F * 0.4); } this.u.uFar.value.copy(M.fog).lerp(SIVA.set('#dfe8f4'), this.sneh > this.dazd ? 0.75 : 0.4).multiplyScalar(this.sneh > this.dazd ? 1.25 - N * 0.4 : 1); e.mixed(M); g.atmos.mixed(e.disc, M); e.u.uHv.value = ps * clamp(this.noc * 1.6 - 0.6, 0, 1); g.atmos.teplo(ps * (1 - this.noc));
  }
  zvuk(mix) { if (!this.vonku || this.dazd < 0.05) return; mix.dazd = this.dazd * (this.dnu ? 0.28 : 0.8); if (this.stav === 'burka') mix.vietor = Math.max(mix.vietor ?? 0, 0.4 * this.dazd); }
}
