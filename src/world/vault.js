import * as THREE from 'three';
import { Kit } from './kit.js';

const dummy = { add() {} };
const STYLE = {
  mesto: { wall: 'stone', c: '#e6dccf', roof: 'roof', rc: '#c89a80', wood: '#6a4a30', glow: '#ffb45a' },
  les: { wall: 'rock', c: '#aab09a', roof: 'grass', rc: '#8ea070', wood: '#5a4630', glow: '#8fe0a0' },
  hrad: { wall: 'stone', c: '#cfc6cc', roof: 'slate', rc: '#9aa0b8', wood: '#5a2a28', glow: '#6fbcff' },
  podsvetie: { wall: 'basalt', c: '#c8b8c8', roof: 'basalt', rc: '#a898a8', wood: '#3a2228', glow: '#ff7a40' },
};

/** Komora s truhlicou: tri steny, klenba a okované dvere so zámkom. Predok je v smere +z otočenom o `yaw`. */
export function makeVault(c, map, scene, lights, zone) {
  const S = STYLE[zone] ?? STYLE.hrad, yaw = c.yaw * Math.PI / 180, y = map.heightAt(c.x, c.z), k = new Kit(map, Math.abs(c.x * 7 + c.z) + 3), H = 3.1, s = Math.sin(yaw), q = Math.cos(yaw), W = (u, v) => [c.x + q * u + s * v, c.z - s * u + q * v];
  k.at(c.x, y, c.z, yaw, () => {
    k.box('stone', 0, -0.4, 0.1, 4.2, 0.44, 4.1, '#b8aea6');
    k.box(S.wall, 0, -0.5, -1.72, 4.2, H + 0.5, 0.42, S.c); k.solidBox(0, -1.72, 2.1, 0.21, H);
    for (const e of [1, -1]) {
      k.box(S.wall, e * 1.9, -0.5, 0, 0.42, H + 0.5, 3.5, S.c); k.solidBox(e * 1.9, 0, 0.21, 1.9, H); k.box(S.wall, e * 1.36, -0.5, 1.72, 0.72, H + 0.5, 0.46, S.c); k.solidBox(e * 1.36, 1.72, 0.36, 0.23, H);
      k.cyl(S.wall, e * 1.02, 0, 1.98, 0.17, 0.14, 2.25, S.c, 10); k.box(S.wall, e * 1.02, 2.25, 1.98, 0.42, 0.2, 0.42, S.c); k.box('metal', e * 1.62, 1.3, 2.02, 0.16, 0.34, 0.16, '#4a4240'); k.box('glow', e * 1.62, 1.34, 2.02, 0.1, 0.22, 0.1, S.glow, 0, { vary: 0 }); k.light(e * 1.62, 1.55, 2.2, S.glow, 0.7, false);
    }
    k.box(S.wall, 0, 2.42, 1.72, 2.2, H - 2.42, 0.46, S.c); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42; k.add(S.wall, new THREE.BoxGeometry(0.34, 0.4, 0.5), Math.sin(a) * 1.02, 1.72 + Math.cos(a) * 0.92, 1.86, 0, 0, -a, i === 3 ? '#e8d8a8' : S.c); }
    k.box('metal', 0, 2.5, 2.1, 0.5, 0.5, 0.06, '#d8a850'); k.box('glow', 0, 2.62, 2.12, 0.2, 0.26, 0.06, S.glow, 0.78, { vary: 0 });
    k.light(0, 1.9, -0.6, '#ffcf80', 1, false);
  });
  const walls = k.finish(scene); walls.updateMatrixWorld(true); lights.push(...k.lights);
  // strecha zmizne, keď hrdina vojde dnu, aby kamera videla truhlicu
  const top = new Kit(dummy, 5); if (zone === 'les' || zone === 'podsvetie') { for (let i = 0; i < 9; i++) top.rock((i % 3 - 1) * 1.35, H - 0.32, (Math.floor(i / 3) - 1) * 1.3, 1.05, { solid: false, mat: zone === 'les' ? 'rock' : 'basalt', color: S.c, flat: 0.55 }); } else { top.at(0, 0, 0, 0, () => { top.box(S.wall, 0, H, 0, 4.4, 0.22, 4.1, S.c); top.roofGable(4.1, 3.8, 1.35, H + 0.2, S.roof, S.rc, 0.3); }); }
  const roof = top.finish(scene); roof.position.set(c.x, y, c.z); roof.rotation.y = yaw;
  const d = new Kit(dummy, 9); d.box('wood', 0.79, 0, 0, 1.58, 2.42, 0.13, S.wood); for (const h of [0.35, 1.15, 1.95]) for (const f of [1, -1]) { d.box('metal', 0.79, h, f * 0.075, 1.56, 0.13, 0.03, '#56504e'); for (let i = 0; i < 5; i++) d.add('metal', new THREE.SphereGeometry(0.03, 6, 5), 0.16 + i * 0.31, h + 0.065, f * 0.095, 0, 0, 0, '#c8a050'); }
  d.box('metal', 1.28, 0.98, 0.085, 0.3, 0.42, 0.05, '#d8a850'); d.cyl('metal', 1.28, 1.2, 0.1, 0.06, 0.06, 0.02, '#1a1412', 10); d.box('glow', 1.28, 1.08, 0.115, 0.035, 0.16, 0.01, S.glow, 0, { vary: 0 }); d.add('metal', new THREE.TorusGeometry(0.1, 0.022, 6, 14), 1.28, 0.9, 0.13, 0, 0, 0, '#d8a850');
  const door = new THREE.Group(); door.add(d.finish(scene)); door.position.set(...(([a, b]) => [a, y, b])(W(-0.79, 1.72))); door.rotation.y = yaw; scene.add(door);
  const [dx, dz] = W(0, 1.72), col = map.add({ x: dx, z: dz, hx: 0.85, hz: 0.14, rot: yaw, h: H }); let t;
  return {
    c, x: dx, z: dz, at: W(0, 2.5), get shut() { return t === undefined; },
    open(now) { if (t !== undefined) return; map.removeStatic(col); t = now ? 1 : 0; },
    update(dt, h) { if (t !== undefined) { t = Math.min(1, t + dt * 0.9); door.rotation.y = yaw + 1.75 * (1 - (1 - t) ** 3); } roof.visible = Math.hypot(h.x - c.x, h.z - c.z) > 2.6; },
    remove() { for (const g of [walls, roof, door]) { scene.remove(g); g.traverse((o) => o.geometry?.dispose()); } },
  };
}

