/** Fotograf mapy: beží v prehliadači priamo v hre. Odfotí oblasť zhora v skutočnej grafike a postaví krajinu medzi krajmi z tých istých povrchov a stromov. */
import * as THREE from 'three';
import MAPA from '/src/data/mapa/mapa.json';
import { zones } from '/src/data/index.js';
import { fbm, rng } from '/src/core/math.js';
import { liquid, terrain, trees } from '/src/world/kit.js';
import { rotKraja } from '/src/world/svet.js';
import { KRAJINA, LIST, POLOHA } from '/src/ui/mapa/kralovstvo.js';
import { rimAt } from '/src/world/forest.js';

const SKLON = 1.02, S = Math.sin(SKLON), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Denné svetlo mapy, rovnaké vo všetkých krajoch: [slnko, sila, obloha, zem, sila, odlesky, expozícia]. */
const DEN = ['#fff0d6', 4.6, '#d4e0f4', '#8a7a5c', 2.5, 0.5, 1.12], JAMA = ['#fff0dc', 2.6, '#e4e0f0', '#a89888', 4.4, 0.7, 1.35];
const INAK = { podsvetie: { 6: 0.95 }, priepast: { 6: 0.95 }, baziny: { 1: 5.4, 4: 3.4, 6: 1.12 }, mraz: { 1: 3.6, 4: 2, 6: 0.98 }, pust: { 1: 4, 4: 2.1, 6: 1 }, hrad: { 6: 1.25 } };
/** Miesta so stropom sa odfotia v reze: čo je vyššie, zmizne. */
const REZ = { pivnica: 2.3, vyhna: 4.2 }, KVALITA = { les: 0.4, pust: 0.42, mraz: 0.4, baziny: 0.42, mesto: 0.6 };
const cakaj = (t) => new Promise((r) => { setTimeout(r, t); });

/** Záber zhora: `w` × `h` metrov okolo bodu (x, z), výsledok má `px` bodov na meter. Zvislý smer sa natiahne, aby meter na zemi bol všade rovnaký. */
function zaber(g, [x, z], w, h, px, svetlo, kvalita, rot = 0) {
  const R = g.renderer, k = Math.min(2, 4096 / Math.max(w, h) / px), W = Math.round(w * px), H = Math.round(h * px), cam = new THREE.OrthographicCamera(-w / 2, w / 2, h * S / 2, -h * S / 2, 1, 1600), L = g.env.sun, c = L.shadow.camera, [a, b, d, e, f, q, o] = svetlo, r = Math.hypot(w, h) * 0.56;
  const sever = new THREE.Vector3(0, 1, 0); cam.position.set(0, S * 700, Math.cos(SKLON) * 700).applyAxisAngle(sever, -rot); cam.position.x += x; cam.position.z += z; cam.lookAt(x, 0, z); cam.updateMatrixWorld();
  L.color.set(a); L.intensity = b; g.env.hemi.color.set(d); g.env.hemi.groundColor.set(e); g.env.hemi.intensity = f; g.scene.environmentIntensity = q; R.toneMappingExposure = o; g.scene.fog.density = 0; g.env.sky.visible = false;
  L.castShadow = true; const s = new THREE.Vector3(-0.5, 0.95, 0.34).normalize().applyAxisAngle(sever, -rot); L.target.position.set(x, 0, z); L.position.copy(L.target.position).addScaledVector(s, 500); L.target.updateMatrixWorld(); L.updateMatrixWorld(); c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 1100; c.updateProjectionMatrix(); L.shadow.normalBias = 0.12; if (L.shadow.mapSize.x !== 4096) { L.shadow.mapSize.set(4096, 4096); L.shadow.map?.dispose(); L.shadow.map = null; }
  R.setPixelRatio(1); R.setSize(Math.round(W * k), Math.round(H * k), false); R.render(g.scene, cam); const p = document.createElement('canvas'); p.width = W; p.height = H; const t = p.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(R.domElement, 0, 0, W, H); return p.toDataURL('image/webp', kvalita);
}
/** Pripraví hru: podrobné povrchy, žiadny pohyb. */
export async function start(g) {
  g.fast = true; g.setQuality('high'); g.gfx.grass = 0.4; g.loop = () => {}; await g.begin({ side: {}, flags: {}, hero: 'gadin', zone: 'mesto', step: 20 }); for (let i = 0; i < 80 && g.dialogue.active; i++) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance();
}
async function povrchy(g) { await g.ready; for (let i = 0; i < 12; i++) { await cakaj(80); g.skins.packer.tick(); } }
/** Stredná podrobnosť bez ohľadu na vzdialenosť od kamery. */
function podrobne(g) { g.meshes.eye.set(1e9, 0, 0); g.meshes.update(new THREE.Vector3(0, 20, 0)); g.scene.traverse((o) => { if (o.userData.lod) { o.visible = true; o.geometry = o.userData.lod[1] ?? o.userData.lod[0]; } if (o.userData.tile) o.geometry = o.userData.tile[0]; }); }

