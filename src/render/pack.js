import { ShaderChunk } from 'three';

/** Stlačenie povrchov priamo v grafickej karte. Obrázok príde ako webp a karta ho drží rozbalený; tu sa po štvorcoch 4×4 prekóduje do formátu, ktorý karta číta bez rozbaľovania. Zaberie tak osminu (farby) alebo štvrtinu (vypuklosti) miesta a nič navyše sa nesťahuje. */

// Vypuklosti sa držia iba v dvoch zložkách, tretia sa z nich dopočíta. Pri nestlačených textúrach vyjde to isté.
ShaderChunk.normal_fragment_maps = ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.z = sqrt( max( 0., 1. - dot( mapN.xy, mapN.xy ) ) );\n\tmapN.xy *= normalScale;');

const VS = '#version 300 es\nvoid main(){ gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.); }';
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tx; uniform int lod; uniform int srgb; out uvec4 o; vec3 P[16];
vec3 enc(vec3 c){ return srgb==1?mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(vec3(.0031308),c)):c; }
void grab(ivec2 b){ ivec2 s=textureSize(tx,lod)-1; for(int i=0;i<16;i++) P[i]=clamp(enc(texelFetch(tx,min(b*4+ivec2(i&3,i>>2),s),lod).rgb),0.,1.)*255.; }`;
// Dva bloky farieb po 64 bitov v jednom bode výstupu; vypuklosti majú blok 128 bitov.
const PAIR = 'void main(){ ivec2 p=ivec2(gl_FragCoord.xy); uvec2 a=block(ivec2(p.x*2,p.y)),b=block(ivec2(p.x*2+1,p.y)); o=uvec4(a,b); }', WHOLE = 'void main(){ grab(ivec2(gl_FragCoord.xy)); o=uvec4(chan(0),chan(1)); }';
const BC1 = `${HEAD}
uint q565(vec3 c){ uvec3 q=uvec3(clamp(c,0.,255.)/255.*vec3(31.,63.,31.)+.5); return (q.r<<11)|(q.g<<5)|q.b; }
vec3 un(uint c){ return vec3(float(c>>11),float((c>>5)&63u),float(c&31u))/vec3(31.,63.,31.)*255.; }
uvec2 block(ivec2 b){ grab(b); vec3 m=vec3(0.),lo=vec3(255.),hi=vec3(0.); for(int i=0;i<16;i++){ m+=P[i]; lo=min(lo,P[i]); hi=max(hi,P[i]); } m/=16.; vec3 xx=vec3(0.),xy=vec3(0.); for(int i=0;i<16;i++){ vec3 d=P[i]-m; xx+=d*d; xy+=d*d.yzx; }
 vec3 a=hi-lo+vec3(.01,.02,.01); for(int i=0;i<5;i++){ a=vec3(xx.x*a.x+xy.x*a.y+xy.z*a.z,xy.x*a.x+xx.y*a.y+xy.y*a.z,xy.z*a.x+xy.y*a.y+xx.z*a.z); float l=max(abs(a.x),max(abs(a.y),abs(a.z))); if(l<1e-4){ a=vec3(1.); break; } a/=l; } a=normalize(a);
 float t0=1e9,t1=-1e9; for(int i=0;i<16;i++){ float t=dot(P[i]-m,a); t0=min(t0,t); t1=max(t1,t); } float in_=(t1-t0)/24.; uint c0=q565(m+a*(t1-in_)),c1=q565(m+a*(t0+in_)); if(c0<c1){ uint t=c0; c0=c1; c1=t; } uint ix=0u;
 if(c0!=c1){ vec3 e0=un(c0),e1=un(c1),e2=mix(e0,e1,1./3.),e3=mix(e0,e1,2./3.); for(int i=0;i<16;i++){ vec3 p=P[i]; vec4 d=vec4(dot(p-e0,p-e0),dot(p-e1,p-e1),dot(p-e2,p-e2),dot(p-e3,p-e3)); float n=min(min(d.x,d.y),min(d.z,d.w)); uint k=n==d.x?0u:n==d.y?1u:n==d.z?2u:3u; ix|=k<<uint(i*2); } }
 return uvec2(c0|(c1<<16),ix); } ${PAIR}`;
const BC5 = `${HEAD}
uvec2 chan(int k){ float lo=255.,hi=0.; for(int i=0;i<16;i++){ lo=min(lo,P[i][k]); hi=max(hi,P[i][k]); } uint a=uint(hi+.5),b=uint(lo+.5); uvec2 r=uvec2(a|(b<<8),0u); if(a==b) return r;
 for(int i=0;i<16;i++){ int q=int((float(a)-P[i][k])/float(a-b)*7.+.5); q=clamp(q,0,7); uint v=q==0?0u:q==7?1u:uint(q+1); int s=16+i*3; if(s<32){ r.x|=v<<uint(s); if(s>29) r.y|=v>>uint(32-s); } else r.y|=v<<uint(s-32); } return r; } ${WHOLE}`;
const SWAP = 'uint be(uint v){ return (v>>24)|((v>>8)&0xff00u)|((v<<8)&0xff0000u)|(v<<24); }';
const ETC = `${HEAD} ${SWAP}
const vec2 T[8]=vec2[8](vec2(2.,8.),vec2(5.,17.),vec2(9.,29.),vec2(13.,42.),vec2(18.,60.),vec2(24.,80.),vec2(33.,106.),vec2(47.,183.));
bool side(int i,int f){ return f==1?(i>>2)>1:(i&3)>1; }
float pickT(vec3 b,int f,bool h,out uint tb,out uint ix){ float best=1e9; for(int t=0;t<8;t++){ float e=0.; uint x=0u; for(int i=0;i<16;i++){ if(side(i,f)!=h) continue; vec3 d=P[i]-b; float s=dot(d,vec3(1.)),g=s<0.?-1.:1.; float a=3.*T[t].x*T[t].x-2.*abs(s)*T[t].x,c=3.*T[t].y*T[t].y-2.*abs(s)*T[t].y; e+=dot(d,d)+min(a,c); int k=(i&3)*4+(i>>2); if(c<a) x|=1u<<uint(k); if(g<0.) x|=65536u<<uint(k); } if(e<best){ best=e; tb=uint(t); ix=x; } } return best; }
uvec2 block(ivec2 p){ grab(p); float best=1e9; uvec2 r=uvec2(0u); for(int f=0;f<2;f++){ vec3 a=vec3(0.),b=vec3(0.); for(int i=0;i<16;i++) if(side(i,f)) b+=P[i]/8.; else a+=P[i]/8.; ivec3 A=ivec3(a/255.*31.+.5),B=ivec3(b/255.*31.+.5),D=B-A; uint hi; vec3 ca,cb;
  if(all(greaterThanEqual(D,ivec3(-4)))&&all(lessThanEqual(D,ivec3(3)))){ uvec3 u=uvec3(A),d=uvec3(D&7); hi=(u.r<<27)|(d.r<<24)|(u.g<<19)|(d.g<<16)|(u.b<<11)|(d.b<<8)|2u; ca=vec3((A<<3)|(A>>2)); cb=vec3((B<<3)|(B>>2)); }
  else { uvec3 u=uvec3(a/255.*15.+.5),v=uvec3(b/255.*15.+.5); hi=(u.r<<28)|(v.r<<24)|(u.g<<20)|(v.g<<16)|(u.b<<12)|(v.b<<8); ca=vec3(u)*17.; cb=vec3(v)*17.; }
  uint t1,t2,x1,x2; float e=pickT(ca,f,false,t1,x1)+pickT(cb,f,true,t2,x2); if(e<best){ best=e; r=uvec2(hi|(t1<<5)|(t2<<2)|uint(f),x1|x2); } } return uvec2(be(r.x),be(r.y)); } ${PAIR}`;
const EAC = `${HEAD} ${SWAP}
const float M[8]=float[8](-3.,-5.,-7.,-9.,2.,4.,6.,8.);
uvec2 chan(int k){ float lo=255.,hi=0.; for(int i=0;i<16;i++){ lo=min(lo,P[i][k]); hi=max(hi,P[i][k]); } float m=clamp(ceil((hi-lo)/17.),1.,15.),b=clamp(floor((lo+hi)*.5+m*.5+.5),0.,255.); uvec2 r=uvec2((uint(b)<<24)|(uint(m)<<20)|(15u<<16),0u);
 for(int i=0;i<16;i++){ float best=1e9; uint v=0u; for(int j=0;j<8;j++){ float e=abs(clamp(b+M[j]*m,0.,255.)-P[i][k]); if(e<best){ best=e; v=uint(j); } } int s=45-((i&3)*4+(i>>2))*3; if(s>=32) r.x|=v<<uint(s-32); else { r.y|=v<<uint(s); if(s>29) r.x|=v>>uint(32-s); } } return uvec2(be(r.x),be(r.y)); } ${WHOLE}`;

export class Packer {
  /** Počítače majú formáty BC, telefóny ETC. Kto nemá ani jeden, ostane pri nestlačených. */
  constructor(renderer) {
    this.r = renderer; const gl = (this.gl = renderer.getContext()), x = (n) => gl.getExtension(n), s = x('WEBGL_compressed_texture_s3tc'), ss = x('WEBGL_compressed_texture_s3tc_srgb'), rg = x('EXT_texture_compression_rgtc'), e = x('WEBGL_compressed_texture_etc'); this.queue = []; this.saved = 0; this.prog = {}; this.sure = new Set(); this.WRAP = { 1000: gl.REPEAT, 1001: gl.CLAMP_TO_EDGE, 1002: gl.MIRRORED_REPEAT }; this.FILTER = { 1003: gl.NEAREST, 1006: gl.LINEAR, 1007: gl.LINEAR_MIPMAP_NEAREST, 1008: gl.LINEAR_MIPMAP_LINEAR };
    this.F = s && ss && rg ? { col: [BC1, s.COMPRESSED_RGB_S3TC_DXT1_EXT, ss.COMPRESSED_SRGB_S3TC_DXT1_EXT], nor: [BC5, rg.COMPRESSED_RED_GREEN_RGTC2_EXT] } : e ? { col: [ETC, e.COMPRESSED_RGB8_ETC2, e.COMPRESSED_SRGB8_ETC2], nor: [EAC, e.COMPRESSED_RG11_EAC] } : null;
  }
  add(t, kind, srgb, size) { if (this.F && size >= 256 && !(size & (size - 1))) this.queue.push({ t, kind, srgb, size }); }
  program(src) {
    if (this.prog[src] !== undefined) return this.prog[src]; const gl = this.gl, p = gl.createProgram(); for (const [k, q] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, src]]) { const h = gl.createShader(k); gl.shaderSource(h, q); gl.compileShader(h); gl.attachShader(p, h); gl.deleteShader(h); } gl.linkProgram(p);
    return (this.prog[src] = gl.getProgramParameter(p, gl.LINK_STATUS) ? { p, u: Object.fromEntries(['tx', 'lod', 'srgb'].map((n) => [n, gl.getUniformLocation(p, n)])) } : null);
  }
  /** Spracuje najviac jednu textúru; volá sa medzi snímkami, aby hra nezasekla. */
  tick() {
    let j; while ((j = this.queue.shift())) if (this.r.properties.get(j.t).__webglTexture) break; if (!j) return false; try { this.run(j); } catch { this.F = null; this.queue.length = 0; } finally { this.r.resetState(); } return true;
  }
  /** Vybaví celý rad naraz, kým je obrazovka zatmená: počas hry by stláčanie brzdilo prvé sekundy. Karta dostane ďalší povrch, až keď dokončí predošlý. */
  async drain(max, gate, off = () => false) {
    const end = performance.now() + max; while (this.queue.length && performance.now() < end && !off()) { if (gate.open()) { if (!this.tick()) return; gate.mark(); } else await new Promise((r) => setTimeout(r, 1)); }
  }
  /** Otázka na chybu alebo vlastnosť zdrží hru, kým karta nedobehne. Preto sa pýta iba pri prvom povrchu každého druhu a veľkosti. */
  run({ t, kind, srgb, size }) {
    const gl = this.gl, [src, lin, s] = this.F[kind], fmt = srgb ? s : lin, P = this.program(src); if (!P) { this.F = null; this.queue.length = 0; return; } const prop = this.r.properties.get(t), old = prop.__webglTexture, half = kind === 'col' ? 8 : 16, levels = Math.log2(size) + 1, top = size / 4, wide = half === 8 ? top / 2 : top, id = `${kind} ${srgb} ${size}`, sure = this.sure.has(id); if (!sure) while (gl.getError());
    const out = gl.createTexture(), fb = gl.createFramebuffer(), buf = gl.createBuffer(), neu = gl.createTexture(); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, neu); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, size, size); for (const [k, v] of [[gl.TEXTURE_WRAP_S, this.WRAP[t.wrapS]], [gl.TEXTURE_WRAP_T, this.WRAP[t.wrapT]], [gl.TEXTURE_MIN_FILTER, this.FILTER[t.minFilter]], [gl.TEXTURE_MAG_FILTER, this.FILTER[t.magFilter]]]) gl.texParameteri(gl.TEXTURE_2D, k, v ?? gl.LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) { gl.bindTexture(gl.TEXTURE_2D, neu); gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, t.anisotropy); }
    gl.bindTexture(gl.TEXTURE_2D, out); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, wide, top); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, wide * top * 16, gl.STREAM_COPY);
    for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(k); gl.colorMask(true, true, true, true); gl.useProgram(P.p); gl.uniform1i(P.u.tx, 0); gl.uniform1i(P.u.srgb, srgb ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, old);
    for (let l = 0; l < levels; l++) {
      const w = Math.max(1, size >> l), b = Math.max(1, w >> 2), pw = half === 8 ? Math.max(1, b >> 1) : b; gl.uniform1i(P.u.lod, l); gl.viewport(0, 0, pw, b); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, pw, b, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, buf); gl.bindTexture(gl.TEXTURE_2D, neu); gl.compressedTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, w, w, fmt, b * b * half, 0); gl.bindTexture(gl.TEXTURE_2D, old);
    }
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(out); gl.deleteBuffer(buf); if (!sure && gl.getError()) { gl.deleteTexture(neu); this.F = null; this.queue.length = 0; return; }
    this.sure.add(id); prop.__webglTexture = neu; gl.deleteTexture(old); t.userData.packed = true; this.saved += size * size * 4 / 3 * (4 - half / 16);
  }
}
