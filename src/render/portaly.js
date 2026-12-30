import * as THREE from 'three';
import DATA from '../data/portaly.json' with { type: 'json' };
import { Kit } from '../world/kit.js';

/** Tvary víru v poradí, v akom ich pozná shader. */
const TVARY = ['hviezdy', 'slnko', 'hlbina', 'trhlina'], SIRKA = 1.4, STRED = 2.3, OKRAJ = 1.1, BIELA = new THREE.Color('#ffffff'), hluche = { add: (c) => c, heightAt: () => 0 };
const SUM = 'float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);} float ff(vec2 p){return nn(p)*.55+nn(p*2.1+7.)*.3+nn(p*4.3+19.)*.15;}';
const VS = 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const KONIEC = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const FS = `varying vec2 vP; uniform float uT,uF,uL,uJ,uS; uniform vec2 uO; uniform vec3 uA,uB,uC,uD,uZ; ${SUM}
float us(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
/* kruh vymyslených run: dve tenké kružnice a medzi nimi znaky z pár ťahov */
float runy(vec2 q,float r,float R,float w,float n,float rot){ float h=(r-R)/w,px=fwidth(r)/w; if(abs(h)>1.6) return 0.; float o=smoothstep(.13+px,.03,abs(abs(h)-1.25)); if(abs(h)>1.) return o;
 float a=(atan(q.y,q.x)+rot)/6.2831853*n,i=mod(floor(a),n),s=hh(vec2(i,n)),k=hh(vec2(n,i+3.)); vec2 u=vec2((fract(a)-.5)*6.2831853*R/n/w,h); float x=s<.5?-.32:0.,d=us(u,vec2(x,-.7),vec2(x,.7));
 d=min(d,k<.35?us(u,vec2(x,.65),vec2(.42,.1)):k<.7?us(u,vec2(x,.1),vec2(.42,.65)):us(u,vec2(-.4,.35),vec2(.4,-.2))); d=min(d,s<.3?us(u,vec2(x,-.1),vec2(.42,-.6)):s<.65?us(u,vec2(.42,-.65),vec2(.42,.1)):us(u,vec2(-.38,-.65),vec2(.38,-.65))); return max(o,smoothstep(.16+px,.06,d)); }
void main(){ vec2 p=vP,q=p-vec2(0.,uO.y-.35); float sd=p.y>uO.y?length(p-vec2(0.,uO.y))-uO.x:abs(p.x)-uO.x; float r=length(q)+1e-4,l=log(r); vec3 c=vec3(0.); float a=0.;
 if(sd<0.){ a=1.; float al=atan(q.y,q.x);
  if(uS<2.5){ float sl=step(.5,uS)*step(uS,1.5),s=al+l*(sl>.5?1.5:2.)+uT*(sl>.5?-.55:.5); vec2 v=vec2(cos(s),sin(s)); float A=ff(v*2.3+vec2(l*.5+4.,uT*.07)),B=uL>.5?ff(v*5.6+vec2(9.,l*1.1-uT*.12)):A,C=nn(v*1.7+vec2(21.,l*.4)); float pr=smoothstep(.3,.62,A),vl=smoothstep(.46,.72,B); vec3 t=mix(uB,uD,smoothstep(.38,.62,C));
   c=mix(uA,t*.8,pr*.85)+mix(t,uC,.3)*vl*(.45+pr)*1.05; if(sl>.5){ c*=smoothstep(2.6,.6,r)*.75+.45; c+=uC*(exp(-r*5.5)*2.6+exp(-r*2.4)*.25); } else { c*=smoothstep(.16,.78,r); c+=mix(uB,uC,.4)*exp(-abs(r-.62)*3.5)*vl*.7; } c*=mix(1.,.55,smoothstep(1.15,1.5,r));
   vec2 h=p*7.,i=floor(h); float z=hh(i+3.); c+=uC*smoothstep(.16,.0,length(fract(h)-.5-(vec2(hh(i),hh(i+9.))-.5)*.6))*step(.86,z)*(.5+.5*sin(uT*2.+z*90.))*1.2;
   float R=min(1.16,uO.x-.2); c+=(uC*.5+uB*.7)*runy(q,r,R,.105,40.,uT*.07)*1.3; if(uS>1.5) c+=(uC*.25+uB)*runy(q,r,R+.38,.11,48.,-uT*.05)*1.2;
  } else { vec2 v=q/r; float n=ff(v*2.6+vec2(3.,uT*.05)),m=ff(v*8.+vec2(11.,uT*.09)),e=length(q*vec2(.98,.62)),t=e-(.5+(n-.5)*.5+(m-.5)*.36+.2*pow(abs(cos(al*4.)),4.)+.34*pow(abs(v.y),16.)); float g=ff(v*4.+vec2(l*1.6-uT*.25,2.));
   c=mix(uA*.25,mix(uA,mix(uB,uD,smoothstep(.35,.65,g)),.04+smoothstep(.35,.8,g)*.6),smoothstep(-.02,.1,t)); c+=((uB*1.5+uC*.55)*exp(-abs(t)*13.)+uB*exp(-max(t,0.)*5.)*.6)*smoothstep(-.015,.01,t); float zz=al*2.5+(nn(vec2(r*3.,floor(uT*5.)))-.5)*.75+(nn(vec2(r*11.,floor(uT*5.)))-.5)*.3/(.4+r),bl=smoothstep(.05,.0,abs(sin(zz))*r/2.5)*smoothstep(-.12,.12,t); c+=(uC*1.4+uB)*bl*(.35+.65*nn(vec2(uT*5.,floor(zz/3.1416))))*uJ; }
  c+=(uB*1.1+uC*.1)*exp(sd*7.)+(uC*.5+uB*.5)*exp(sd*26.)*1.1; }
 else { float o=smoothstep(${OKRAJ.toFixed(1)},.15,sd)*smoothstep(-.05,.3,p.y); c=(uB*.5)*exp(-sd*5.)*.8; 
  if(uL>.5){ if(uS<.5||uS>1.5){ float k=floor(uT*6.); vec2 b=p*1.9+vec2(k*3.7,k*1.3); float v=abs(ff(b)-.5),mk=smoothstep(.55,.72,nn(p*.75+vec2(floor(uT*2.3)*5.1,2.))); c+=(uZ*.7+uC*.8)*(smoothstep(.02,.0,v)*1.6+smoothstep(.09,.0,v)*.25)*mk*o*uJ; }
   vec2 h=vec2(p.x*3.4+sin(p.y*2.+uT)*.3,p.y*3.4-uT*.8),i=floor(h); float z=hh(i+5.); c+=(uZ+uC*.3)*smoothstep(.13,.0,length(fract(h)-.5-(vec2(hh(i+1.),hh(i+8.))-.5)*.7))*step(.82,z)*o*(.6+.4*sin(uT*5.+z*60.))*1.5; } }
 gl_FragColor=vec4(c*uF,a*uF);${KONIEC}`;
