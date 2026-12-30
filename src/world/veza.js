import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { Kit } from './kit.js';
import { PRIEHLAD, prederav } from './priehlad.js';

const TAU = Math.PI * 2, dummy = { add() {} }, wrap = (a) => ((a % TAU) + TAU) % TAU, near = (a) => wrap(a + Math.PI) - Math.PI;
/** Rozmery veže: vonkajší a vnútorný múr, stredný stĺp, zvonica, vodorovná podesta pri dverách a otvor schodiska v podlahe zvonice. */
export const DIM = { RO: 3.2, RI: 2.75, RC: 0.42, RB: 3.55, TURNS: 4, FLAT: 1.15, DOOR: 0.55, GAP: 0.72, HOLE: 3.54, WELL: 2.5, HEAD: 4.2 };
/** Srdce zvona: v pláte visí `os` pod hriadeľom, je dlhé `dlzka` a najviac po `max` sa vychýli, kým sa oprie o obrubu. */
export const SRDCE = { os: 0.46, dlzka: 0.86, gula: 0.115, max: 0.4 };
/** Vychýlenie srdca voči zvonu: zaostáva za ním, no cez stenu nikdy neprejde. */
export const srdce = (a) => Math.max(-SRDCE.max, Math.min(SRDCE.max, -a * 0.8));
/** Vonkajší a vnútorný obrys zvona zhora nadol: [polomer, výška]. */
export const PLAST = { von: [[0.02, -0.26], [0.2, -0.265], [0.33, -0.3], [0.4, -0.38], [0.425, -0.5], [0.44, -0.72], [0.47, -0.95], [0.53, -1.16], [0.62, -1.33], [0.715, -1.45], [0.74, -1.5]], dnu: [[0.715, -1.52], [0.64, -1.45], [0.56, -1.33], [0.48, -1.16], [0.42, -0.95], [0.385, -0.72], [0.365, -0.5], [0.32, -0.4], [0.02, -0.37]] };
const { RO, RI, RC, RB, TURNS, FLAT, DOOR, GAP, HOLE, WELL, HEAD } = DIM, SPAN = TAU * TURNS, END = FLAT + SPAN;

/** Točité schodisko. Bod má v pôdoryse viac výšok nad sebou, správna je tá najbližšia k doterajšej výške postavy. Uhol `f` sa meria od začiatku podesty. */
export class Spiral {
  constructor({ pos: [x, z], top, door = 90, y0 = 0 }, allow = () => true) { this.y0 = y0; this.x = x; this.z = z; this.top = top; this.a0 = door * Math.PI / 180 - DOOR; this.allow = allow; this.in = new WeakSet(); }
  polar(p) { const dx = p.x - this.x, dz = p.z - this.z; return [Math.hypot(dx, dz), wrap(Math.atan2(dx, dz) - this.a0)]; }
  at(r, f) { const a = f + this.a0; return { x: this.x + Math.sin(a) * r, z: this.z + Math.cos(a) * r }; }
  /** Výška schodov po natočení `t` od spodku. */
  rise(t) { return this.top * clamp((t - FLAT) / SPAN, 0, 1); }
  /** Najbližšie schody k výške `y` v smere `f`. */
  step(f, y) { let best = 0, d = Infinity; for (let k = 0; f + k * TAU <= END + 1e-6; k++) { const h = this.rise(f + k * TAU), e = Math.abs(h - y); if (e < d) { d = e; best = h; } } return best; }
  /** Vyzerá smer `f` v podlahe zvonice ako otvor schodiska? */
  hole(f) { return wrap(FLAT - f) < HOLE; }
  floor(p, y = p.y) { const [r, f] = this.polar(p), v = y - this.y0; return this.y0 + (v > this.top - 0.75 && (r > WELL || !this.hole(f)) ? this.top : this.step(f, v)); }
  has(p) { return this.in.has(p); }
  /** Udrží postavu vo veži alebo mimo nej; prejsť sa dá iba dverami. Vráti true, keď je dnu. */
  resolve(p, rad) {
    let [d, f] = this.polar(p); const y = p.y - this.y0; if (d > RO + 1.6) { this.in.delete(p); return false; } const r = Math.min(rad, 0.42), gate = Math.abs(near(f - DOOR)) * d < GAP - r * 0.5 && y < 0.6, set = (q, g) => { const o = this.at(q, g); p.x = o.x; p.z = o.z; d = q; f = wrap(g); };
    if (!this.allow(p)) { this.in.delete(p); if (d < RO + r) set(RO + r, f); return false; }
    if (gate) { if (d < (RO + RI) / 2) this.in.add(p); else this.in.delete(p); if (!this.in.has(p)) return false; } else if (!this.in.has(p)) { if (d < RI - 0.3 && y > 0.6) this.in.add(p); else { if (d < RO + r) set(RO + r, f); return false; } }
    const up = y > this.top - 0.75, lim = up ? RB : RI; if (!gate && d > lim - r) set(lim - r, f); if (d < (up ? 0.6 : RC) + r) set((up ? 0.6 : RC) + r, f);
    if (up) { // zábradlie okolo otvoru: od strany, kde sú schody hlboko, sa doň vstúpiť nedá
      if (this.hole(f) && y - this.step(f, y) > 0.6 && d < WELL + r) { const out = WELL + r - d, side = wrap(f - (FLAT - HOLE)) * d; if (side < out) set(d, FLAT - HOLE - 0.02); else set(WELL + r, f); }
    } else if (Math.abs(this.step(f, y) - y) > 0.75) set(d, f > Math.PI ? 0.02 : TAU - 0.02); // stena pod prvým oblúkom schodov
    return true;
  }
}

