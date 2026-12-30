import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}';
const COMMON = `varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uPx; uniform mat4 uIP; uniform vec2 uNF;
// Hĺbka sa číta vždy presne zo stredu pixelu. Na hranici dvoch pixelov by zaokrúhlenie robilo tmavé pruhy cez celý obraz.
vec2 sn(vec2 u){ vec2 s=vec2(textureSize(tDepth,0)); return (clamp(floor(u*s+.25),vec2(0.),s-1.)+.5)/s; }
float raw(vec2 u){ ivec2 s=textureSize(tDepth,0); return texelFetch(tDepth,clamp(ivec2(floor(u*vec2(s)+.02)),ivec2(0),s-1),0).x; }
float lin(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
vec3 vpos(vec2 u,float d){ vec4 p=uIP*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }
float hash(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
const AO = `${COMMON} uniform vec2 uSun; uniform float uRay; uniform float uProj;
void main(){ vec2 c=sn(vUv); float d=raw(c); float ao=1.,ray=0.;
 if(d<.99999){ vec3 p=vpos(c,d); float z=-p.z; if(z<70.){
  vec3 r=vpos(c+vec2(uPx.x,0.),raw(c+vec2(uPx.x,0.))),l=vpos(c-vec2(uPx.x,0.),raw(c-vec2(uPx.x,0.))),t=vpos(c+vec2(0.,uPx.y),raw(c+vec2(0.,uPx.y))),b=vpos(c-vec2(0.,uPx.y),raw(c-vec2(0.,uPx.y)));
  vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b; vec3 n=normalize(cross(dx,dy));
  float a=hash(gl_FragCoord.xy)*6.283,o=0.; float R=.62; float sr=min(R*uProj/z,.16);
  for(int i=0;i<NAO;i++){ float k=(float(i)+.5)/float(NAO); a+=2.39996; vec2 q=vUv+vec2(cos(a)*uPx.x/uPx.y,sin(a))*sr*k*sqrt(k)*1.2; q=sn(q); vec3 v=vpos(q,raw(q))-p; float vv=dot(v,v); o+=max(0.,dot(v,n)-.012*z*.25-.012)/(vv+.012)*smoothstep(R*R*2.2,0.,vv)*(4.32/float(NAO)); }
  ao=mix(clamp(1.-o*.62,0.,1.),1.,smoothstep(35.,70.,z)); } }
 if(uRay>0.){ vec2 s=(uSun-vUv)/float(NRAY); vec2 q=vUv+s*hash(gl_FragCoord.xy+7.); float w=1.,sum=0.; for(int i=0;i<NRAY;i++){ if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) sum+=step(.99999,raw(q))*w; w*=1.-1./float(NRAY); q+=s; } vec2 e=(vUv-uSun)*vec2(uPx.y/uPx.x,1.); float r=clamp(sum/(.65*float(NRAY)),0.,1.),L=length(e);
  // Zväzky svetla vznikajú tam, kde slnko niečo čiastočne zakrýva; na voľnej oblohe by z nich bol iba opar.
  float vis=0.; for(int i=0;i<8;i++){ float a=float(i)*.785; vec2 u=uSun+vec2(cos(a)*uPx.x/uPx.y,sin(a))*.007; if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.) vis+=step(.99999,raw(u))*.125; }
  float an=atan(e.y,e.x),sp=pow(abs(sin(an*3.+.5)),40.)*.6+pow(abs(sin(an*4.+1.7)),70.)*.4+pow(abs(sin(an*7.+.9)),30.)*.18;
  ray=(r*(1.-r)*1.5+r*.05)*exp(-L*L*3.6)*uRay+sp*exp(-L*8.5)*vis*min(1.,uRay*2.)*.34; }
 gl_FragColor=vec4(ao,ray,0.,1.); }`;
const MIX = `${COMMON} uniform sampler2D tDiffuse,tAO; uniform vec3 uRayC,uMistC; uniform vec4 uMist; uniform mat4 uCW; uniform vec3 uCam; uniform float uT; uniform vec4 uWave; uniform vec2 uLv; uniform float uTep;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 su=vUv; /* chvenie horúceho vzduchu: iba v diaľke a pri zemi */ if(uTep>0.){ float z0=lin(raw(vUv)), k=smoothstep(22.,70.,z0)*(1.-smoothstep(260.,700.,z0)); if(k>0.){ vec2 q=vec2(vUv.x*26.,vUv.y*74.-uT*1.5); su+=vec2(n2(q)-.5,(n2(q+17.)-.5)*.6)*.0042*k*uTep; } } if(uWave.w>0.){ vec2 q=(vUv-uWave.xy)*vec2(uPx.y/uPx.x,1.); float r=length(q); float b=(r-uWave.z)*13.; su-=normalize(q+1e-5)*vec2(uPx.x/uPx.y,1.)*exp(-b*b)*uWave.w; } vec4 c=texture2D(tDiffuse,su); if(uWave.w>0.){ c.r=texture2D(tDiffuse,mix(vUv,su,1.35)).r; c.b=texture2D(tDiffuse,mix(vUv,su,.7)).b; } float d=raw(vUv),z=lin(d); vec2 ar=vec2(0.); float ws=0.; vec2 st=uPx*SPREAD;
 for(int j=-1;j<=2;j++) for(int i=-1;i<=2;i++){ vec2 u=vUv+(vec2(float(i),float(j))-.5)*st; float w=1./(1.+abs(lin(raw(u))-z)*9.); ar+=texture2D(tAO,u).xy*w; ws+=w; } ar/=ws;
 float lum=dot(c.rgb,vec3(.3,.59,.11)); float ao=mix(1.,mix(ar.x,1.,smoothstep(.7,2.6,lum)),uLv.x); c.rgb*=mix(vec3(.10,.08,.14),vec3(1.),ao);
 vec3 wp=(uCW*vec4(vpos(vUv,d),1.)).xyz; if(uMist.x*uLv.y>0.){ vec3 v=wp-uCam; float L=min(length(v),160.); v=normalize(v); float s=0.; float j=hash(gl_FragCoord.xy); for(int i=0;i<NMIST;i++){ float t=(float(i)+j)/float(NMIST); vec3 q=uCam+v*L*t; float g=exp(-max(0.,q.y-uMist.y)*uMist.z); s+=g*(.25+1.5*smoothstep(.3,.75,n2(q.xz*.09+vec2(uT*.09,uT*.05))*.65+n2(q.xz*.23-uT*.07)*.35)); } float f=1.-exp(-s/float(NMIST)*L*uMist.x); c.rgb=mix(c.rgb,uMistC,f*uMist.w*uLv.y*smoothstep(1.,9.,L)); }
 c.rgb+=uRayC*ar.y; gl_FragColor=c; }`;

/** Zatienenie v kútoch, lúče slnka cez mraky a stromy a prízemná hmla. Všetko z hĺbky scény. */
export class AtmosPass extends Pass {
  constructor(camera) {
    super(); this.camera = camera; const v = () => new THREE.Vector2();
    this.ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter }); const shared = { tDepth: { value: null }, uPx: { value: v() }, uIP: { value: camera.projectionMatrixInverse }, uNF: { value: v() } }; this.shared = shared;
    this.m1 = new THREE.ShaderMaterial({ vertexShader: VERT, defines: { NAO: 12, NRAY: 20 }, fragmentShader: AO, depthTest: false, depthWrite: false, uniforms: { ...shared, uSun: { value: v() }, uRay: { value: 0 }, uProj: { value: 1 } } });
    this.m2 = new THREE.ShaderMaterial({ vertexShader: VERT, defines: { NMIST: 6, SPREAD: '2.' }, fragmentShader: MIX, depthTest: false, depthWrite: false, uniforms: { ...shared, tDiffuse: { value: null }, tAO: { value: this.ao.texture }, uRayC: { value: new THREE.Color('#ffb070') }, uMistC: { value: new THREE.Color() }, uMist: { value: new THREE.Vector4() }, uCW: { value: camera.matrixWorld }, uCam: { value: camera.position }, uT: { value: 0 }, uWave: { value: new THREE.Vector4() }, uTep: { value: 0 }, uLv: { value: new THREE.Vector2(1, 1) } } });
    this.q1 = new FullScreenQuad(this.m1); this.q2 = new FullScreenQuad(this.m2); this.sun = new THREE.Vector3(0, 1, 0); this.raysMax = 0.5; this.level = { ao: 1, mist: 1 }; this.p = new THREE.Vector3(); this.f = new THREE.Vector3();
  }
  /** mist = { color, density, y, fall, max } */
  mood(dir, color, rays, mist) { this.teplo(0); this.sun.copy(dir); this.raysMax = rays; this.m2.uniforms.uRayC.value.set(color); if (mist) { this.m2.uniforms.uMistC.value.set(mist.color); this.m2.uniforms.uMist.value.set(mist.density, mist.y ?? 0, mist.fall ?? 0.8, mist.max ?? 0.7); } else this.m2.uniforms.uMist.value.x = 0; }
  mixed(dir, m) { const u = this.m2.uniforms; this.sun.copy(dir); this.raysMax = m.rays; u.uRayC.value.copy(m.sunColor); u.uMistC.value.copy(m.mist); u.uMist.value.x = m.mistD; u.uMist.value.w = m.mistM; }
  /** Sila chvenia vzduchu nad pieskom; inde je nulová. */
  teplo(k) { this.m2.uniforms.uTep.value = k; }
  /** Rázová vlna zakriví obraz okolo výbuchu. */
  shock(w) { const u = this.m2.uniforms.uWave.value; if (!w) { u.w = 0; return; } const c = this.camera, t = w.t / w.dur; this.p.copy(w.p).setY(w.p.y + 0.8); const z = this.p.distanceTo(c.position); this.p.project(c); if (this.p.z > 1) { u.w = 0; return; } u.set(this.p.x * 0.5 + 0.5, this.p.y * 0.5 + 0.5, (1 - (1 - t) ** 2) * Math.min(1.1, (w.r * 2.6) / z), 0.05 * w.k * (1 - t) ** 1.5); }
  /** Najvyššia kvalita: zatienenie v plnom rozlíšení a dvojnásobok vzoriek pre zatienenie, lúče aj hmlu. */
  fine(on) { if (!!this.full === on) return; this.full = on; Object.assign(this.m1.defines, { NAO: on ? 26 : 12, NRAY: on ? 48 : 20 }); Object.assign(this.m2.defines, { NMIST: on ? 14 : 6, SPREAD: on ? '1.' : '2.' }); this.m1.needsUpdate = this.m2.needsUpdate = true; if (this.size) this.setSize(...this.size); }
  setSize(w, h) { this.size = [w, h]; const k = this.full ? 0 : 1; this.ao.setSize(Math.max(1, w >> k), Math.max(1, h >> k)); this.shared.uPx.value.set(1 / Math.floor(w), 1 / Math.floor(h)); }
  render(r, write, read, dt) {
    const c = this.camera, u = this.m1.uniforms; this.shared.tDepth.value = read.depthTexture; this.shared.uNF.value.set(c.near, c.far); u.uProj.value = c.projectionMatrix.elements[5] * 0.5; this.m2.uniforms.uT.value += dt || 0;
    this.p.copy(c.position).addScaledVector(this.sun, 500).project(c); c.getWorldDirection(this.f); const front = this.f.dot(this.sun); u.uSun.value.set(this.p.x * 0.5 + 0.5, this.p.y * 0.5 + 0.5); this.m2.uniforms.uLv.value.set(this.level.ao, this.level.mist); u.uRay.value = this.raysMax * this.level.mist * Math.max(0, Math.min(1, (front - 0.25) * 2.4));
    r.setRenderTarget(this.ao); this.q1.render(r); this.m2.uniforms.tDiffuse.value = read.texture; r.setRenderTarget(this.renderToScreen ? null : write); this.q2.render(r);
  }
  dispose() { this.ao.dispose(); this.m1.dispose(); this.m2.dispose(); this.q1.dispose(); this.q2.dispose(); }
}
