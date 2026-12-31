import * as THREE from 'three';
import { DEPTH, SOFT } from './tiene.js';
import krajina from '../assets/krajina.jpg';

/** Nálady zón: slnko, hmla, obloha, svetlo. */
export const MOODS = {
  menu: { kraj: [0, 9e-05, 0.5], sun: [-0.72, 0.5, 0.5], disc: [-0.52, 0.2, -0.85], sunColor: '#ffc490', sunI: 3.6, hemi: ['#a9a4e0', '#6a5648', 1.7], fog: ['#c08a80', 0.0042], sky: ['#2c3468', '#a56a86', '#ffb469'], cloud: ['#4a3c5c', '#ffb07a'], exposure: 1.05, env: 0.8, cover: 0.46, rays: 0.15, mist: { color: '#e0a08c', density: 0.007, y: -7, fall: 0.22, max: 0.6 } },
  dusk: { kraj: [0, 8e-05, 0.45], sun: [-0.72, 0.34, -0.45], sunColor: '#ffbe85', sunI: 4.4, hemi: ['#a9b2e0', '#6a5648', 2.1], fog: ['#b7968f', 0.0036], sky: ['#35457a', '#c48a7c', '#ffc67c'], cloud: ['#5a4c66', '#ffb880'], exposure: 1.05, env: 0.75, cover: 0.52, rays: 0.5, mist: { color: '#c89a8c', density: 0.02, y: 0.2, fall: 0.9, max: 0.42 } },
  forest: { kraj: [0, 0.00013, 0.6], sun: [0.55, 0.42, 0.5], sunColor: '#ffd2a0', sunI: 4.2, hemi: ['#b4c8dc', '#5c6a48', 2.3], fog: ['#94a0ac', 0.0085], sky: ['#34466a', '#8f8898', '#f5c48c'], cloud: ['#565a70', '#f0b48a'], exposure: 1.05, env: 0.7, cover: 0.5, rays: 0.6, mist: { color: '#a8b4b8', density: 0.05, y: 0.4, fall: 0.75, max: 0.55 } },
  swamp: { kraj: [-0.12, 0.0003, 0.85], sun: [-0.5, 0.36, 0.55], sunColor: '#d8e08a', sunI: 3.1, hemi: ['#a8b88a', '#4a4a2a', 2.4], fog: ['#6e7a4e', 0.0135], sky: ['#3a4632', '#7a8458', '#c8c47a'], cloud: ['#4a5238', '#b0b070'], exposure: 1.06, env: 0.65, cover: 0.72, rays: 0.55, mist: { color: '#94a068', density: 0.085, y: 0.1, fall: 0.8, max: 0.6 } },
  frost: { kraj: [0.42, 0.00013, 0.7], sun: [0.45, 0.3, 0.6], sunColor: '#ffe4c8', sunI: 3.9, hemi: ['#c8dcff', '#8a9ab8', 2.3], fog: ['#b4c8e0', 0.0105], sky: ['#3a5a8a', '#94b4d8', '#f0dcd0'], cloud: ['#7088a8', '#f0f4ff'], exposure: 0.98, env: 0.75, cover: 0.58, rays: 0.45, mist: { color: '#d0e0f4', density: 0.05, y: 0.5, fall: 0.7, max: 0.5 } },
  /** Horský vzduch nad Gladiotiou: ostré ranné slnko, studené tiene a inoväť v diaľke. */
  peaks: { kraj: [0.12, 0.00011, 0.6], sun: [0.58, 0.4, 0.52], sunColor: '#ffe0b8', sunI: 4.3, hemi: ['#bccce8', '#74787e', 2.2], fog: ['#a4b2c6', 0.0062], sky: ['#2e4a78', '#86a2c6', '#f4d8b8'], cloud: ['#66788e', '#fbeede'], exposure: 1.02, env: 0.75, cover: 0.5, rays: 0.5, mist: { color: '#bccadc', density: 0.03, y: 0.3, fall: 0.8, max: 0.45 } },
  /** Zlatý opar nad Mestom za púšťou: nízke slnko, broskyňová obloha a hmla v dolinách. */
  orient: { kraj: [-0.06, 0.0001, 0.55], sun: [-0.62, 0.42, 0.46], sunColor: '#ffd09a', sunI: 4.3, hemi: ['#d0c0d8', '#8a6a50', 2.2], fog: ['#d8a890', 0.0052], sky: ['#4a5a8c', '#d89a94', '#ffd49a'], cloud: ['#8a6c80', '#ffe0c0'], exposure: 1.03, env: 0.75, cover: 0.48, rays: 0.55, mist: { color: '#ecc4ac', density: 0.03, y: 0.3, fall: 0.8, max: 0.45 } },
  castle: { kraj: [0, 0.0001, 0.55], sun: [0.66, 0.24, -0.6], sunColor: '#ffa878', sunI: 4, hemi: ['#9ea2d6', '#6e5550', 2.3], fog: ['#7f6470', 0.005], sky: ['#171c36', '#8a3f46', '#ff9450'], cloud: ['#241f33', '#e8683e'], exposure: 1.08, env: 0.75, cover: 0.6, rays: 0.6, mist: { color: '#8c5a62', density: 0.028, y: 0.3, fall: 0.8, max: 0.45 } },
  hrbol: { sun: [0.2, 0.9, 0.4], sunColor: '#ffe0b0', sunI: 1.6, hemi: ['#ffe8c4', '#a8805a', 3.6], fog: ['#1a120a', 0.012], sky: ['#0c0805', '#140d08', '#1a120a'], cloud: ['#0c0805', '#140d08'], exposure: 1.1, env: 0.7, cover: 0.9, noSun: 1, rays: 0 },
  tomb: { sun: [0.15, 0.9, 0.5], sunColor: '#c8d8ff', sunI: 2.2, hemi: ['#b4c4ec', '#8a705c', 3.8], fog: ['#1c2036', 0.012], sky: ['#05060c', '#0c1020', '#141828'], cloud: ['#0a0c16', '#141a2c'], exposure: 1.12, env: 0.7, cover: 0.9, noSun: 1, rays: 0, mist: { color: '#5a6a98', density: 0.03, y: 0.1, fall: 1.2, max: 0.35 } },
  stars: { sun: [0.15, 0.9, 0.5], sunColor: '#c4d0ff', sunI: 2.2, hemi: ['#a4b4f0', '#5c5a80', 3.6], fog: ['#141a38', 0.008], sky: ['#04050e', '#0a0f26', '#141c40'], cloud: ['#080a18', '#141c40'], exposure: 1.12, env: 0.6, cover: 0.9, noSun: 1, rays: 0, mist: { color: '#4a5aa8', density: 0.02, y: 0.1, fall: 1.2, max: 0.3 } },
  deep: { sun: [0.2, 0.9, 0.4], sunColor: '#b8f0e0', sunI: 2.1, hemi: ['#8cd8c8', '#3c6a5c', 3.1], fog: ['#0c3432', 0.02], sky: ['#031010', '#06201f', '#0c3432'], cloud: ['#04100f', '#0c3432'], exposure: 1.12, env: 0.6, cover: 0.9, noSun: 1, rays: 0, mist: { color: '#3a9a88', density: 0.045, y: 0.2, fall: 1, max: 0.45 } },
  forge: { sun: [0.2, 0.9, 0.5], sunColor: '#ffd0a4', sunI: 3.2, hemi: ['#a8968c', '#c0683a', 3.4], fog: ['#30180e', 0.012], sky: ['#0a0504', '#180c08', '#30180e'], cloud: ['#0a0504', '#30180e'], exposure: 1.14, env: 0.45, cover: 0.9, noSun: 1, rays: 0, mist: { color: '#7a3818', density: 0.03, y: 0, fall: 0.9, max: 0.4 } },
  abyss: { sun: [0.25, 0.8, 0.6], sunColor: '#ffcaa6', sunI: 4.4, hemi: ['#8c8088', '#d0683a', 3.1], fog: ['#34160e', 0.0095], sky: ['#070405', '#160a09', '#3c140a'], cloud: ['#0a0506', '#42180c'], exposure: 1.16, env: 0.32, cover: 0.7, noSun: 1, rays: 0, mist: { color: '#5c2412', density: 0.04, y: -1, fall: 0.5, max: 0.42 } },
  silence: { kraj: [0, 0.0002, 0.8], sun: [0.25, 1, 0.35], disc: [0, -1, 0], sunColor: '#b8a8ff', sunI: 2.5, hemi: ['#a898f0', '#4a3a80', 3.6], fog: ['#120e28', 0.0085], sky: ['#04030c', '#0e0a24', '#2c1c58'], cloud: ['#0a0818', '#3c2a78'], exposure: 1.16, env: 0.6, cover: 0.62, rays: 0, mist: { color: '#5a48a0', density: 0.05, y: -0.6, fall: 0.8, max: 0.5 } },
  ostrov: { more: 1, kraj: [0, 5e-05, 0.4], sun: [-0.42, 0.66, 0.46], sunColor: '#fff0cc', sunI: 4.5, hemi: ['#c0dcf4', '#7a8450', 2.1], fog: ['#b4d8e0', 0.0036], sky: ['#1f74b8', '#7cc8dc', '#e8f0d0'], cloud: ['#a8bcc8', '#ffffff'], exposure: 0.97, env: 0.75, cover: 0.6, rays: 0.4, mist: { color: '#c8e4dc', density: 0.01, y: -0.2, fall: 0.9, max: 0.3 } },
  jaskyna_ov: { sun: [0.05, 0.95, 0.2], sunColor: '#ffe4b0', sunI: 1.9, hemi: ['#e8c890', '#7a5c3c', 3.1], fog: ['#2a2014', 0.012], sky: ['#0c0a06', '#1a140c', '#241c10'], cloud: ['#120e08', '#241c10'], exposure: 1.06, env: 0.7, cover: 0.9, noSun: 1, rays: 0, mist: { color: '#b89458', density: 0.02, y: 0.1, fall: 1.2, max: 0.3 } },
  harbor: { more: 1, kraj: [0, 7e-05, 0.4], sun: [-0.55, 0.42, 0.35], sunColor: '#ffe0b0', sunI: 4.1, hemi: ['#bcd4f0', '#7a7460', 2.1], fog: ['#b8ccd8', 0.0042], sky: ['#2f6098', '#8ab8d4', '#ffe0b8'], cloud: ['#8a98b0', '#fff4e4'], exposure: 1.0, env: 0.75, cover: 0.52, rays: 0.4, mist: { color: '#c8dce4', density: 0.012, y: -0.4, fall: 0.9, max: 0.35 } },
  wedding: { kraj: [-0.05, 6e-05, 0.3], sun: [0.5, 0.62, 0.5], sunColor: '#ffe6bc', sunI: 3.9, hemi: ['#ccd8f4', '#a08a68', 2.0], fog: ['#cfd4e4', 0.0032], sky: ['#3f78c8', '#9ac4ec', '#ffe6c4'], cloud: ['#b8c0d8', '#ffffff'], exposure: 0.98, env: 0.65, cover: 0.5, rays: 0.3, mist: { color: '#f4d8c0', density: 0.004, y: 0, fall: 0.8, max: 0.25 } },
  desert: { more: 0, teplo: 1, kraj: [0, 6e-05, 0.4], sun: [-0.5, 0.62, 0.42], sunColor: '#ffe6bc', sunI: 4.7, hemi: ['#b8d4f0', '#b08a5c', 2.0], fog: ['#e4c8a0', 0.0042], sky: ['#2a72b4', '#8cc4dc', '#ffe6b8'], cloud: ['#d8c4a8', '#fff6e4'], exposure: 0.92, env: 0.75, cover: 0.86, rays: 0.25, mist: { color: '#f0d4a4', density: 0.012, y: -0.3, fall: 0.9, max: 0.32 } },
  night: { kraj: [0.05, 0.00012, 0.5], sun: [-0.55, 0.62, -0.4], disc: [-0.5, 0.42, -0.76], sunColor: '#a8c0ff', sunI: 1.7, hemi: ['#7488c8', '#3a3850', 1.9], fog: ['#1a2240', 0.0065], sky: ['#060a1e', '#101a3c', '#2a3a68'], cloud: ['#0c1228', '#3a4a7a'], exposure: 1.14, env: 0.6, cover: 0.62, rays: 0.1, mist: { color: '#4a5c94', density: 0.03, y: 0.2, fall: 0.9, max: 0.4 } },
  /** Rád zasadá za jasnej noci: viac svetla v kruhu než v nočnom meste. */
  order: { kraj: [0.05, 0.00012, 0.5], sun: [-0.55, 0.62, -0.4], disc: [-0.5, 0.42, -0.76], sunColor: '#a8c0ff', sunI: 2.5, hemi: ['#93a4dc', '#5a5060', 2.7], fog: ['#1a2240', 0.0065], sky: ['#060a1e', '#101a3c', '#2a3a68'], cloud: ['#0c1228', '#3a4a7a'], exposure: 1.14, env: 0.6, cover: 0.62, rays: 0.1, mist: { color: '#4a5c94', density: 0.03, y: 0.2, fall: 0.9, max: 0.4 } },
  underworld: { sun: [0.2, 1, 0.3], sunColor: '#c0a0ff', sunI: 2.6, hemi: ['#a890d8', '#d87040', 4.2], fog: ['#34162a', 0.0105], sky: ['#0a0410', '#1c0a16', '#3a1210'], cloud: ['#0c0510', '#4a1410'], exposure: 1.2, env: 0.5, cover: 0.7, noSun: 1, rays: 0, mist: { color: '#7a2c30', density: 0.045, y: -1, fall: 0.5, max: 0.5 } },
};