/** Truhlica s odklápacím vekom. Vzácna je zo zlatom kovaného tmavého dreva s modrými drahokamami. */
export function makeChest(c, map, scene, { floor = 0 } = {}) {
  const rich = !!c.locked, wood = rich ? '#4a1e24' : '#8a5a34', iron = rich ? '#e0ae4c' : '#5c5856', dark = rich ? '#8a6428' : '#3c3836', k = new Kit(dummy, 21), w = rich ? 1.25 : 1.1, D = 0.72, h = 0.5;
  const S = [w / 0.96, (h + 0.09) / 0.4205, D / 2 / 0.2571], tone = rich ? '#e8a8a0' : '#ffffff'; k.model('treasure_chest', 0, 0, 0, 0, S, null, tone); k.plain = true; k.box('wood', 0, 0.06, 0, w, h, D, wood); k.box('metal', 0, 0, 0, w + 0.06, 0.09, D + 0.06, dark); k.box('metal', 0, h, 0, w + 0.05, 0.07, D + 0.05, iron); k.box('basalt', 0, h - 0.02, 0, w - 0.1, 0.1, D - 0.1, '#1a1210');
  for (const s of [1, -1]) { for (const f of [1, -1]) k.box('metal', s * (w / 2 - 0.02), 0.02, f * (D / 2 - 0.02), 0.12, h + 0.04, 0.12, iron); k.box('metal', s * w * 0.2, 0.05, 0, 0.09, h, D + 0.05, iron); k.add('metal', new THREE.TorusGeometry(0.09, 0.02, 6, 14), s * (w / 2 + 0.05), 0.34, 0, 0, Math.PI / 2, 0, dark); }
  k.plain = false; k.add('metal', new THREE.SphereGeometry(0.5, 18, 8).scale(w * 0.84, 0.2, D * 0.78), 0, h - 0.03, 0, 0, 0, 0, '#c8902c'); for (let i = 0; i < 16; i++) k.cyl('metal', Math.sin(i * 2.4) * w * 0.36, h + 0.06 + (i % 3) * 0.015, Math.cos(i * 1.7) * D * 0.3, 0.05, 0.05, 0.014, '#ffcf50', 10);
  const l = new Kit(dummy, 22), r0 = D / 2; l.model('treasure_chest_lid', 0, -h - 0.09, r0, 0, S, null, tone); l.plain = true;
  const half = (r, len, col, mat, x = 0) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(-r, 0); const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -len / 2).rotateY(Math.PI / 2).scale(1, 0.82, 1); l.add(mat, g, x, 0, D / 2, 0, 0, 0, col); };
  half(r0, w, wood, 'wood'); for (const x of [-(w / 2 - 0.05), -w * 0.2, w * 0.2, w / 2 - 0.05]) half(r0 + 0.03, 0.1, iron, 'metal', x);
  l.box('metal', 0, -0.13, D + 0.03, 0.2, 0.24, 0.05, iron); l.plain = false; if (rich) for (const x of [-0.32, 0, 0.32]) l.add('glow', new THREE.OctahedronGeometry(0.055), x, x ? 0.16 : 0.0, D + (x ? -0.05 : 0.07), 0, 0, 0, '#58b8ff', { vary: 0 });
  const g = new THREE.Group(), lid = l.finish(scene), y = map.heightAt(c.x, c.z) + floor; g.add(k.finish(scene)); g.add(lid); lid.position.set(0, h + 0.09, -D / 2); g.position.set(c.x, y, c.z); g.rotation.y = c.yaw * Math.PI / 180;
  const off = rich ? -0.95 : 0, a = g.rotation.y; g.position.x += Math.sin(a) * off; g.position.z += Math.cos(a) * off; scene.add(g);
  map.add({ x: g.position.x, z: g.position.z, hx: w / 2 + 0.05, hz: D / 2 + 0.05, rot: a, h: 0.9 }); let t;
  return { c, x: g.position.x, z: g.position.z, y, group: g, open(now) { t = now ? 1 : 0; }, update(dt) { if (t !== undefined && t <= 1) { t = Math.min(1.001, t + dt * 1.4); lid.rotation.x = -1.9 * (1 - (1 - Math.min(1, t)) ** 3); } }, remove() { scene.remove(g); g.traverse((o) => o.geometry?.dispose()); } };
}
