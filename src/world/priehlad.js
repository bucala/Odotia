import * as THREE from 'three';
import { material } from './kit.js';

/** Priehľad cez stavbu: čo stojí medzi kamerou a hrdinom, sa v kruhu okolo neho rozplynie. `hrud` je hruď hrdinu, `sila` 0 až 1. */
export const PRIEHLAD = { hrud: { value: new THREE.Vector3() }, sila: { value: 0 } };
const mats = {};
/**
 * Kópia materiálu, ktorá vie urobiť priehľad. Zahadzovanie bodov spomaľuje slabé telefóny,
 * preto ju majú iba stavby, v ktorých sa po schodoch chodí, a zvyšok sveta ostáva pri obyčajnej.
 */
export function deravy(name) {
  if (mats[name]) return mats[name]; const zdroj = material(name), m = (mats[name] = zdroj.clone()), stary = zdroj.onBeforeCompile, kluc = zdroj.customProgramCacheKey(); m.defines = { ...zdroj.defines }; /* clone() v three značky zahodí a bez nich by sa materiál bez textúr nepreložil */ if (zdroj.userData.skin) m.userData = { skin: { names: [...zdroj.userData.skin.names], put: zdroj.userData.skin.kopia(m) } };
  m.onBeforeCompile = (s, r) => {
    stary.call(m, s, r); s.uniforms.uHrud = PRIEHLAD.hrud; s.uniforms.uSila = PRIEHLAD.sila;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPw=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPw; uniform vec3 uHrud; uniform float uSila;').replace(/void main\(\)\s*\{/, `void main() {
      if(uSila>0.){ vec3 L=uHrud-cameraPosition, q=vPw-cameraPosition; float t=dot(q,L)/dot(L,L); if(t<.9){ float R=.16+.86*max(t,0.), e=smoothstep(R,R*.6,length(q-L*max(t,0.)))*uSila*smoothstep(.9,.82,t);
        vec2 g=mod(floor(gl_FragCoord.xy),4.); float b=mod(g.x*2.+mod(g.x,2.)*3.+g.y*5.+mod(g.y,2.)*6.+.5,16.)/16.; if(e>b) discard; } }`);
  };
  m.customProgramCacheKey = () => `priehlad|${kluc}`; return m;
}
/** Vymení materiály hotového dielu za deravé. */
export function prederav(group, names = ['stone', 'wood']) { for (const o of group.children) for (const n of names) if (o.material === material(n)) o.material = deravy(n); return group; }