const SKY_FRAG = `
varying vec3 vDir; uniform vec3 uTop,uMid,uLow,uSun,uSunC,uCa,uCb,uHaze; uniform sampler2D uTap; uniform float uTime,uCover,uNoSun,uKraj,uSneh,uDial,uOpar,uMore,uHv;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.52;}return s;}
// Vzdialená krajina: obrázok nesie sklon, vzdialenosť a druh povrchu (tools/tapeta), farbu a svetlo dostane podľa nálady oblasti.
// Je to jediné čítanie z obrázka, takže je rovnaká aj na najslabšej grafike.
vec3 range(vec3 c,vec3 d){ float el=d.y/max(length(d.xz),.001); el/=el>0.?1.4:1.; /* hory o niečo vyššie než v skutočnosti */ if(el>.44||uNoSun>.5||uKraj<=0.) return c; float a=atan(d.z,d.x), v=(el+.14)/.58; vec2 u=vec2(a/6.2831853+.5,.5+clamp(v,.004,.996)*.5); float lod=max(0.,log2(max(fwidth(el),1e-6)*882.)-.35);
 vec3 T=textureLod(uTap,u,lod).rgb, Q=textureLod(uTap,u-vec2(0.,.5),lod).rgb; vec3 o=vec3(cos(a),0.,sin(a)),t=vec3(-o.z,0.,o.x),S=normalize(uSun); float x=T.r*2.-1.; vec3 N=t*x+vec3(0.,T.g,0.)-o*sqrt(max(0.,1.-x*x-T.g*T.g));
 float L=max(0.,dot(N,S)), voda=smoothstep(.17,.09,T.b), m=clamp(Q.b+uSneh*(1.-voda),0.,1.), D=420.*exp(Q.r*3.352), far=1.-exp(-D*uDial);
 vec3 al=mix(mix(vec3(.040,.064,.034),vec3(.15,.15,.062),smoothstep(.02,.25,m)),vec3(.21,.185,.18),smoothstep(.3,.48,m)); al=mix(al,vec3(.82,.87,.97),smoothstep(.56,.86,m));
 vec3 q=al*(uSunC*L*2.5+(mix(uTop,uMid,.45)*1.15+.10)*T.b*(.7+.3*T.g)); float zr=pow(max(0.,dot(normalize(vec3(d.x,-d.y,d.z)),S)),40.); q=mix(q,mix(uLow,uMid,.5)*.62+uSunC*zr*.8,voda);
 /* opar sedí v údoliach a k obzoru hustne */ vec3 op=mix(uHaze,mix(uLow,uMid,.45),.35+.3*max(0.,dot(o,normalize(S*vec3(1.,0.,1.)+1e-4)))); q=mix(q,op,clamp(far*(1.05-.5*smoothstep(0.,.3,el))+smoothstep(.02,-.12,el)*uOpar+smoothstep(-.06,-.135,el),0.,1.)); return mix(c,q,Q.g*uKraj); }
void main(){ vec3 d=normalize(vDir); float y=max(d.y,0.); float s=max(dot(d,normalize(uSun)),0.);
 vec3 c=mix(uLow,uMid,smoothstep(0.,.2,y)); c=mix(c,uTop,smoothstep(.12,.62,y));
 /* malý ostrý kotúč, tesná žiara okolo neho a slabé zlaté zafarbenie oblohy v jeho smere */ float dk=smoothstep(.99982,.99989,s); c+=uSunC*(pow(s,5.)*.10*(1.-y*.6)+pow(s,48.)*.20+pow(s,420.)*.55+pow(s,2600.)*1.6)*(1.-uNoSun); c+=mix(uSunC,vec3(1.,.96,.88),.6)*dk*11.*(1.-uNoSun);
 vec2 p=d.xz/(d.y+.16)*1.25; float t=uTime*.006; float q=fb(p+vec2(t,t*.4)+fb(p*1.7+t)*.9); float m=smoothstep(uCover,uCover+.3,q)*smoothstep(.0,.13,d.y);
 float lit=smoothstep(.0,.3,q-fb(p+uSun.xz*.22+vec2(t,t*.4)+fb(p*1.7+t)*.9)+.12); vec3 cc=mix(uCa,uCb,lit*(.45+.55*pow(s,1.5))); c=mix(c,cc,m*.88);
 float st=step(.9975,h(floor(d.xz/(d.y+.4)*190.)))*smoothstep(.35,.8,y)*(1.-m); c+=st*.5*(1.-uNoSun);
 /* nad púšťou je v noci najviac hviezd: tri veľkosti a svetlý pás naprieč oblohou */ if(uHv>.01&&d.y>0.){ vec2 g=d.xz/(d.y+.55), gx=g*150., gy=g*62.; float a=h(floor(gx)), b=h(floor(gy)+9.), pas=exp(-pow(dot(g,vec2(.62,.78))*2.6+.25+(n(g*3.)-.5)*.7,2.)), dw=smoothstep(.02,.2,d.y)*(1.-m); vec2 r1=fract(gx)-.5, r2=fract(gy)-.5; c+=uHv*dw*(vec3(.92,.95,1.)*step(.972-pas*.03,a)*smoothstep(.45,.05,length(r1))*(.35+.65*h(floor(gx)+3.))+mix(vec3(.7,.82,1.),vec3(1.,.86,.66),h(floor(gy)+5.))*step(.988,b)*(smoothstep(.2,.0,length(r2))*1.6+smoothstep(.5,.1,length(r2))*.22)*(.75+.25*sin(uTime*2.2+b*900.))+vec3(.16,.18,.30)*pas*(.35+.65*fb(g*4.))); }
 /* v otvorenom svete (2) stoja na obzore skutočné hory a more, obrázok netreba */ if(uMore<1.5) c=mix(range(c,d),c,uMore*smoothstep(-.06,.22,-normalize(d.xz).y)); gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

const SX = new THREE.Vector3(), SY = new THREE.Vector3();
const HORE = new THREE.Vector3(0, 1, 0);
/** Mapa tieňov ako v Three.js, iba farebná vrstva, ktorú nikto nečíta, má jeden bajt namiesto štyroch. Pri najvyššej kvalite to ušetrí 200 MB grafickej pamäte. */
function mapaTienov(n) {
  const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), d = (t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType)); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return t;
}
export class Environment {
  constructor(scene, renderer, { shadow = 2048 } = {}) {
    this.scene = scene; this.renderer = renderer;
    const u = (this.u = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uCa: { value: new THREE.Color() }, uCb: { value: new THREE.Color() }, uTime: { value: 0 }, uCover: { value: 0.5 }, uNoSun: { value: 0 }, uHaze: { value: new THREE.Color() }, uTap: { value: null }, uKraj: { value: 0 }, uSneh: { value: 0 }, uDial: { value: 0.0001 }, uOpar: { value: 0.5 }, uMore: { value: 0 }, uHv: { value: 0 } });
    this.krajina = new THREE.TextureLoader().loadAsync(krajina).then((t) => { t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; u.uTap.value = t; u.uKraj.value = 1; if (this.mood) this.odlesky(this.mood); }, () => {}); /* bez obrázka ostane čistá obloha */
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 vDir; void main(){vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.9999999;}', fragmentShader: SKY_FRAG }));
    this.sky.frustumCulled = false; this.sky.renderOrder = 10; /* za všetkým: zakryté časti oblohy sa vôbec nepočítajú */ scene.add(this.sky);
    this.sun = new THREE.DirectionalLight(); this.sun.castShadow = shadow > 0; this.sun.shadow.mapSize.set(shadow || 512, shadow || 512); const c = this.sun.shadow.camera; c.near = 1; c.far = 1 + DEPTH; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.05; this.shade(shadow, false);
    this.hemi = new THREE.HemisphereLight(); scene.add(this.sun, this.sun.target, this.hemi); this.pmrem = new THREE.PMREMGenerator(renderer); this.dir = new THREE.Vector3(); this.rot = 0;
  }
  /** Tiene slnka: rozmer mapy (0 vypne) a najvyššia kvalita s mäkkými okrajmi a väčším dosahom. */
  shade(size, soft) {
    const s = this.sun.shadow, c = s.camera, r = (this.reach = size > 4096 ? 46 : 34); this.sun.castShadow = size > 0; s.radius = soft ? SOFT.on : SOFT.off; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); if (size && (s.mapSize.x !== size || !s.map)) { s.mapSize.set(size, size); s.map?.dispose(); s.map = mapaTienov(size); } else if (!size && s.map) { s.map.dispose(); s.map = null; }
  }
  /** Otočenie kraja vo svete (radiány). Mraky a hory na obzore ostávajú na svojej svetovej strane, aj keď sa pri prechode vymenia súradnice. */
  natoc(rot, znova) { this.rot = rot; this.sky.rotation.y = -rot; if (!znova) this.rotOdlesk = rot; this.scene.environmentRotation.y = (this.rotOdlesk ?? 0) - rot; }
  set(name) {
    const m = MOODS[name], u = this.u; this.mood = m; this.dir.set(...m.sun).normalize();
    u.uTop.value.set(m.sky[0]); u.uMid.value.set(m.sky[1]); u.uLow.value.set(m.sky[2]); this.disc = m.disc ? new THREE.Vector3(...m.disc).normalize() : this.dir.clone(); u.uSun.value.copy(this.disc).applyAxisAngle(HORE, this.rot); u.uSunC.value.set(m.sunColor); u.uCa.value.set(m.cloud[0]); u.uCb.value.set(m.cloud[1]); u.uCover.value = m.cover; u.uHaze.value.set(m.fog[0]); u.uNoSun.value = m.noSun ?? 0; u.uMore.value = this.svet ? 2 : m.more ?? 0; u.uHv.value = 0; [u.uSneh.value, u.uDial.value, u.uOpar.value] = m.kraj ?? [0, 0.0001, 0.55];
    this.sun.color.set(m.sunColor); this.sun.intensity = m.sunI; this.hemi.color.set(m.hemi[0]); this.hemi.groundColor.set(m.hemi[1]); this.hemi.intensity = m.hemi[2];
    this.scene.fog = new THREE.FogExp2(m.fog[0], m.fog[1]); this.renderer.toneMappingExposure = m.exposure; this.odlesky(m);
  }
  /** Zmiešaná nálada (počasie a denný čas). Odrazy sa neprepočítajú, iba zoslabnú. */
  mixed(m) {
    const u = this.u; u.uTop.value.copy(m.top); u.uMid.value.copy(m.mid); u.uLow.value.copy(m.low); u.uSun.value.copy(this.disc).applyAxisAngle(HORE, this.rot); u.uSunC.value.copy(m.sunColor); u.uCa.value.copy(m.cloudA); u.uCb.value.copy(m.cloudB); u.uCover.value = m.cover; u.uHaze.value.copy(m.fog); this.sun.color.copy(m.sunColor); this.sun.intensity = m.sunI; this.hemi.color.copy(m.hemiA); this.hemi.groundColor.copy(m.hemiB); this.hemi.intensity = m.hemiI; this.scene.fog.color.copy(m.fog); this.scene.fog.density = m.fogD; this.renderer.toneMappingExposure = m.exposure; this.scene.environmentIntensity = m.env;
  }
  /** Odrazy oblohy na kove a vode; po načítaní krajiny sa prepočítajú aj s ňou. */
  odlesky(m) {
    const s = new THREE.Scene(), k = this.sky.clone(); s.add(k); const gnd = new THREE.Mesh(new THREE.CircleGeometry(800, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: m.hemi[1] })); gnd.position.y = -20; s.add(gnd);
    const tm = this.renderer.toneMapping; this.renderer.toneMapping = THREE.NoToneMapping; this.target?.dispose(); this.target = this.pmrem.fromScene(s, 0.02, 1, 2000); this.renderer.toneMapping = tm; gnd.geometry.dispose(); gnd.material.dispose();
    this.scene.environment = this.target.texture; this.scene.environmentIntensity = m.env;
  }
  update(dt, focus) {
    this.u.uTime.value += dt; this.sky.position.copy(focus);
    // posun po celých texeloch v rovine svetla, aby sa hrany tieňov pri chôdzi nechveli
    const q = 2 * this.reach / this.sun.shadow.mapSize.x, R = SX.set(this.dir.z, 0, -this.dir.x).normalize(), U = SY.crossVectors(this.dir, R), a = focus.dot(R), b = focus.dot(U);
    const at = this.sun.target.position.copy(focus).addScaledVector(R, Math.round(a / q) * q - a).addScaledVector(U, Math.round(b / q) * q - b); this.sun.position.copy(at).addScaledVector(this.dir, 85);
  }
}