const FZ = `varying vec2 vP; uniform float uT,uF,uL; uniform vec3 uB,uC,uZ; ${SUM}
void main(){ float r=length(vP*vec2(.8,1.15)),al=atan(vP.y,vP.x); vec2 v=vP/(r+.001); float n=ff(v*1.8+vec2(r*1.4-uT*.25,uT*.06)),w=pow(.5+.5*sin(r*8.5-uT*1.7+n*5.),7.),k=smoothstep(2.35,.5,r); vec3 c=mix(uB,uZ,smoothstep(.7,1.9,r))*(w*.85+n*n*.7)*k+uC*(w*n*.5*k+exp(-r*2.6)*.4); gl_FragColor=vec4(c*uF*.75,0.);${KONIEC}`;
const kreslo = (fs, u, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o });

/** Kamenný oblúk z kvádrov a klenákov okolo otvoru. */
function ram(hw, cy, [mat, zaklad]) {
  const farba = `#${new THREE.Color(zaklad).lerp(BIELA, 0.35).getHexString()}`, k = new Kit(hluche, 61), g = new THREE.Group(), T = 0.46, D = 0.62, tma = `#${new THREE.Color(farba).multiplyScalar(0.8).getHexString()}`; for (const s of [1, -1]) { k.box(mat, s * (hw + T / 2 + 0.02), -0.5, 0, T + 0.24, 0.72, D + 0.2, tma, 0, { ao: 0.3 }); for (let i = 0, y = 0.22; y < cy - 0.05; i++) { const h = Math.min(cy - y, [0.52, 0.44, 0.6][i % 3]); k.box(mat, s * (hw + T / 2 + (i % 2) * 0.03), y, 0, T + (i % 2) * 0.06, h - 0.018, D - (i % 2) * 0.05, i % 2 ? farba : tma, 0, { ao: 0.12 }); y += h; } }
  const N = 11; for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * Math.PI, klin = (b) => { const q = b.attributes.position; for (let j = 0; j < q.count; j++) if (q.getX(j) > 0) q.setY(j, q.getY(j) * (1 + T / hw)); return b; }, stred = i === (N - 1) / 2, R = hw + (stred ? 0.32 : T / 2); k.add(mat, klin(new THREE.BoxGeometry(stred ? 0.72 : T, (hw * Math.PI) / N - 0.015, stred ? D + 0.16 : D - (i % 2) * 0.05)), Math.cos(a) * R, cy + Math.sin(a) * R, 0, 0, 0, a, i % 2 ? tma : farba); }
  k.finish(g); return g;
}
/** Kamienky, ktoré visia pri trhline. */
const KUSY = [[-1.5, 0.9, 0.5, 0.13], [-1.25, 0.45, 0.8, 0.09], [1.5, 1.2, 0.45, 0.16], [1.7, 0.6, 0.6, 0.1], [0.9, 0.35, 0.9, 0.07], [-1.75, 1.7, 0.4, 0.08], [1.3, 2.1, 0.5, 0.07]];

