/** Fotograf mapy: beží v prehliadači priamo v hre. Odfotí oblasť zhora v skutočnej grafike a postaví krajinu medzi krajmi z tých istých povrchov a stromov. */
import * as THREE from 'three';
import MAPA from '/src/data/mapa/mapa.json';
import { zones } from '/src/data/index.js';
import { rotKraja } from '/src/world/svet.js';
import { LIST } from '/src/ui/mapa/kralovstvo.js';

const SKLON = 1.02, S = Math.sin(SKLON);
/** Denné svetlo mapy, rovnaké vo všetkých krajoch: [slnko, sila, obloha, zem, sila, odlesky, expozícia]. */
const DEN = ['#fff0d6', 4.6, '#d4e0f4', '#8a7a5c', 2.5, 0.5, 1.12], JAMA = ['#fff0dc', 2.6, '#e4e0f0', '#a89888', 4.4, 0.7, 1.35];
const INAK = { podsvetie: { 6: 0.95 }, priepast: { 6: 0.95 }, baziny: { 1: 5.4, 4: 3.4, 6: 1.12 }, mraz: { 1: 3.6, 4: 2, 6: 0.98 }, pust: { 1: 4, 4: 2.1, 6: 1 }, hrad: { 6: 1.25 }, jaskyna: { 1: 6, 4: 3.6, 6: 1.3 } };
/** Miesta so stropom sa odfotia v reze: čo je vyššie, zmizne. */
const REZ = { pivnica: 2.3, vyhna: 4.2, jaskyna: 3.4 }, KVALITA = { les: 0.4, pust: 0.42, mraz: 0.4, baziny: 0.42, mesto: 0.6 };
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
  g.setZone(id); await povrchy(g); for (const c of g.combat.chars) if (c.view) c.view.group.visible = false; for (const n of g.npcs) n.rig.group.visible = false; g.ext.znacky.clear(); g.beam.visible = false; podrobne(g); for (const o of Object.values(g.ext.svet.hory?.obrysy ?? {})) o.visible = false; for (const o of g.ext.svet.brany.L) o.g.visible = false;
  const s = [...(MAPA.kraje[id] && !MAPA.kraje[id].podzemie || id === 'svadba' || id === 'arena' || id === 'ostrov' ? DEN : JAMA)]; Object.assign(s, INAK[id]); g.renderer.clippingPlanes = REZ[id] ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), REZ[id])] : []; const u = zaber(g, [x, z], w, h, px, s, KVALITA[id] ?? 0.66, rotKraja(id)); g.renderer.clippingPlanes = []; return u;
}

/** Krajina celého sveta: tá istá, ktorú hráč vidí v diaľke, so Skalným vencom, morom a obrysmi krajov. Mesto a hrad na ňu prídu zo svojich záberov. */
export async function krajina(g, px) {
  const [x0, z0, W, H] = LIST; g.setZone('les'); await povrchy(g); const S = g.ext.svet, hory = S.hory.group, von = g.scene.children.filter((o) => o.isLight !== true && o !== g.env.sun.target && o !== hory); for (const o of Object.values(S.hory.obrysy)) o.visible = true; for (const o of S.brany.L) o.g.visible = false; hory.getObjectByName('ostrovcek').visible = false; g.dress(); await povrchy(g); podrobne(g); for (const o of Object.values(S.hory.obrysy)) o.visible = true; for (const o of von) o.visible = false;
  for (const k of S.hory.veniec.kusy) { if (k.blizko) k.blizko.visible = false; k.daleko.visible = true; } g.renderer.setClearColor('#8d8781'); return zaber(g, [x0 + W / 2, z0 + H / 2], W, H, px, DEN, 0.4);
}
/** Čo a ako odfotiť: [oblasť, stred x, stred z, šírka, výška, bodov na meter]. */
export const ZOZNAM = Object.keys(zones).map((id) => {
  const B = zones[id].bounds, v = MAPA.kraje[id] && !MAPA.kraje[id].podzemie; if (v) return id === 'les' ? [id, 0, 0, 360, 360, 3.6] : id === 'pust' ? [id, 0, 0, 250, 250, 4] : [id, 0, 0, 224, 224, id === 'mraz' || id === 'baziny' || id === 'gladiotia' || id === 'bezmena' ? 4.4 : 5];
  const L = B.walk ? B.walk.map((a) => (a.c ? [a.c[0] - a.r, a.c[1] - a.r, a.c[0] + a.r, a.c[1] + a.r] : a.rect)) : [[-(B.r ?? B.x), -(B.r ?? B.z), B.r ?? B.x, B.r ?? B.z]], o = id === 'podsvetie' ? 14 : 5, [a, b, c, d] = [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...L.map((q) => q[i])) + (i < 2 ? -o : o)), sirka = B.walk ? Math.max(c - a, Math.min(d - b, 200)) : c - a; return [id, (a + c) / 2, (b + d) / 2, sirka, d - b, +Math.min(12, (B.walk && c - a > 200 ? 2400 : 720) / Math.max(c - a, d - b)).toFixed(2)];
});
