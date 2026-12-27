import { BufferAttribute, BufferGeometry, MeshDepthMaterial } from 'three';
import { RIGS } from './rig.js';

/** Tieň postavy. Telo, tvár a vlasy sú na obraze tri kreslenia s rôznym povrchom, do tieňa stačí jedno: záleží v ňom iba na tvare. Spojený tvar majú spoločný všetky postavy toho istého druhu.
    Vlastné materiály bránia tomu, aby sa jeden spoločný pri každej postave prepínal medzi pevným a ohybným telom; prehliadač by pri tom zakaždým znova hľadal program pre kartu. */
const BODY = new MeshDepthMaterial(), FACE = new MeshDepthMaterial(), solid = (m) => !(m.material.alphaTest > 0 || m.material.alphaToCoverage);
const own = (m) => { if (m.customDepthMaterial === undefined && solid(m)) m.customDepthMaterial = m.geometry.morphAttributes.position ? FACE : BODY; };

/** Jedna sieť z viacerých, iba s polohou a kosťami. */
export function fuse(list) {
  const N = list.reduce((s, g) => s + g.attributes.position.count, 0), I = list.reduce((s, g) => s + g.index.count, 0), p = new Float32Array(N * 3), b = new Uint16Array(N * 4), w = new Uint16Array(N * 4), ix = N < 65535 ? new Uint16Array(I) : new Uint32Array(I); let at = 0, o = 0;
  for (const g of list) {
    const { position: P, skinIndex: B, skinWeight: W } = g.attributes, n = P.count, k = W.normalized ? 65535 / (W.array.BYTES_PER_ELEMENT > 1 ? 65535 : 255) : 65535; p.set(P.array, at * 3); b.set(B.array, at * 4); for (let i = 0; i < n * 4; i++) w[at * 4 + i] = Math.round(W.array[i] * k);
    const a = g.index.array; for (let i = 0; i < a.length; i++) ix[o++] = a[i] + at; at += n;
  }
  const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(p, 3)); q.setAttribute('skinIndex', new BufferAttribute(b, 4)); q.setAttribute('skinWeight', new BufferAttribute(w, 4, true)); q.setIndex(new BufferAttribute(ix, 1)); q.boundingSphere = list[0].boundingSphere; return q;
}
const plain = (g) => g.index && g.attributes.skinIndex && g.attributes.skinWeight && !g.attributes.position.isInterleavedBufferAttribute && g.drawRange.start === 0 && g.drawRange.count === Infinity;
/** Spojený tvar k práve použitým dielom, alebo `null`, kým ešte nie je pripravený. */
const LEFT = { n: 0 };
function shape(rig, fine) {
  const C = (rig.cast ??= { seen: [], parts: [], geo: null, fine: null }), kids = rig.group.children; let same = C.fine === fine && C.seen.length === kids.length; for (let i = 0; same && i < kids.length; i++) same = C.seen[i] === (kids[i].visible && kids[i].castShadow ? kids[i].geometry : null);
  if (same) return C.geo; if (LEFT.n <= 0) return null; const main = rig.mesh; C.fine = fine; C.seen = kids.map((m) => (m.visible && m.castShadow ? m.geometry : null)); C.parts = kids.filter((m) => m !== main && m.isSkinnedMesh && m.visible && m.castShadow && plain(m.geometry) && !(fine && !solid(m))); C.geo = null;
  if (!C.parts.length || !main.visible || !plain(main.geometry)) return null; const all = [main, ...C.parts].map((m) => m.geometry), key = all.map((g) => g.id).join(), made = (main.geometry.userData.casts ??= new Map());
  if (!made.has(key)) { LEFT.n--; const q = fuse(all); made.set(key, q); main.geometry.addEventListener('dispose', () => { q.dispose(); made.delete(key); }); } return (C.geo = made.get(key));
}
const busy = [];
/** Zapojí spájanie do kreslenia tieňov: výmena platí iba počas neho, obraz sa kreslí z pôvodných dielov. */
export function castTogether(renderer) {
  const map = renderer.shadowMap, draw = map.render; map.render = function (lights, scene, camera) {
    if (!map.enabled || !lights.length || !(map.autoUpdate || map.needsUpdate)) return draw.call(map, lights, scene, camera); LEFT.n = 2; const fine = lights[0].shadow.mapSize.x > 4096;
    for (const r of RIGS) { if (r.off || !r.group.visible) continue; if (!r.ownCast) { r.ownCast = true; for (const m of r.group.children) if (m.isSkinnedMesh) own(m); } const g = shape(r, fine); if (!g) continue; r.cast.was = r.mesh.geometry; r.mesh.geometry = g; for (const m of r.cast.parts) m.castShadow = false; busy.push(r); }
    try { draw.call(map, lights, scene, camera); } finally { for (const r of busy) { r.mesh.geometry = r.cast.was; for (const m of r.cast.parts) m.castShadow = true; } busy.length = 0; }
  };
}
