import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { wind } from './kit.js';
import { tube } from '../render/rig.js';
import { jazyk, plamen } from '../render/ohen.js';

const N2 = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} vec2 g2(vec2 p){float n=h2(p);return vec2(n,h2(p+n*7.1+1.3));}';
const FOG = ['#include <fog_pars_vertex>', '#include <fog_vertex>', '#include <fog_pars_fragment>', '#include <fog_fragment>'];
const mat = (o, vs, fs, un = {}) => new THREE.ShaderMaterial({ ...o, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: wind, ...un }, vertexShader: `${FOG[0]}\n${vs.replace('@', `vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition; ${'\n' + FOG[1] + '\n'}`)}`, fragmentShader: `uniform float uT; ${N2}\n${FOG[2]}\n${fs.replace('@', '\n' + FOG[3] + '\n')}` });

/** Spečená kôra popraskaná nad lávou: nepravidelné platne, v škárach žiara, ktorá dýcha a tečie k stredu. `ring` sú polomery vypálených kruhov, `c` stred a dosah žeravosti. */
export function trhliny(geo, { ring = [], c = [0, 0], R = 20, k = 1 } = {}) {
  const m = mat({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 'varying vec2 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xz; @ }', `varying vec2 vP; uniform vec4 uR; uniform vec3 uC;
   vec2 vor(vec2 x){ vec2 n=floor(x),f=fract(x),mg,mr; float md=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+g2(n+g)*.86-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;}} md=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(float(i),float(j)),r=g+g2(n+g)*.86-f; if(dot(mr-r,mr-r)>.0001) md=min(md,dot(.5*(mr+r),normalize(r-mr)));} return vec2(md,h2(n+mg)); }
   void main(){ vec2 w=vec2(n2(vP*.9),n2(vP*.9+31.))-.5,w2=vec2(n2(vP*3.4+7.),n2(vP*3.4+19.))-.5; vec2 v=vor(vP*.36+w*.55+w2*.13); float D=length(vP-uC.xy),far=n2(vP*.13+3.); float heat=clamp(1.15-D/uC.z,0.,1.)*.55+smoothstep(.34,.78,far)*.75; heat=clamp(heat*.86,0.,1.);
    float wd=.012+heat*.038+n2(vP*2.2)*.022*heat, d=v.x+(n2(vP*7.)-.5)*.022; float rg=9.; for(int i=0;i<4;i++) if(uR[i]>0.) rg=min(rg,abs(D-uR[i]+(n2(vP*2.3)-.5)*.34)); d=min(d,rg*.30+.004); float gl=1.-smoothstep(wd*.25,wd,d),halo=exp(-d*(24.-heat*8.))*heat;
    float flow=n2(vP*1.6+normalize(vP-uC.xy+.01)*uT*.35),beat=.8+.2*sin(uT*1.5-D*.45); vec3 c=mix(vec3(.45,.035,.008),vec3(.98,.26,.03),smoothstep(.1,.8,gl*(.5+flow*.7))); c=mix(c,vec3(1.3,.66,.13),smoothstep(.78,1.1,gl*(.45+flow*.75))*heat); c*=beat; float px=fwidth(d); gl*=min(1.,wd*.9/max(px,1e-4)); gl*=mix(1.,.55,smoothstep(.02,.09,px));
    float scorch=smoothstep(wd+.13,wd,d)*(1.-gl)*.72; float a=max(gl*smoothstep(.02,.16,heat+.1),max(scorch,halo*.36)); vec3 o=mix(mix(vec3(.012,.006,.005),vec3(.9,.16,.02),clamp(halo*.9,0.,1.)),c,gl); gl_FragColor=vec4(o,a); #include <tonemapping_fragment>
    #include <colorspace_fragment>
    @ }`.replace('gl_FragColor=vec4(o,a); #include', 'gl_FragColor=vec4(o,a);\n#include'), { uR: { value: new THREE.Vector4(...[0, 1, 2, 3].map((i) => ring[i] ?? 0)) }, uC: { value: new THREE.Vector3(c[0], c[1], R * k) } }); const q = new THREE.Mesh(geo, m); q.renderOrder = 1; return q;
}
/** Dym stúpajúci dookola: valec s valiacim sa šumom, zdola nasvietený lávou. */
export function dym(r, h, y, { dense = 0.6, open = 0, seg = 48 } = {}) {
  const m = mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide }, 'varying vec2 vU; void main(){ vU=uv; @ }', `varying vec2 vU; uniform vec3 uD; void main(){ float x=vU.x*uD.x,a=vU.x*6.28318; vec2 q=vec2(cos(a),sin(a))*uD.x*.16; float n=n2(vec2(q.x+q.y*.6,vU.y*3.2-uT*.11)*1.7+q.y)*.5+n2(vec2(q.x*2.1-q.y,vU.y*7.-uT*.21)*1.6+9.)*.32+n2(vec2(q.x*5.+q.y*4.,vU.y*15.-uT*.36)+5.)*.18; float al=smoothstep(.40,.78,n)*smoothstep(0.,.16,vU.y)*smoothstep(1.,.45,vU.y)*uD.y; vec3 c=mix(vec3(.50,.125,.03),vec3(.045,.032,.034),smoothstep(.02,.5,vU.y+n*.22)); gl_FragColor=vec4(c,al);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   @ }`, { uD: { value: new THREE.Vector3(r * 0.9, dense, 0) } }); const g = new THREE.CylinderGeometry(r * 1.06, r, h, seg, 1, true, open, Math.PI * 2 - open * 2), q = new THREE.Mesh(g, m); q.position.y = y + h / 2; q.renderOrder = 3; q.frustumCulled = false; q.userData.dym = true; return q;
}
/** Prúd lávy po stene: vypuklý, tmavá kôra sa na ňom trhá a steká. */
export function lavopad(w, h) {
  const g = new THREE.CylinderGeometry(w / 2, w * 0.62, h, 18, 1, true, -Math.PI / 2, Math.PI).scale(1, 1, 0.45);
  return new THREE.Mesh(g, mat({ transparent: true, side: THREE.DoubleSide }, 'varying vec2 vU; void main(){ vU=uv; @ }', `varying vec2 vU; void main(){ float y=vU.y*${(h / 4).toFixed(1)},x=vU.x*${(w / 1.5).toFixed(1)}; float s=n2(vec2(x*1.1+n2(vec2(x,y*.4))*.7,y*.55+uT*.62))*.55+n2(vec2(x*2.9,y*1.3+uT*1.05))*.3+n2(vec2(x*7.,y*3.+uT*1.7))*.15; float e=smoothstep(0.,.13,vU.x+s*.16-.07)*smoothstep(0.,.13,1.-vU.x+s*.16-.07); vec3 c=mix(vec3(.05,.013,.008),vec3(.72,.09,.012),smoothstep(.28,.44,s)); c=mix(c,vec3(1.3,.42,.045),smoothstep(.44,.6,s)); c=mix(c,vec3(1.5,.95,.25),smoothstep(.64,.8,s)); gl_FragColor=vec4(c*(.72+.5*smoothstep(.5,0.,vU.y)),e);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   @ }`));
}
/** Vytesaná tvár starého boha: prilba s hrebeňom, prázdne žeravé oči, otvorené ústa a brada zo zvislých pásov. Hľadí v smere +z, výška je asi 3·s. */
export function tvar(k, s = 1, { col = '#6e5a54', m = 'stone', mouth = 0.34 } = {}) {
  const B = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, c = col) => k.add(m, new THREE.BoxGeometry(w * s, h * s, d * s), x * s, y * s, z * s, rx, ry, rz, c, { ao: 0.25 }), G = (x, y, z, w, h, c = '#ff6a1c', d = 0.05) => k.add('glow', new THREE.BoxGeometry(w * s, h * s, d * s), x * s, y * s, z * s, 0, 0, 0, c, { vary: 0.15 });
  B(0, 1.55, 0, 2.1, 2.9, 0.5); B(0, 2.42, 0.3, 1.9, 0.34, 0.34); B(0, 2.72, 0.24, 1.6, 0.3, 0.3); B(0, 3.0, 0.2, 1.2, 0.3, 0.26); B(0, 2.72, 0.42, 0.3, 0.95, 0.2); B(0, 1.72, 0.42, 0.3, 0.8, 0.36, -0.14); B(0, 1.36, 0.5, 0.5, 0.2, 0.32);
  for (const e of [1, -1]) { B(e * 0.52, 2.16, 0.4, 0.78, 0.17, 0.4, 0, 0, e * 0.24); G(e * 0.5, 1.94, 0.265, 0.46, 0.17); B(e * 0.5, 1.8, 0.34, 0.6, 0.12, 0.22, 0, 0, -e * 0.1); B(e * 0.66, 1.42, 0.3, 0.46, 0.5, 0.34, 0, e * 0.3, e * 0.16); B(e * 1.12, 1.6, 0.08, 0.28, 1.9, 0.5); B(e * 1.12, 2.62, 0.08, 0.36, 0.2, 0.6); B(e * 1.12, 0.62, 0.08, 0.36, 0.2, 0.6); for (let i = 0; i < 4; i++) G(e * 1.12, 0.95 + i * 0.4, 0.34, i % 2 ? 0.16 : 0.07, i % 2 ? 0.05 : 0.2, '#d8481a', 0.02); }
  G(0, 1.02, 0.262, 0.74, mouth, '#ff8a2a'); B(0, 1.02 + mouth / 2 + 0.07, 0.36, 0.95, 0.13, 0.26); B(0, 1.02 - mouth / 2 - 0.06, 0.38, 0.86, 0.12, 0.28); for (let i = 0; i < 6; i++) B(-0.31 + i * 0.124, 1.02 + mouth / 2 - 0.04, 0.33, 0.07, 0.13, 0.1); for (let i = 0; i < 7; i++) { const q = 1 - Math.abs(i - 3) * 0.13; B(-0.63 + i * 0.21, 0.72 - q * 0.42, 0.34, 0.16, 0.84 * q, 0.24 + (i % 2) * 0.07, 0.06); }
}
/** Stĺp priepasti: stupne, vytesaná tvár, pás rún a ohnisko na vrchu. Plamene pridá do `fire`. */
export function stlp(k, x, z, yaw, h, fire, r) {
  k.at(x, 0, z, yaw, () => {
    const c = '#6a5650'; k.box('basalt', 0, -5, -0.2, 3.6, 5.2, 3.6, '#5a4a48'); k.box('stone', 0, 0.2, 0, 3.2, 0.5, 3.2, c); k.box('stone', 0, 0.7, 0, 2.7, 0.4, 2.7, c); k.box('stone', 0, 1.1, -0.25, 2.1, h - 2, 1.9, c, 0, { ao: 0.4 }); for (const s of [1, -1]) for (const q of [1, -1]) k.box('stone', s * 1.05, 1.1, -0.25 + q * 0.95, 0.36, h - 2, 0.36, '#54443f', 0.785);
    k.at(0, 1.25, 0.62, 0, () => tvar(k, 0.98, { col: '#78625a' })); for (let i = 0; i < 9; i++) k.box('glow', (i % 2 ? 0.16 : -0.14) + (r() - 0.5) * 0.2, 4.7 + i * (h - 6.6) / 9, 0.71, 0.1 + r() * 0.42, 0.055 + (i % 3 === 0) * 0.2, 0.03, '#e0521a', 0, { vary: 0.2 });
    k.box('stone', 0, h - 0.9, -0.2, 2.8, 0.45, 2.6, c); k.box('stone', 0, h - 0.45, -0.2, 3.3, 0.5, 3.1, '#5c4a45'); k.cyl('metal', 0, h + 0.05, -0.2, 0.7, 1.25, 0.6, '#3a2c28', 16); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.add('basalt', tube([[Math.sin(a) * 1.15, 0, Math.cos(a) * 1.15], [Math.sin(a) * 1.6, 0.6, Math.cos(a) * 1.6], [Math.sin(a) * 1.35, 1.4, Math.cos(a) * 1.35]], 0.14, 10, 6, 0.9), 0, h + 0.3, -0.2, 0, 0, 0, '#2c201e'); }
    const [X, Z] = k.world(0, -0.2); for (let i = 0; i < 15; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.85; fire.push(jazyk([X + Math.cos(a) * q, h + 0.45, Z + Math.sin(a) * q], [Math.cos(a) * -0.16, 1, Math.sin(a) * -0.16], 1.3 + (1 - q) * 1.9 + r() * 0.5, 0.3 + r() * 0.1, r())); }
    k.solidBox(0, 0, 1.6, 1.6, 6);
  });
}
/** Ohniská spojené do jednej siete. */
export function ohniska(list) { const m = new THREE.Mesh(mergeGeometries(list), plamen(6)); m.castShadow = false; return m; }
