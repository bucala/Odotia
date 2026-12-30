import * as THREE from 'three';
import { Kit } from './kit.js';
import { SVET, doSveta, jeZatvoreny, rotKraja } from './svet.js';
import { vyskaSveta } from './krajina.js';
import { odVenca, pata } from './veniec.js';
import { angDiff, clamp, rng } from '../core/math.js';

const hluche = { add: (c) => c, heightAt: () => 0 }, A = { x: 0, z: 0 }, Q = { x: 0, z: 0 }, P = new THREE.Vector3();
/** Ako dlho sa brána otvára. */
const ZVUK = { mreza: 'gate', pecat: 'gate', balvany: 'smash', burka: 'magic' }, CAS = { mreza: 2.6, pecat: 2.6, balvany: 2.2, burka: 5 };

function mreza(k, pecat) {
  for (let i = 0; i < 8; i++) { k.box('metal', -2.45 + i * 0.7, 0, 0, 0.13, 5.6, 0.13, '#4a4440'); k.add('metal', new THREE.ConeGeometry(0.11, 0.3, 6).rotateX(Math.PI), -2.45 + i * 0.7, -0.1, 0, 0, 0, 0, '#5a5450'); } for (let i = 0; i < 7; i++) k.box('metal', 0, 0.45 + i * 0.8, 0, 5.1, 0.12, 0.16, '#423c38');
  if (!pecat) return;
  // brvno, reťaze a kráľova pečať
  k.box('wood', 0, 1.35, -0.34, 5.3, 0.36, 0.26, '#6a4a30'); k.box('wood', 0, 2.75, -0.34, 5.3, 0.36, 0.26, '#6a4a30'); for (const s of [1, -1]) for (let i = 0; i < 13; i++) k.add('metal', new THREE.TorusGeometry(0.13, 0.035, 5, 10), s * (-2.2 + i * 0.37), 0.7 + i * 0.27, -0.5, 0, i % 2 ? 1.5 : 0, s * 0.95, '#7a7470');
  k.box('flag', 0, 1.55, -0.55, 1.15, 1.6, 0.03, '#e8d8b0'); for (let i = 0; i < 5; i++) k.box('flag', 0, 2.75 - i * 0.17, -0.57, 0.84 - (i === 4 ? 0.3 : 0), 0.045, 0.01, '#5a4030'); k.add('flag', new THREE.CylinderGeometry(0.24, 0.26, 0.09, 18).rotateX(Math.PI / 2), 0, 1.72, -0.6, 0, 0, 0, '#a01c1c'); k.add('flag', new THREE.TorusGeometry(0.15, 0.03, 6, 16), 0, 1.72, -0.66, 0, 0, 0, '#c84030');
}
function balvany(k) { const r = rng(5); for (const [x, z, s] of [[-2.6, 0.2, 2.1], [0.4, -0.5, 2.5], [3, 0.3, 2], [-0.9, 1.1, 1.3], [1.9, 1.2, 1.1], [-3.9, 1, 1.2], [4.4, 1, 1.3], [0.6, 0.2, 1.7]]) k.rock(x, x === 0.6 ? 2.3 : 0, z, s, { color: '#a8a098', flat: 1.25, solid: false }); for (let i = 0; i < 9; i++) k.rock(-4 + r() * 8, 0, 1.8 + r() * 1.3, 0.3 + r() * 0.4, { color: '#9a9288', solid: false }); }
/** Piesočná búrka: tri točiace sa závesy piesku. */
function burka(R) {
  const g = new THREE.Group(), u = { uT: { value: 0 }, uA: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying vec3 vW; varying float vL; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vL=length(w.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vU; varying vec3 vW; varying float vL; uniform float uT,uA; float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vec2(vU.x*36.,vU.y*5.); float a=nn(p*vec2(1.,1.)+vec2(uT*2.6,-uT*.3))*.55+nn(p*vec2(2.7,2.2)+vec2(uT*5.1,uT*.4))*.3+nn(p*vec2(8.,3.)+vec2(uT*11.,0.))*.15; float f=smoothstep(.3,.72,a)*smoothstep(1.,.45,vU.y)*smoothstep(1.5,6.,vL)*uA; vec3 c=mix(vec3(.50,.34,.17),vec3(.86,.66,.38),a*1.25-.1); gl_FragColor=vec4(c,f*.8);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  for (const [q, h] of [[1, 17], [0.72, 21], [0.42, 25]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(R * q * 1.12, R * q, h, 40, 1, true).translate(0, h / 2 - 2, 0), m); c.rotation.y = q * 9; c.renderOrder = 8; g.add(c); } g.userData.u = u; return g;
}

/** Štyri brány otvoreného sveta a vietor pri Skalnom venci. Zatvorený priechod drží `priechodKraja`, tu je to, čo hráč vidí a cíti. */
export class Brany {
  constructor(game, svet) { this.g = game; this.s = svet; this.L = []; this.t = 0; }
  get zapis() { return (this.g.life.svet ??= {}); }
  postav(kam) {
    this.L = SVET.spoje.flatMap((s) => [s.brana, s.brana2].filter(Boolean).map((b) => [s, b])).map(([s, b]) => {
      const [x, z] = b.pos; doSveta(b.kraj, x, z, A); if (b.druh === 'burka') { A.x = x; A.z = z; } const g = new THREE.Group(), X = A.x, Z = A.z, y = b.vyska ?? (b.kraj === 'mesto' ? 0 : vyskaSveta(X, Z)); g.position.set(X, y, Z); let telo;
      if (b.druh === 'burka') telo = burka(b.r); else { const k = new Kit(hluche, 3); if (b.druh === 'balvany') balvany(k); else mreza(k, b.druh === 'pecat'); telo = new THREE.Group(); k.finish(telo); if (b.yaw) g.rotation.y = b.yaw * Math.PI / 180; } g.add(telo); kam.add(g); g.updateMatrixWorld(true); return { s, b, g, telo, X, Z, k: 1 };
    });
  }
  zrus() { this.L = []; }
  /** Pri vstupe do kraja stoja brány hneď tak, ako hovorí príbeh. */
  enter() { const z = this.zapis; for (const o of this.L) o.k = jeZatvoreny(o.s) ? 1 : 0; const j = this.L.find((o) => o.b.druh === 'pecat'); if (!z.pecat) { z.pecat = 1; if (j && this.g.quests.step === 0 && this.g.zone.id === 'mesto') { j.k = -0.4; this.g.audio.play('gate'); } } this.view(0); }
  view(dt) {
    this.t += dt; for (const o of this.L) {
      const ma = jeZatvoreny(o.s) ? 1 : 0, c = CAS[o.b.druh]; if (o.k !== ma) { const pred = o.k; o.k = ma > o.k ? Math.min(1, o.k + dt / c) : Math.max(0, o.k - dt / c); if (!ma && pred === 1 && this.blizko(o, 45)) { const z = ZVUK[o.b.druh]; this.g.audio.play(z); }; }
      const k = clamp(o.k, 0, 1); o.g.visible = k > 0; if (!o.g.visible) continue; if (o.b.druh === 'burka') { const u = o.telo.userData.u; u.uT.value = this.t; u.uA.value = k; } else if (o.b.druh === 'balvany') { o.telo.position.y = (k - 1) * 5.5; o.telo.rotation.z = (1 - k) * 0.3; } else o.telo.position.y = (1 - k) * 5.4;
    }
  }
  blizko(o, d) { return Math.hypot(this.s.X - o.X, this.s.Z - o.Z) < d; }
  /** `W` je poloha hrdinu vo svete. */
  tick(dt, W) {
    const g = this.g, h = g.hero; if (!h.active || g.homes.now) return; for (const o of this.L) { if (o.k <= 0) continue; const d = Math.hypot(W.x - o.X, W.z - o.Z); if (o.b.druh === 'pecat' && d < 9) this.povedz('pecat'); if (o.b.druh === 'burka' && jeZatvoreny(o.s) && d < o.b.r) { this.povedz('burka'); this.odfukni(dt, W.x - o.X, W.z - o.Z, 1 - d / o.b.r, '#d8b478'); } }
    // k päte skál sa dá dôjsť iba pri mraze, v Gladiotii a na severe púšte
    const id = g.zone.id; if (id !== 'mraz' && id !== 'pust' && id !== 'gladiotia' && id !== 'bezmena') return; const v = odVenca(W.x, W.z); if (v < 10) this.povedz('veniec'); if (h.fly && v < 15) { let bd = 1e9; for (let s = 0; s < 2000; s += 12) { pata(s, Q); const e = Math.hypot(Q.x - W.x, Q.z - W.z); if (e < bd) { bd = e; A.x = Q.x; A.z = Q.z; } } this.odfukni(dt, W.x - A.x, W.z - A.z, 1 - v / 15, '#e4ecf4'); }
  }
  povedz(co) { const g = this.g; if (this.zapis['r_' + co] || g.fighting) return; this.zapis['r_' + co] = 1; g.bus.emit('svet:' + co, {}); }
  /** Vietor hrdinu jemne odtlačí a otočí smerom od prekážky. `X, Z` je smer vo svete. */
  odfukni(dt, X, Z, sila, farba) {
    const g = this.g, h = g.hero, id = g.zone.id, d = Math.hypot(X, Z) || 1, r = rotKraja(id), c = Math.cos(r), s = Math.sin(r), x = (X * c - Z * s) / d, z = (X * s + Z * c) / d, v = 15 * sila * sila + 2 * sila; h.pos.x += x * v * dt; h.pos.z += z * v * dt; g.zoneMap.resolve(h.pos, h.radius ?? 0.5, 'hero', h.fly ? h.pos.y : undefined); const u = Math.atan2(x, z);
    if (sila > 0.22) { h.yaw += angDiff(h.yaw, u) * (1 - Math.exp(-3.2 * sila * dt)); if (g.horse.on) g.horse.heading = h.yaw; g.camYaw += angDiff(g.camYaw, u) * (1 - Math.exp(-1.6 * sila * dt)); }
    if ((this.prach = (this.prach ?? 0) - dt) <= 0) { this.prach = 0.03; for (let i = 0; i < 2; i++) { const a = (Math.random() - 0.5) * 7, b = Math.random() * 3; P.set(h.pos.x - x * 4 + z * a, h.pos.y + b, h.pos.z - z * 4 - x * a); g.fx.particle(P.x, P.y, P.z, x * 11, 0.6, z * 11, farba, 0.09, 0.7, 0); } } if ((this.huci = (this.huci ?? 0) - dt) <= 0) { this.huci = 1.6; g.audio.play('dodge', h.pos); }
  }
}