/** Výsek medzikružia medzi dvoma uhlami a výškami. */
export function wedge(r0, r1, a0, a1, y0, y1, n = 1) {
  const s = new THREE.Shape(), P = (r, a) => [Math.sin(a) * r, -Math.cos(a) * r]; for (let i = 0; i <= n; i++) { const q = P(r1, a0 + (a1 - a0) * i / n); i ? s.lineTo(...q) : s.moveTo(...q); } for (let i = n; i >= 0; i--) s.lineTo(...P(r0, a0 + (a1 - a0) * i / n));
  return new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0);
}
/** Polomer kolesa, na ktorom visí lano. */
export const KOLESO = 0.62;
const S = '#f0e8dc', D = '#d8ccbc', STEP = TAU / 24;

/** Kamenná veža vedľa kostola: plášť, vnútro s točitými schodmi a otvorená zvonica so zvonom. */
export function buildVeza(scene, def, lights) {
  const sp = new Spiral(def), { x, z, top: T, a0 } = sp, all = [], piece = (fn, seed) => { const k = new Kit(dummy, seed); fn(k); const g = k.finish(scene); g.position.set(x, 0, z); all.push(g); return [g, k]; }, gd = a0 + DOOR, half = GAP / RO;
  // plášť s otvorom pre dvere, lizény, rímsy a štrbinové okná
  const [shell] = piece((k) => {
    const cyl = (r0, r1, h, y, a = 0, l = TAU, c = S) => { const g = new THREE.CylinderGeometry(r1, r0, h, 32, 1, true, a, l), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * l * r0, u.getY(i) * h); k.add('stone', g, 0, y + h / 2, 0, 0, 0, 0, c, { uv: false }); };
    cyl(RO, RO, 2.4, 0, gd + half, TAU - half * 2); cyl(RO, RO, T - 3.6, 2.4); cyl(RO, RB + 0.35, 1.2, T - 1.2); for (let i = 1; i < 4; i++) k.add('stone', new THREE.TorusGeometry(RO + 0.02, 0.13, 6, 36).rotateX(Math.PI / 2), 0, i * T / 4, 0, 0, 0, 0, D);
    for (let i = 0; i < 6; i++) { const a = gd + 0.62 + i * (TAU - 1.24) / 5; k.at(Math.sin(a) * RO, 0, Math.cos(a) * RO, a, () => { k.box('stone', 0, -0.4, 0, 0.7, 6.4, 0.75, D); k.box('stone', 0, 6, -0.1, 0.62, 5.4, 0.45, D); }); }
    for (const [i, y] of [4.6, 6.2, 9, 12.6].entries()) for (const o of [0, 2.1, 4.2]) { const a = gd + o + i * 0.5 + 0.2; k.at(Math.sin(a) * RO, y, Math.cos(a) * RO, a, () => { k.box('glow', 0, 0, 0, 0.26, 1.15, 0.05, '#ffb35a'); for (const s of [1, -1]) k.box('stone', s * 0.22, -0.08, 0.02, 0.16, 1.32, 0.12, D); k.box('stone', 0, 1.15, 0.02, 0.6, 0.16, 0.14, D); }); }
    k.at(Math.sin(gd) * RO, 0, Math.cos(gd) * RO, gd, () => { for (const s of [1, -1]) k.box('stone', s * (GAP + 0.1), -0.1, -0.1, 0.32, 2.45, 0.55, D); k.add('stone', new THREE.TorusGeometry(GAP + 0.1, 0.17, 7, 20, Math.PI).scale(1, 0.75, 1), 0, 2.32, 0.05, 0, 0, 0, D); k.box('metal', 0, 3.15, 0.08, 0.1, 0.62, 0.05, '#d8b050'); k.box('metal', 0, 3.45, 0.08, 0.36, 0.1, 0.05, '#d8b050'); });
  }, 31);
  // dvere otvorené dovnútra a podlaha
  piece((k) => { k.add('stone', new THREE.CylinderGeometry(RO + 0.05, RO + 0.1, 0.5, 32), 0, -0.21, 0, 0, 0, 0, D); k.at(Math.sin(gd) * (RO + 0.5), 0, Math.cos(gd) * (RO + 0.5), gd, () => k.box('stone', 0, -0.12, 0, 1.9, 0.16, 1.1, D)); }, 32);
  // vnútorný múr je otočený dovnútra, preto bližšia polovica kamere nebráni vo výhľade na schody
  const [inner, ik] = piece((k) => {
    const wall = (h, y, a, l) => { const g = new THREE.CylinderGeometry(RI, RI, h, 40, 1, true, a, l), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * l * RI, u.getY(i) * h); const ix = [...g.index.array]; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); k.add('stone', g, 0, y + h / 2, 0, 0, 0, 0, '#d8cdbf', { uv: false }); };
    wall(2.4, 0, gd + half, TAU - half * 2); wall(T - 2.6, 2.4, 0, TAU); k.cyl('stone', 0, 0, 0, RC, RC, T - 0.2, '#e4d8c8', 16); k.add('stone', wedge(RC, RI, a0 - 0.05, a0, 0, 3.3), 0, 0, 0, 0, 0, 0, '#c8bcac');
    for (let i = 0; i < 6; i++) { const t = FLAT + 1.4 + i * SPAN / 7.2, a = t + a0, y = sp.rise(t) + 1.95; k.at(Math.sin(a) * (RI - 0.12), 0, Math.cos(a) * (RI - 0.12), a, () => k.torch(0, y, 0)); } k.light(0, 0, 0, '#ffb060', 0, false);
    for (let i = 0; i < 9; i++) { const t = FLAT + 2.6 + i * SPAN / 11, a = t + a0; k.at(Math.sin(a) * (RI - 0.03), sp.rise(t) + 1.2, Math.cos(a) * (RI - 0.03), a, () => { k.add('stone', new THREE.PlaneGeometry(0.52, 1.3), 0, 0.5, 0.01, 0, Math.PI, 0, '#b8ab9a'); k.add('glow', new THREE.PlaneGeometry(0.24, 1.0), 0, 0.5, -0.01, 0, Math.PI, 0, '#b8cfe8'); }); }
  }, 33);
  // schody sú v poradí zdola, aby sa horné oblúky dali dočasne nekresliť
  const [stairs] = piece((k) => { const flat = Math.ceil(FLAT / STEP); for (let i = 0; i < flat; i++) k.add('stone', wedge(RC, RI, a0 + i * FLAT / flat, a0 + (i + 1) * FLAT / flat, -0.1, 0.03), 0, 0, 0, 0, 0, 0, '#cfc3b3'); for (let i = 0; i < TURNS * 24; i++) { const h = (i + 1) * T / (TURNS * 24); k.add('stone', wedge(RC, RI, a0 + FLAT + i * STEP, a0 + FLAT + (i + 1) * STEP + 0.012, h - 0.3, h - 0.02), 0, 0, 0, 0, 0, 0, i % 2 ? '#d6cabb' : '#cbbfaf'); } }, 34);
  // zvonica: podlaha s otvorom, zábradlie, osem pilierov s oblúkmi, trám a ihlanová strecha
  const [loft] = piece((k) => {
    k.add('stone', wedge(WELL, RB + 0.35, 0, TAU / 2, T - 0.22, T, 18), 0, 0, 0, 0, 0, 0, '#d2c6b6'); k.add('stone', wedge(WELL, RB + 0.35, TAU / 2, TAU, T - 0.22, T, 18), 0, 0, 0, 0, 0, 0, '#d2c6b6'); k.add('stone', wedge(0.05, WELL, a0 + FLAT, a0 + FLAT + TAU - HOLE, T - 0.22, T, 14), 0, 0, 0, 0, 0, 0, '#cbbfae');
    k.add('stone', new THREE.TorusGeometry(RB + 0.32, 0.16, 7, 40).rotateX(Math.PI / 2), 0, T - 0.06, 0, 0, 0, 0, D);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8, b = i * TAU / 8, L = (RB + 0.18) * 2 * Math.sin(TAU / 16), m = (RB + 0.18) * Math.cos(TAU / 16);
      k.at(Math.sin(a) * (RB + 0.18), 0, Math.cos(a) * (RB + 0.18), a, () => { k.box('stone', 0, T, 0, 0.5, HEAD, 0.5, S); k.box('stone', 0, T + HEAD - 1.5, 0, 0.62, 0.16, 0.62, D); });
      k.at(Math.sin(b) * m, 0, Math.cos(b) * m, b, () => { k.box('stone', 0, T, 0, L, 0.95, 0.28, S); k.box('stone', 0, T + 0.95, 0, L, 0.12, 0.42, D); k.box('stone', 0, T + HEAD - 0.5, 0, L, 0.5, 0.42, S); for (const s of [1, -1]) k.add('stone', new THREE.BoxGeometry(1.25, 0.24, 0.34), s * L * 0.26, T + HEAD - 0.78, 0, 0, 0, -s * 0.72, D); }); }
    k.add('stone', new THREE.TorusGeometry(RB + 0.42, 0.2, 7, 8).rotateX(Math.PI / 2).rotateY(TAU / 16), 0, T + HEAD, 0, 0, 0, 0, D);
    k.add('slate', new THREE.ConeGeometry(RB + 1.0, 7.4, 8, 6, true).rotateY(TAU / 16), 0, T + HEAD + 3.7, 0, 0, 0, 0, '#ffffff'); k.add('wood', new THREE.CylinderGeometry(RB + 0.5, RB + 0.5, 0.1, 8).rotateY(TAU / 16), 0, T + HEAD + 0.1, 0, 0, 0, 0, '#6a4c34'); k.cyl('metal', 0, T + HEAD + 7.2, 0, 0.06, 0.03, 1.5, '#d8b050', 8); k.add('metal', new THREE.SphereGeometry(0.2, 14, 10), 0, T + HEAD + 7.5, 0, 0, 0, 0, '#e0b84a'); k.box('metal', 0, T + HEAD + 8.2, 0, 0.62, 0.1, 0.07, '#e0b84a');
    // zábradlie okolo otvoru schodiska: stĺpiky a dva madlá
    const from = a0 + FLAT - HOLE + 0.05, to = a0 + FLAT - 0.62; for (let i = 0; i <= 9; i++) { const a = from + (to - from) * i / 9; k.cyl('metal', Math.sin(a) * (WELL + 0.06), T, Math.cos(a) * (WELL + 0.06), 0.028, 0.022, 0.95, '#4a4642', 7); } for (const y of [0.5, 0.95]) k.add('metal', new THREE.TorusGeometry(WELL + 0.06, 0.026, 6, 36, to - from).rotateX(Math.PI / 2).rotateY(from - Math.PI / 2 + (to - from)), 0, T + y, 0, 0, 0, 0, '#4a4642');
    k.at(0, 0, 0, a0 + 2.5, () => { for (const s of [1, -1]) k.box('wood', s * 1.05, T + 3.0, 0, 0.24, 0.3, 7.0, '#6a4c30'); });
  }, 35);
  // zvon na hriadeli: kýve sa celý aj s kolesom, srdce zaostáva
  const swing = new THREE.Group(), tongue = new THREE.Group(), bronze = new THREE.MeshStandardMaterial({ color: '#8a6434', metalness: 0.78, roughness: 0.56, envMapIntensity: 0.55, vertexColors: true, side: THREE.DoubleSide }), iron = new THREE.MeshStandardMaterial({ color: '#4a4642', metalness: 0.7, roughness: 0.5 }), oak = new THREE.MeshStandardMaterial({ color: '#6a4c30', roughness: 0.9 }), put = (p, g, m, px = 0, py = 0, pz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(px, py, pz); o.castShadow = true; p.add(o); return o; };
  swing.position.set(x, T + 3.32, z); swing.rotation.order = 'YXZ'; swing.rotation.y = a0 + 2.5; { // odliatok má hladký obrys, zosilnenú obrubu, ozdobné pásy a patinu v priehlbinách
    const rez = (l) => new THREE.SplineCurve(l.map(([a, b]) => new THREE.Vector2(a, b))).getPoints(34), plast = new THREE.LatheGeometry([...rez(PLAST.von), ...rez(PLAST.dnu)], 56), pas = (r, y, w) => new THREE.TorusGeometry(r, w, 6, 56).rotateX(Math.PI / 2).translate(0, y, 0), diely = [plast, pas(0.428, -0.47, 0.016), pas(0.432, -0.53, 0.01), pas(0.536, -1.15, 0.012), pas(0.556, -1.19, 0.018), pas(0.655, -1.365, 0.013)];
    for (const g of diely) { const P = g.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Q = P.getZ(i), a = Math.atan2(X, Q), dnu = g === plast && i % 70 > 34, n = 0.5 + 0.5 * Math.sin(a * 5 + Y * 9) * Math.sin(a * 11 - Y * 4), k = (dnu ? 0.42 : 0.78) + n * 0.2, z = dnu ? 0.1 : 0.16 * (1 - n) + (Y > -0.42 ? 0.22 : 0); C[i * 3] = k * (1 - z * 0.7); C[i * 3 + 1] = k; C[i * 3 + 2] = k * (1 + z * 0.35); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); put(swing, g, bronze); }
    for (let i = 0; i < 4; i++) { const o = put(swing, new THREE.TorusGeometry(0.11, 0.028, 7, 14, Math.PI), iron, Math.sin(i * Math.PI / 2) * 0.13, -0.27, Math.cos(i * Math.PI / 2) * 0.13); o.rotation.y = i * Math.PI / 2; } // koruna, za ktorú visí na hlavici
  }
  put(swing, new THREE.BoxGeometry(1.7, 0.34, 0.3), oak, 0, 0); put(swing, new THREE.CylinderGeometry(0.05, 0.05, 2.3, 10).rotateZ(Math.PI / 2), iron); for (const s of [1, -1]) put(swing, new THREE.BoxGeometry(0.07, 0.62, 0.34), iron, s * 0.24, -0.05); put(swing, new THREE.TorusGeometry(KOLESO, 0.035, 8, 40).rotateY(Math.PI / 2), oak, 0.82); for (let i = 0; i < 3; i++) { const o = put(swing, new THREE.BoxGeometry(0.05, 1.2, 0.06), oak, 0.82); o.rotation.x = i * Math.PI / 3; }
  tongue.position.y = -SRDCE.os; swing.add(tongue); put(tongue, new THREE.CylinderGeometry(0.026, 0.036, SRDCE.dlzka, 8), iron, 0, -SRDCE.dlzka / 2); put(tongue, new THREE.SphereGeometry(SRDCE.gula, 18, 12).scale(1, 1.15, 1), iron, 0, -SRDCE.dlzka); put(tongue, new THREE.CylinderGeometry(0.05, 0.034, 0.16, 10), iron, 0, -SRDCE.dlzka - 0.17);
  // srdce obviazané kožou a povrazom: kým ho niekto nerozviaže, zvon iba duní
  const obal = new THREE.Group(), koza = new THREE.MeshStandardMaterial({ color: '#6b4a32', roughness: 0.95 }), motuz = new THREE.MeshStandardMaterial({ color: '#c8b080', roughness: 1 }); obal.position.y = -SRDCE.dlzka; tongue.add(obal); put(obal, new THREE.SphereGeometry(SRDCE.gula * 1.5, 18, 12).scale(1, 1.25, 1), koza); put(obal, new THREE.CylinderGeometry(0.05, SRDCE.gula * 1.15, 0.24, 12), koza, 0, 0.2); for (const [y, r] of [[0.27, 0.062], [0.23, 0.076], [0.19, 0.09], [0.05, 0.172], [0.01, 0.178], [-0.03, 0.176]]) { const o = put(obal, new THREE.TorusGeometry(r, 0.014, 6, 22).rotateX(Math.PI / 2), motuz, 0, y); o.rotation.z = (y * 40 % 1) * 0.16; } put(obal, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), motuz, 0.18, -0.13).rotation.z = 0.12;
  scene.add(swing);
  // lano visí z obruby kolesa, preto sa pri kývaní dvíha a klesá spolu s ňou
  const hempAt = sp.at(Math.hypot(0.82, KOLESO), 2.5 + Math.atan2(0.82, KOLESO)), rope = put(scene, new THREE.CylinderGeometry(0.02, 0.02, 2.55, 7).translate(0, -1.275, 0), new THREE.MeshStandardMaterial({ color: '#c8b080', roughness: 1 }), hempAt.x, T + 3.32, hempAt.z); put(rope, new THREE.CylinderGeometry(0.05, 0.038, 0.34, 9), new THREE.MeshStandardMaterial({ color: '#a8283a', roughness: 0.95 }), 0, -2.05); put(rope, new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: '#b89c68', roughness: 1 }), 0, -2.55);
  const lamps = ik.lights.filter((l) => l.power).map((l) => { const o = { ...l, pos: l.pos.clone().add(new THREE.Vector3(x, 0, z)), off: true }; lights.push(o); return o; }), ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), skins = shell.children.map((o) => o.material);
  // schody sa kreslia podľa poradia; po zlúčení ostáva poradie dielov zachované
  const mesh = stairs.children[0], total = mesh.geometry.index?.count ?? 0;
  prederav(inner); prederav(stairs); prederav(loft);
  return {
    sp, swing, tongue, obal, rope, hemp: hempAt, bell: new THREE.Vector3(x, T + 2.2, z), sills: Array.from({ length: 5 }, (_, i) => { const b = Math.round((a0 + 2.6) / (TAU / 8) + [-1, 0, 1, 2, 3][i]) * TAU / 8, m = (RB + 0.18) * Math.cos(TAU / 16), s = [0.7, -0.6, 0.25, -0.8, 0.5][i]; return { x: x + Math.sin(b) * m + Math.cos(b) * s, y: T + 1.07, z: z + Math.cos(b) * m - Math.sin(b) * s, yaw: b + (i % 2 ? 0 : Math.PI) }; }),
    /** `y` je výška hrdinu vo veži, inak null. Kto je na schodoch, vidí cez plášť dovnútra. */
    show(y, p) { PRIEHLAD.sila.value = p ? 1 : 0; if (p) PRIEHLAD.hrud.value.set(p.x, p.y + 1.05, p.z); const cut = y !== null && y < T - 0.75; if (cut !== this.cut) { this.cut = cut; shell.children.forEach((o, i) => { o.material = cut ? ghost : skins[i]; o.receiveShadow = !cut; }); for (const l of lamps) l.off = !cut; } if (cut) { const n = clamp((y / T * TURNS * 24 + 26) / (TURNS * 24 + 5), 0, 1); mesh.geometry.setDrawRange(0, Math.floor(total * n / 3) * 3); } else mesh.geometry.setDrawRange(0, Infinity); },
    dispose() { PRIEHLAD.sila.value = 0; for (const g of all) { scene.remove(g); g.traverse((o) => o.geometry?.dispose()); } for (const o of [swing, rope]) { scene.remove(o); o.traverse((m) => { m.geometry?.dispose(); m.material?.dispose(); }); } },
  };
}