/** Prechod do inej oblasti. Vír má tvar a farbu podľa cieľa; iskry, kruhy na zemi a kameň oblúka podľa miesta, kde stojí. `g` je hra, `d` údaje prechodu, `z` oblasť. */
export function portal(g, d, z, odkial, volny = false) {
  const P = DATA.podoby[d.to] ?? DATA.podoby.hrad, O = DATA.podoby[odkial] ?? P, vlastny = DATA.obluk[d.id], [hw, cy] = vlastny ?? [SIRKA, STRED], f = P.farby.map((c) => ({ value: new THREE.Color(c) }));
  const u = { uT: { value: 0 }, uF: { value: 1 }, uL: { value: 1 }, uJ: { value: 1 }, uS: { value: TVARY.indexOf(P.tvar) }, uO: { value: new THREE.Vector2(hw, cy) }, uA: f[0], uB: f[1], uC: f[2], uD: f[3], uZ: { value: new THREE.Color(O.farby[1]) } }, v = cy + hw + OKRAJ;
  const y0 = z.map.heightAt(...d.pos), m = new THREE.Mesh(new THREE.PlaneGeometry((hw + OKRAJ) * 2, v).translate(0, v / 2, 0), kreslo(FS, u)); m.position.set(d.pos[0], y0, d.pos[1]); m.rotation.y = ((d.yaw ?? 0) * Math.PI) / 180; m.visible = false; m.renderOrder = 2;
  if (d.lod || d.plain || volny) { m.material.visible = false; return m; } // loďka, obyčajné dvere a voľné cesty otvoreného sveta kúzlo nemajú
  // kruhy svetla kopírujú zem
  const zem = new THREE.PlaneGeometry(5.6, 4.2, 14, 10), p = zem.attributes.position, s = Math.sin(m.rotation.y), c = Math.cos(m.rotation.y); for (let i = 0; i < p.count; i++) { const x = p.getX(i), q = p.getY(i); p.setZ(i, z.map.heightAt(d.pos[0] + x * c + q * s, d.pos[1] - x * s + q * c) - y0 + 0.05); }
  const kruh = new THREE.Mesh(zem, kreslo(FZ, u, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); kruh.rotation.x = Math.PI / 2; kruh.scale.z = -1; kruh.renderOrder = 1; m.add(kruh); if (!vlastny) m.add(ram(hw, cy, O.kamen));
  const kusy = []; if (P.tvar === 'trhlina') { const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(O.kamen[1]).multiplyScalar(0.45), roughness: 0.95 }), geo = new THREE.DodecahedronGeometry(1, 0); for (const [x, y, q, r] of KUSY) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, q); o.scale.set(r, r * 0.7, r * 0.85); o.userData.y = y; m.add(o); kusy.push(o); } }
  const L = { pos: new THREE.Vector3(d.pos[0], y0 + 1.7, d.pos[1]), color: P.farby[1], power: 1.5, flame: false, off: true }; z.lights.push(L);
  m.onBeforeRender = (_r, _s, k) => { u.uL.value = g.gfx.detail > 0 ? 1 : 0; u.uJ.value = g.fx.jas; L.off = false; const t = u.uT.value, n = Math.sign((k.position.x - d.pos[0]) * s + (k.position.z - d.pos[1]) * c) || 1; L.pos.x = d.pos[0] + s * n * 1.3; L.pos.z = d.pos[1] + c * n * 1.3; for (let i = 0; i < kusy.length; i++) { const o = kusy[i]; o.position.y = o.userData.y + Math.sin(t * 0.9 + i * 1.7) * 0.12; o.rotation.set(t * 0.3 + i, t * 0.22 + i * 2, 0); } };
  return m;
}
/** Uvoľní všetko, čo prechod nakreslil. */
export function zrus(m) { m.traverse((o) => { o.geometry?.dispose(); if (o.material?.isShaderMaterial) o.material.dispose(); }); }
