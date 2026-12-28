import * as THREE from 'three';
import { wind } from '../world/kit.js';

const NOISE = 'float h3(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}';
const own = (extra) => ({ uFlash: { value: new THREE.Color(0, 0, 0) }, uGlow: { value: 1 }, uFade: { value: 1 }, uT: wind, ...extra });

/** Jeden plamenný jazyk: sploštená kvapka stočená do S. Farba vrchola nesie [výšku v plameni, semienko, vlnenie biča]. */
export function jazyk(base, dir, len, w, seed, { seg = 7, rad = 6, bend = 0.25, wave = 0 } = {}) {
  const D = new THREE.Vector3(...dir).normalize(), X = new THREE.Vector3(0.3, 0.1, 1).cross(D).normalize(), Z = D.clone().cross(X), B = new THREE.Vector3(...base), pos = [], col = [], idx = [], p = new THREE.Vector3(), a0 = seed * 40;
  for (let j = 0; j <= seg; j++) { const v = j / seg, r = w * Math.sin(Math.PI * Math.min(1, 0.22 + v * 0.8)) ** 0.8 * (1 - v ** 3), s = Math.sin(v * 4.2 + a0) * bend * len * v; for (let i = 0; i <= rad; i++) { const a = (i / rad) * 6.2832 + v * 1.4; p.copy(B).addScaledVector(D, v * len).addScaledVector(X, s + Math.cos(a) * r).addScaledVector(Z, Math.cos(v * 3 + a0) * bend * len * v * 0.5 + Math.sin(a) * r * 0.62); pos.push(p.x, p.y, p.z); col.push(v, seed, wave); } }
  for (let j = 0; j < seg; j++) for (let i = 0; i < rad; i++) { const a = j * (rad + 1) + i, b = a + rad + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Plamene na postave aj v okolí. Sú plné, takže sa netriedia a nestoja viac než obyčajný povrch; špičky vyhrýza šum. `size` je mierka modelu. */
export function plamen(size = 1) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), u = own({ uS: { value: size } });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uS; varying vec3 vRP,vNo,vVi;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vRP=position/uS; { float v=color.r,k=v*v*uS; vec3 q=vRP; transformed.x+=k*(sin(uT*7.+color.g*40.+q.y*5.)*.055+sin(uT*13.+q.x*9.+color.g*17.)*.03); transformed.z+=k*sin(uT*6.+color.g*23.+q.y*6.)*.05; transformed.y+=k*sin(uT*9.+color.g*31.)*.05;
 if(color.b>0.){ float w=color.b; transformed.x+=uS*sin(uT*2.6-w*7.)*.10*w; transformed.y+=uS*abs(sin(uT*2.1-w*6.))*.07*w; transformed.z+=uS*cos(uT*2.3-w*6.)*.08*w; } }`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvVi=-mvPosition.xyz;\n#if defined(USE_SKINNING)\n vNo=transformedNormal;\n#else\n vNo=normalMatrix*normal;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT,uGlow,uFade; uniform vec3 uFlash; varying vec3 vRP,vNo,vVi; ${NOISE}`).replace('#include <color_fragment>', `
 float v=vColor.r,n=n3(vec3(vRP.x*15.+vColor.g*9.,vRP.y*8.-uT*2.6,vRP.z*15.)); float e=abs(dot(normalize(vNo),normalize(vVi))); if(v+n*.55>1.24||n3(gl_FragCoord.xyz*.9)>uFade) discard;
 float h=clamp(v*.85+(1.-e)*.42+(n-.5)*.75,0.,1.2); vec3 c=mix(vec3(1.42,.80,.15),vec3(1.25,.36,.03),smoothstep(.10,.55,h)); c=mix(c,vec3(.62,.075,.012),smoothstep(.62,1.12,h)); diffuseColor.rgb=c*(.55+.45*uGlow)+uFlash;`); };
  m.customProgramCacheKey = () => 'odotia-plamen'; m.userData.u = u; return m;
}

/** Popraskaná skalná koža: vrásky naprieč svalmi, láva v najhlbších škárach a tep, ktorý ňou prechádza. Farba vrchola nesie [žeravosť, svetlosť hrán, žeravý okraj blany]. */
export function skala() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08, side: THREE.DoubleSide }), u = own();
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT,uGlow,uFade; uniform vec3 uFlash; varying vec3 vRP; ${NOISE} float gH,gL,gE;`)
      .replace('#include <color_fragment>', `
 { vec3 p=vRP; p.x=abs(p.x); float heat=vColor.r,big=n3(p*9.),w=p.y*24.+big*3.4+n3(p*vec3(31.,17.,31.))*1.1; float a=abs(fract(w)-.5)*2.; float r=abs(n3(p*vec3(15.,12.,15.)+4.)-.5)*2.,r2=abs(n3(p*vec3(34.,27.,34.)+9.)-.5)*2.;
 float gr=smoothstep(0.,.42,a),cr=smoothstep(0.,.24,r),fi=n3(p*95.); gr=mix(gr,1.,vColor.b>.0||vColor.g>.54&&vColor.r<.3&&vRP.z<-.3?.55:0.); gH=gr*.5+cr*.36+smoothstep(0.,.35,r2)*.2+fi*.1; float pt=n3(p*5.5+11.);
 float hot=smoothstep(.86-heat*.62,1.02-heat*.38,pt+heat*.18); gL=(1.-smoothstep(.02,.10+heat*.13,a))*hot+(1.-smoothstep(.015,.05+heat*.09,r))*hot*.9; gL=min(gL,1.)*(.78+.3*sin(uT*1.9-p.y*4.+pt*5.)); gE=vColor.b*(.55+.75*n3(p*8.+vec3(0.,-uT*.5,0.)));
 vec3 lo=vec3(.010,.007,.006),hi=mix(vec3(.060,.040,.030),vec3(.200,.122,.072),vColor.g); diffuseColor.rgb=mix(lo,hi,smoothstep(.12,1.05,gH))*(.7+.6*big); if(n3(gl_FragCoord.xyz*.9)>uFade) discard; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.42,smoothstep(.4,1.1,gH));')
      .replace('#include <normal_fragment_maps>', '{ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2)*.034; normal=normalize(abs(dt)*normal-gr); }')
      .replace('#include <emissivemap_fragment>', '{ vec3 la=mix(vec3(.85,.09,.012),vec3(1.55,.52,.06),smoothstep(.25,.75,gL)); la=mix(la,vec3(1.75,1.2,.35),smoothstep(.82,1.05,gL)); totalEmissiveRadiance+=la*smoothstep(.04,.5,gL)*uGlow+vec3(1.25,.30,.03)*gE*gE*uGlow+uFlash; }'); };
  m.customProgramCacheKey = () => 'odotia-skala'; m.userData.u = u; return m;
}