export async function oblast(g, id, x, z, w, h, px) {
  g.setZone(id); await povrchy(g); for (const c of g.combat.chars) if (c.view) c.view.group.visible = false; for (const n of g.npcs) n.rig.group.visible = false; g.ext.znacky.clear(); g.beam.visible = false; podrobne(g); for (const o of Object.values(g.ext.svet.hory?.obrysy ?? {})) o.visible = false;
  const s = [...(MAPA.kraje[id] && !MAPA.kraje[id].podzemie || id === 'svadba' || id === 'arena' ? DEN : JAMA)]; Object.assign(s, INAK[id]); g.renderer.clippingPlanes = REZ[id] ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), REZ[id])] : []; const u = zaber(g, [x, z], w, h, px, s, KVALITA[id] ?? 0.66, rotKraja(id)); g.renderer.clippingPlanes = []; return u;
}

/** Vzdialenosť bodu od najbližšej cesty medzi krajmi. */
const usek = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
/** Zaoblené ohyby ciest. */
const hladka = (p) => { const o = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const a = i === 1 ? p[0] : [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2], b = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; for (let t = 0.125; t <= 1; t += 0.125) o.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * p[i][0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * p[i][1] + t * t * b[1]]); } o.push(p.at(-1)); return o; };

export async function krajina(g, px) {
  const [x0, z0, W, H] = LIST, cx = x0 + W / 2, cz = z0 + H / 2, V = Math.max(W, H) + 130, E = x0 + W - 316, r = rng(77), C = MAPA.spoje.map(hladka), J = MAPA.kraje.podsvetie, n = (x, z, k, o = 3) => fbm(x * k + 90, z * k + 90, o);
  const cesta = (x, z) => { let d = 99; for (const p of C) for (let i = 1; i < p.length; i++) d = Math.min(d, usek(x, z, p[i - 1], p[i])); return d; };
  const krajov = (x, z) => { let e = 60; for (const id of KRAJINA) { const [a, b] = POLOHA[id], B = zones[id].bounds, X = x - a, Z = z - b, d = Math.hypot(X, Z); e = Math.min(e, Math.max(0, id === 'les' ? d - rimAt(X, Z) : B.r ? d - B.r : Math.hypot(Math.max(0, Math.abs(X) - B.x), Math.max(0, Math.abs(Z) - B.z)))); } return e; };
  const more = (x, z) => { const w = (n(x, z, 0.03) - 0.5) * 26, a = Math.hypot((x + 262) / 1.45, z - 188) - 58 + w, b = Math.min(...[[-330, 74, -306, 82], [-306, 82, -292, 94], [-292, 94, -285, 110], [-285, 110, -278, 128], [-278, 128, -266, 150]].map(([p, q, s, t]) => usek(x, z, [p, q], [s, t]))) - 5 + w * 0.12, c = Math.max(-150 - 1e3, usek(x, z, [-242, 206], [-138, 206]) - 27); return Math.min(a, b, c); };
  const okolo = (id, a, b) => (x, z) => { const [p, q] = POLOHA[id]; return smooth(b, a, Math.hypot(x - p, z - q) + (n(x, z, 0.02) - 0.5) * 60); }, zima = okolo('mraz', 118, 176), mocar = okolo('baziny', 88, 150), skaly = okolo('hrad', 96, 136), sucho = okolo('pust', 122, 178), piesok = new THREE.Color('#e2cfa2');
  const polia = MAPA.polia.map(([x, z, w, h, a, c]) => ({ x, z, w, h, c: Math.cos(a), s: Math.sin(a), k: new THREE.Color(c) })), pole = (x, z) => { for (const p of polia) { const X = x - p.x, Z = z - p.z, u = X * p.c + Z * p.s, v = -X * p.s + Z * p.c; if (Math.abs(u) < p.w / 2 && Math.abs(v) < p.h / 2) return [p, u, v]; } return null; };
  const podhradie = (x, z) => Math.hypot((x - J.pos[0]) / (J.podzemie[0] + 8), (z - J.pos[1]) / (J.podzemie[1] + 8));
  // hory: na severe a severozápade, na okrajoch a okolo podsvetia; pri krajoch a cestách klesnú
  const hora = (x, z) => { const s = Math.max(smooth(-232, -330, z), smooth(-96, -170, x) * smooth(-116, -190, z), smooth(266 + E, 330 + E, x) * smooth(80, -20, z), smooth(-282, -330, x) * smooth(60, 0, z), smooth(1.75, 1.1, podhradie(x, z)) * 0.7, smooth(90, 150, x) * smooth(-70, -130, z) * 0.55); return s * smooth(2, 26, krajov(x, z)) * smooth(4, 26, cesta(x, z)); };
  const vyska = (x, z) => { const m = more(x, z); if (m < 0) return -Math.min(9, -m * 0.5) - 0.4; const h = hora(x, z), hreb = 1 - Math.abs(n(x, z, 0.017, 4) * 2 - 1), kr = smooth(0, 14, krajov(x, z)); return Math.min(m * 0.3, 0.3 + Math.max(0, (n(x, z, 0.022) - 0.35) * 9 * kr) + sucho(x, z) * kr * (1 - Math.abs(Math.sin(x * 0.045 + z * 0.07 + n(x, z, 0.02) * 9))) * 7 + h * (1 - sucho(x, z) * 0.75) * (hreb ** 1.8 * 74 + n(x, z, 0.06, 3) * 14)); };
  const biele = new THREE.Color('#ffffff'), bahno = new THREE.Color('#a8b078'), modry = new THREE.Color(), ladovy = new THREE.Color('#c4d8f0'), T = new Map(), hm = (x, z) => { const k = `${x},${z}`; let v = T.get(k); if (v === undefined) T.set(k, (v = vyska(x + cx, z + cz))); return v; };
  const zem = terrain({ size: V, seg: Math.round(V / 2), layers: ['grass', 'trail', 'rock', 'snow'], height: hm, weights: (X, Z, ny, y) => {
    const x = X + cx, z = Z + cz, f = (n(x, z, 0.3, 2) - 0.5), sn = Math.max(zima(x, z), smooth(30, 44, y + f * 10)), c = smooth(4.2, 2.6, cesta(x, z) + f * 1.6) * (1 - sn * 0.5), m = more(x, z), pl = smooth(7, 2, m + f * 4), rk = Math.max(smooth(0.84, 0.66, ny), skaly(x, z) * 0.95) * (1 - c), P = pole(x, z), or = P ? 0.35 * (Math.sin(P[2] * 1.5) > 0 ? 1 : 0.3) : 0, d = Math.max(c, pl * 0.9, or, sucho(x, z)); const s2 = sn * (1 - rk * 0.75) * (1 - c), k = Math.max(0, 1 - rk - s2); return [k * (1 - d), k * d, rk, s2]; },
  tint: (c, X, Z) => { const x = X + cx, z = Z + cz, P = cesta(x, z) > 5 && pole(x, z); if (P) { const kraj2 = Math.min(P[0].w / 2 - Math.abs(P[1]), P[0].h / 2 - Math.abs(P[2])); c.copy(P[0].k).multiplyScalar(kraj2 < 1.6 ? 0.8 : 2.1); return; } c.copy(biele).lerp(bahno, mocar(x, z)); const su = sucho(x, z); if (su > 0) c.lerp(modry.copy(piesok).multiplyScalar(cesta(x, z) < 3 ? 1.7 : 2.2), su); const s = zima(x, z); if (s > 0) c.lerp(modry.set('#f0f6ff').lerp(ladovy, smooth(0.45, 0.7, n(x, z, 0.05)) * 0.6), s); } });
  const G = new THREE.Group(); zem.position.set(cx, 0, cz); G.add(zem);
  const voda = liquid(new THREE.PlaneGeometry(V, V).rotateX(-Math.PI / 2), 'water'); voda.position.set(cx, -0.5, cz); voda.material.color.set('#12505e'); voda.material.emissiveIntensity = 0.32; voda.material.opacity = 0.93; voda.receiveShadow = true; G.add(voda);
  const L = [], B = []; for (let z = z0 - 20; z < z0 + H + 30; z += 5.6) for (let x = x0 - 20; x < x0 + W + 20; x += 5.6) {
    const a = x + (r() - 0.5) * 5, b = z + (r() - 0.5) * 5, y = vyska(a, b), h = hora(a, b), les = n(a, b, 0.012, 3), q = r(); if (cesta(a, b) < 5 || more(a, b) < 7 || pole(a, b) || krajov(a, b) < 3 || y > 34 || podhradie(a, b) < 0.96 || sucho(a, b) > q * 0.7 + 0.12) continue; const s = zima(a, b), hus = smooth(0.42, 0.56, les) * 0.92 + 0.05 + smooth(150, 110, Math.hypot(a, b)) * 0.5; if (q > hus * (1 - skaly(a, b) * 0.9) * (1 - h * 0.35) * (b > 118 && a > 60 ? 0.35 : 1)) continue; (s > 0.5 ? B : L).push([a, y, b, 0.85 + r() * 0.75, r(), 0]); }
  g.setZone('les'); await povrchy(g); const von = g.scene.children.filter((o) => o.isLight !== true && o !== g.env.sun.target); for (const o of von) o.visible = false; G.add(trees(L), trees(B, { white: true })); g.scene.add(G); g.dress(); await povrchy(g); for (const o of von) o.visible = false; podrobne(g); for (const o of von) o.visible = false;
  const u = zaber(g, [cx, cz], W, H, px, DEN, 0.4); g.scene.remove(G); return u;
}
/** Čo a ako odfotiť: [oblasť, stred x, stred z, šírka, výška, bodov na meter]. */
export const ZOZNAM = Object.keys(zones).map((id) => {
  const B = zones[id].bounds, v = MAPA.kraje[id] && !MAPA.kraje[id].podzemie; if (v) return id === 'les' ? [id, 0, 0, 360, 360, 3.6] : [id, 0, 0, 224, 224, id === 'mraz' || id === 'baziny' || id === 'pust' ? 4.4 : 5];
  const L = B.walk ? B.walk.map((a) => (a.c ? [a.c[0] - a.r, a.c[1] - a.r, a.c[0] + a.r, a.c[1] + a.r] : a.rect)) : [[-(B.r ?? B.x), -(B.r ?? B.z), B.r ?? B.x, B.r ?? B.z]], o = id === 'podsvetie' ? 14 : 5, [a, b, c, d] = [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...L.map((q) => q[i])) + (i < 2 ? -o : o)), sirka = B.walk ? Math.max(c - a, Math.min(d - b, 200)) : c - a; return [id, (a + c) / 2, (b + d) / 2, sirka, d - b, +Math.min(12, (B.walk && c - a > 200 ? 2400 : 720) / Math.max(c - a, d - b)).toFixed(2)];
});
