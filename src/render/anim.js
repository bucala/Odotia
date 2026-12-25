import * as THREE from 'three';
import CLIPS from '../assets/humans/clips.json';
import { angDiff, clamp, smooth } from '../core/math.js';

const S = Math.sin, B = CLIPS.bones, NB = B.length, Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), q0 = Q(), q1 = Q(), q2 = Q(), eul = new THREE.Euler(), v0 = new THREE.Vector3();
const clip = {}; for (const k in CLIPS.clips) { const c = CLIPS.clips[k]; clip[k] = { dur: c.dur, n: c.n, q: Float32Array.from(c.q, (v) => v / 1000), hips: Float32Array.from(c.hips, (v) => v / 1000) }; }
const LEG = new Set(['hips', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR']), isLeg = B.map((n) => LEG.has(n)), PAR = { spine: 'hips', chest: 'spine', armR: 'chest', foreR: 'armR', handR: 'foreR' };

/** Pridá do súčtu `acc` pózu klipu v čase t (sekundy) s váhou w. */
function sample(acc, name, t, w, loop = true) {
  if (w <= 0.001) return; const c = clip[name], f = (loop ? (((t / c.dur) % 1) + 1) % 1 : clamp(t / c.dur, 0, 1)) * (c.n - 1), i = Math.min(c.n - 2, Math.floor(f)), u = f - i;
  for (let b = 0; b < NB; b++) { const o = (i * NB + b) * 4, p = o + NB * 4, a = b * 4, q = c.q; const d1 = q[o] * q[p] + q[o + 1] * q[p + 1] + q[o + 2] * q[p + 2] + q[o + 3] * q[p + 3] < 0 ? -u : u; const x = q[o] * (1 - u) + q[p] * d1, y = q[o + 1] * (1 - u) + q[p + 1] * d1, z = q[o + 2] * (1 - u) + q[p + 2] * d1, e = q[o + 3] * (1 - u) + q[p + 3] * d1; const s = acc.q[a] * x + acc.q[a + 1] * y + acc.q[a + 2] * z + acc.q[a + 3] * e < 0 ? -w : w; acc.q[a] += x * s; acc.q[a + 1] += y * s; acc.q[a + 2] += z * s; acc.q[a + 3] += e * s; }
  for (let k = 0; k < 3; k++) acc.h[k] += (c.hips[i * 3 + k] * (1 - u) + c.hips[i * 3 + 3 + k] * u) * w;
}
const fresh = () => ({ q: new Float32Array(NB * 4), h: [0, 0, 0] }), base = fresh(), act = fresh(), wipe = (a) => { a.q.fill(0); a.h[0] = a.h[1] = a.h[2] = 0; return a; };

/**
 * Útoky. Póza a = nápriah, s = zásah, f = dotiahnutie; uhly v radiánoch, x− = dopredu/hore.
 * `clip` použije nahraný pohyb a `hit` je čas zásahu v ňom. `aim` drží zbraň v priestore postavy (0 = vodorovne dopredu).
 */
const ACT = {
  stab: { a: { hips: [0, -0.35], spine: [0.05, -0.3], chest: [0, -0.55], neck: [0, 0.6], armR: [0.55, 0, -0.4], foreR: [-1.75], armL: [-0.95, 0, 0.15], foreL: [-0.8], legL: [-0.45, 0.2], shinL: [0.35], legR: [0.25, 0.3], shinR: [0.35], clavR: [0, -0.2] }, s: { hips: [0.12, 0.35], spine: [0.18, 0.2], chest: [0.1, 0.55], neck: [-0.15, -0.6], armR: [-1.5, 0, 0.1], foreR: [-0.05], armL: [0.55, 0, 0.45], foreL: [-0.5], legL: [-0.95, -0.3], shinL: [0.85], legR: [0.62, -0.3], shinR: [0.1], footR: [0.35], clavR: [0, 0.35] }, aim: [0, 0, 0], lift: -0.1 },
  slash: { clip: 'slash', hit: 0.42, sway: 1 },
  slash2: { a: { hips: [0, 0.4], spine: [0, 0.4], chest: [0, 0.55, 0], neck: [0, -0.7], armR: [-1.25, 0, 1.0], foreR: [-1.1], armL: [-0.2, 0, 0.5], foreL: [-0.9], legR: [-0.5], shinR: [0.45], legL: [0.25], shinL: [0.25] }, s: { hips: [0.1, -0.35], spine: [0.12, -0.3], chest: [0.1, -0.7], neck: [-0.1, 0.7], armR: [-1.2, 0, -0.85], foreR: [-0.15], weapon: [0.95], armL: [0.3, 0, 0.75], foreL: [-0.6], legR: [-0.75], shinR: [0.6], legL: [0.45], shinL: [0.15] }, f: { hips: [0.1, -0.55], spine: [0.18, -0.4], chest: [0.15, -0.9], neck: [-0.1, 0.8], armR: [-0.7, 0, -1.35], foreR: [-0.35], weapon: [1.1], armL: [0.4, 0, 0.8], foreL: [-0.8], legR: [-0.8], shinR: [0.75], legL: [0.5], shinL: [0.25] }, lift: -0.08 },
  overhead: { a: { hips: [-0.1], spine: [-0.28], chest: [-0.3], neck: [0.25], armR: [-2.95, 0, 0.15], foreR: [-1.15], armL: [-2.8, 0, -0.1], foreL: [-1.3], legL: [-0.75], shinL: [0.8], legR: [0.25], shinR: [0.15], clavR: [0, 0, -0.3], clavL: [0, 0, 0.3] }, s: { hips: [0.3], spine: [0.45], chest: [0.35], neck: [-0.5], armR: [-0.95, 0, 0.3], foreR: [-0.12], weapon: [0.75], armL: [-1.0, 0, -0.35], foreL: [-0.35], legL: [-1.2], shinL: [1.15], legR: [0.7], shinR: [0.45], footR: [0.4] }, lift: -0.2, hop: 0.24 },
  throw: { a: { hips: [0, -0.5], spine: [-0.1, -0.3], chest: [-0.12, -0.75], neck: [0.1, 1.0], armR: [-1.0, 0, -1.6], foreR: [-1.25], armL: [-1.35, 0, 0.1], foreL: [-0.2], legL: [-0.75], shinL: [0.6], legR: [0.35], shinR: [0.4] }, s: { hips: [0.15, 0.45], spine: [0.25, 0.25], chest: [0.25, 0.7], neck: [-0.2, -0.8], armR: [-1.45, 0, 0.35], foreR: [-0.05], weapon: [1.2], armL: [0.6, 0, 0.6], foreL: [-1.0], legL: [-0.95], shinL: [0.75], legR: [0.65], shinR: [0.25], footR: [0.4] }, f: { hips: [0.2, 0.65], spine: [0.4, 0.35], chest: [0.35, 0.85], neck: [-0.3, -0.9], armR: [-0.7, 0, 0.75], foreR: [-0.3], armL: [0.7, 0, 0.6], foreL: [-1.0], legL: [-1.0], shinL: [0.85], legR: [0.7], shinR: [0.3], footR: [0.4] }, lift: -0.1 },
  cast: { a: { hips: [0, -0.3], spine: [-0.05, -0.2], chest: [-0.12, -0.45], neck: [0.1, 0.7], armL: [0.35, 0, 0.55], foreL: [-1.85], handL: [-0.5], armR: [-0.75, 0, -0.55], foreR: [-1.1], legL: [-0.2], shinL: [0.3], legR: [0.2], shinR: [0.35] }, s: { hips: [0.08, 0.3], spine: [0.15, 0.2], chest: [0.12, 0.5], neck: [-0.12, -0.7], armL: [-1.55, 0, 0.02], foreL: [-0.08], handL: [-1.0], armR: [-0.55, 0, -0.85], foreR: [-0.75], legL: [-0.7], shinL: [0.6], legR: [0.45], shinR: [0.15], footR: [0.3] }, lift: -0.06, up: 0.8 },
  raise: { a: { spine: [0.25], chest: [0.15], neck: [0.15], armR: [-0.55, 0, -0.45], foreR: [-1.4], armL: [-0.55, 0, 0.45], foreL: [-1.4], legL: [-0.6], shinL: [0.9], legR: [-0.3], shinR: [0.7] }, s: { spine: [-0.2], chest: [-0.22], neck: [-0.25], armR: [-2.75, 0, -0.35], foreR: [-0.12], armL: [-2.5, 0, 0.7], foreL: [-0.2], handL: [0.5], legL: [-0.15, 0, 0.12], shinL: [0.08], legR: [0.05, 0, -0.12], clavL: [0, 0, 0.3], clavR: [0, 0, -0.3] }, aim: [-1.1, 0, 0], up: 1, lift: -0.02, dip: -0.2 },
  power: { a: { hips: [0.1], spine: [0.4], chest: [0.3], neck: [0.3], armR: [-0.85, 0, 0.3], foreR: [-1.95], armL: [-0.85, 0, -0.3], foreL: [-1.95], legL: [-0.7, 0, 0.1], shinL: [1.1], legR: [-0.5, 0, -0.1], shinR: [0.9] }, s: { spine: [-0.18], chest: [-0.28], neck: [-0.3], armR: [0.25, 0, -1.05], foreR: [-0.55], armL: [0.25, 0, 1.05], foreL: [-0.55], handL: [-0.3], legL: [-0.12, 0, 0.18], shinL: [0.15], legR: [0.02, 0, -0.18], clavL: [0, 0, 0.2], clavR: [0, 0, -0.2] }, up: 0.6, lift: 0, dip: -0.22 },
  block: { a: { hips: [0, -0.45], spine: [0.12, -0.15], chest: [0.12, -0.35], neck: [-0.1, 0.85], armL: [-1.35, 0, -0.4], foreL: [-1.15, 0.3, 0.2], armR: [0.35, 0, -0.45], foreR: [-1.45], legL: [-0.75, 0.3], shinL: [0.85], legR: [0.35, 0.4], shinR: [0.45], footR: [0.1], clavL: [0, -0.3, 0.1] }, hold: 1, lift: -0.13 },
  shoot: { a: { hips: [0, -0.3], spine: [0.03, -0.1], chest: [0.04, -0.2], neck: [-0.02, 0.5], armR: [-1.3, 0, 0.12], foreR: [-0.55], armL: [-1.3, 0, -0.42], foreL: [-0.7], legL: [-0.4, 0.2], shinL: [0.35], legR: [0.25, 0.3], shinR: [0.2] }, s: { hips: [-0.04, -0.35], spine: [-0.1, -0.12], chest: [-0.12, -0.3], neck: [0.1, 0.6], armR: [-1.42, 0, 0.1], foreR: [-0.85], armL: [-1.45, 0, -0.42], foreL: [-0.95], legL: [-0.4, 0.2], shinL: [0.3], legR: [0.3, 0.3], shinR: [0.25], clavR: [0, -0.3] }, aim: [0, 0, 0], kick: -0.22, lift: -0.04 },
  shootup: { a: { spine: [-0.15], chest: [-0.25, -0.2], neck: [-0.25], armR: [-2.2, 0, 0.12], foreR: [-0.45], armL: [-2.1, 0, -0.35], foreL: [-0.6], legL: [-0.45], shinL: [0.45], legR: [0.25], shinR: [0.2] }, s: { spine: [-0.22], chest: [-0.35, -0.2], neck: [-0.25], armR: [-2.4, 0, 0.1], foreR: [-0.65], armL: [-2.25, 0, -0.35], foreL: [-0.8], legL: [-0.5], shinL: [0.6], legR: [0.25], shinR: [0.3] }, aim: [-1.15, 0, 0], lift: -0.06 },
  kick: { clip: 'kick', hit: 0.42 },
  charge: { a: { hips: [0.1, -0.4], spine: [0.35], chest: [0.1, -0.5], neck: [-0.4, 0.7], armR: [0.65, 0, -0.65], foreR: [-1.5], armL: [-0.9, 0, 0.1], foreL: [-1.2], legL: [-0.95], shinL: [1.1], legR: [0.45], shinR: [0.35] }, s: { hips: [0.35, 0.2], spine: [0.35], chest: [0.15, 0.4], neck: [-0.7, -0.4], armR: [-1.5, 0, 0], foreR: [-0.1], armL: [0.7, 0, 0.5], foreL: [-0.6], legL: [-1.15], shinL: [0.8], legR: [0.85], shinR: [0.5] }, aim: [0, 0, 0], lift: -0.14 },
};
for (const k in ACT) { const d = ACT[k]; if (d.s) d.f ??= Object.fromEntries(Object.entries(d.s).map(([n, v]) => [n, v.map((x, i) => (n === 'weapon' ? x : x * (i === 0 ? 1.12 : 1.18)))])); }
const EX = ['clavL', 'clavR', 'weapon'], setE = (q, v, w = 1) => q.setFromEuler(eul.set((v?.[0] ?? 0) * w, (v?.[1] ?? 0) * w, (v?.[2] ?? 0) * w)), easeOut = (u) => 1 - (1 - u) ** 3, back = (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;

/** Pružina 2. rádu: zotrvačnosť plášťov, sukní a sklzu tela. */
function spring(o, k, to, dt, w = 9, z = 0.45) { let p = o[k] ?? to, v = o[k + '_'] ?? 0; const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { v += ((to - p) * w * w - 2 * z * w * v) * h; p += v * h; } o[k] = p; o[k + '_'] = v; return p; }

export function animateHuman(r, c, dt, h) {
  dt = Math.min(dt, 0.1); r.time += dt; const t = r.time, D = (r.dyn ??= { q: B.map(Q), out: B.map(Q), root: new THREE.Vector3(), w: {}, wq: Q(), first: true }), W = D.w, robe = r.kind === 'robe', sc = c.scale ?? 1;
  const ease = (k, to, sp) => (W[k] = (W[k] ?? to) + (to - (W[k] ?? to)) * (1 - Math.exp(-sp * dt)));
  // ---- skutočná rýchlosť v súradniciach postavy ----
  const yaw = r.group.rotation.y, g = r.group.position; let fx = 0, fz = h.speed; if (D.px !== undefined && dt > 0 && h.speed > 0.1) { const dx = (g.x - D.px) / dt, dz = (g.z - D.pz) / dt, m = Math.hypot(dx, dz); if (m > 0.3 && m < 40) { fx = ((dx * Math.cos(yaw) - dz * S(yaw)) / m) * h.speed; fz = ((dx * S(yaw) + dz * Math.cos(yaw)) / m) * h.speed; } } const turn = D.yaw === undefined || !dt ? 0 : clamp(angDiff(D.yaw, yaw) / dt, -9, 9); D.px = g.x; D.pz = g.z; D.yaw = yaw;
  const sp = ease('sp', h.speed / Math.sqrt(sc), 11), vx = ease('vx', fx, 10), vz = ease('vz', fz, 10), mv = smooth(0.12, 0.9, sp), run = smooth(2.2, 4.4, sp), tr = ease('turn', turn, 7), guard = ease('guard', h.guard ? 1 : 0, 6), acc = (sp - (D.sp ?? sp)) / Math.max(dt, 0.001); D.sp = sp;
  // ---- základ: státie, chôdza, beh do všetkých strán ----
  const tot = Math.abs(vx) + Math.abs(vz) + 1e-4, side = (Math.abs(vx) / tot) * run, bk = vz < 0 ? Math.abs(vz) / tot : 0, dir = bk > 0.5 && run < 0.4 ? -1 : 1;
  r.phase = (r.phase + dt * dir * (sp < 0.12 ? 0 : (sp / 1.45 / 1.333) * (1 - run) + (Math.min(sp, 9) / 5.2 / 0.79) * run)) % 1000; const p = r.phase; wipe(base);
  sample(base, 'idle', t * 0.8, (1 - mv) * (1 - guard)); sample(base, 'guard', t, (1 - mv) * guard); sample(base, 'walk', p * 1.333, mv * (1 - run)); const R = mv * run, F = Math.max(0, 1 - side - bk * run); sample(base, 'run', p * 0.792, R * F); sample(base, 'back', p * 0.833, R * bk * run * (1 - side)); sample(base, vx > 0 ? 'left' : 'right', p * 0.792, R * (1 - F - bk * run * (1 - side)));
  // ---- akcia ----
  const an = c.anim, blockUp = c.stat('block', 0) > 0.6 && (!an || an.name === 'block') && !c.form; let name = blockUp ? 'block' : an?.name, aw = 0, clipA = null, tc = 0, pose = null, poseB = null, mix = 0, lift = 0, fast = 22; const u = an ? clamp(an.t / an.dur, 0, 1) : 0, wu = an?.windup ?? 0.3;
  if (an !== D.an) { D.an = an; if (an?.name === 'slash' || an?.name === 'punch') D.alt = !D.alt; }
  if (name === 'slash' && D.alt) name = 'slash2'; const d = ACT[name];
  if (an?.name === 'dead') { clipA = 'death'; tc = an.t * 1.05; aw = 1; fast = 16; }
  else if (c.dodgeT > 0 && !an) { D.roll = (D.roll ?? 0) + dt; clipA = 'roll'; tc = 0.2 + D.roll * 2.1; aw = 1; fast = 30; }
  else if (c.stunT > 0) { clipA = 'hit'; tc = 0.16 + S(t * 5) * 0.06; aw = 0.85; }
  else if (name === 'punch') { const n = 4, f = (u * n) % 1, L = Math.floor(u * n) % 2 === (D.alt ? 1 : 0); clipA = L ? 'punchL' : 'punchR'; tc = 0.08 + f * 0.5; aw = smooth(0, 0.06, u) * smooth(1, 0.88, u); fast = 45; }
  else if (d?.clip) { const C = clip[d.clip]; clipA = d.clip; tc = u < wu ? smooth(0, 1, u / wu) * d.hit * 0.62 : u < wu + 0.16 ? d.hit * (0.62 + ((u - wu) / 0.16) * 0.55) : d.hit * 1.17 + ((u - wu - 0.16) / (1 - wu - 0.16)) * (C.dur - d.hit * 1.17) * 0.8; aw = smooth(0, wu * 0.5, u) * smooth(1, 0.78, u); fast = 40; }
  else if (d) {
    if (d.hold) { pose = poseB = d.a; aw = ease('hold', 1, 16); lift = d.lift ?? 0; if (!blockUp) aw *= smooth(1, 0.8, u); }
    else { const hitU = wu + Math.min(0.12, (1 - wu) * 0.3), endU = hitU + (1 - hitU) * 0.4; if (u < wu) { pose = d.a; poseB = d.a; aw = easeOut(clamp(u / (wu * 0.75), 0, 1)); lift = (d.dip ?? d.lift ?? 0) * aw; } else if (u < hitU) { pose = d.a; poseB = d.s; mix = back((u - wu) / (hitU - wu)); aw = 1; lift = (d.lift ?? 0) + (d.hop ?? 0) * S(Math.PI * clamp((u - wu) / (hitU - wu), 0, 1)); } else { pose = d.s; poseB = d.f; mix = smooth(hitU, endU, u); aw = smooth(1, endU, u); lift = (d.lift ?? 0) * aw; } fast = 45; }
  }
  if (!(c.dodgeT > 0)) D.roll = 0; if (!blockUp && !d?.hold) W.hold = 0;
  if (clipA) { wipe(act); sample(act, clipA, tc, 1, false); }
  const low = clipA === 'death' || clipA === 'roll' ? 1 : 1 - mv * 0.92, kq = D.first ? 1 : 1 - Math.exp(-(aw > 0.01 ? fast : 18) * dt); const rob = robe ? 0.72 : 1;
  for (let b = 0; b < NB; b++) {
    const n = B[b], o = b * 4, q = D.out[b].set(base.q[o], base.q[o + 1], base.q[o + 2], base.q[o + 3]).normalize(), w = aw * (isLeg[b] ? low : 1);
    if (w > 0) { if (clipA) q1.set(act.q[o], act.q[o + 1], act.q[o + 2], act.q[o + 3]).normalize(); else { setE(q1, pose[n]); if (mix) q1.slerp(setE(q2, poseB[n]), mix); } q.slerp(q1, w); }
    if (robe && isLeg[b] && n !== 'hips' && !clipA) q.slerp(q2.identity(), (1 - rob) * mv);
    D.q[b].slerp(q, kq);
  }
  // ---- jemnosti: dych, náklon do zákrut a zrýchlenia, pohľad, zásah ----
  const br = S(t * (1.5 + guard * 0.7)), calm = 1 - Math.min(1, aw), dead = an?.name === 'dead' ? 0 : 1, lean = ease('lean', clamp(acc * 0.012, -0.12, 0.14), 6), bank = clamp(tr * sp * 0.012, -0.22, 0.22); if (c.hitT > 0 && !D.hit) { D.hit = true; D.rec_ = 9 * (c.hitT > 0.2 ? 1.5 : 1); D.recS_ = (Math.random() - 0.5) * 12; } if (!(c.hitT > 0)) D.hit = false; const rec = spring(D, 'rec', 0, dt, 13, 0.4), rs = spring(D, 'recS', 0, dt, 11, 0.4);
  const look = clamp(h.look ?? S(t * 0.31) * S(t * 0.17) * 0.35 * (1 - guard), -1.1, 1.1) * calm * dead, ly = ease('look', look, 5), lp = ease('lookP', clamp(h.lookP ?? 0, -0.5, 0.5) * dead, 5);
  const plus = { hips: [lean * 0.5, 0, -bank * 0.6], spine: [br * 0.012 + lean * 0.6 - rec * 0.3, rs * 0.3, -bank * 0.4], chest: [br * 0.018 * dead - rec * 0.35, rs * 0.25 + ly * 0.12, 0], neck: [-br * 0.015 + lp * 0.4 - rec * 0.2, ly * 0.4, 0], head: [lp * 0.6 - rec * 0.2, ly * 0.45, bank * 0.5 + S(t * 0.43) * 0.02], armL: [-rec * 0.3, 0, 0.035 + br * 0.01], armR: [-rec * 0.3, 0, -0.035 - br * 0.01] };
  if (r.pole && !r.bow && aw < 1) { const k = calm * dead; plus.armR[0] -= 0.3 * k * (1 - mv * 0.3); plus.foreR = [-0.5 * k * (1 - mv * 0.3)]; plus.armR[2] -= 0.12 * k; }
  for (let b = 0; b < NB; b++) { const n = B[b], o = r.b[n]; o.quaternion.copy(D.q[b]); if (plus[n]) o.quaternion.multiply(setE(q1, plus[n])); }
  const hw = clipA ? aw * low : 0, root = r.b.root, rk = D.first ? 1 : 1 - Math.exp(-(aw > 0.01 ? 26 : 14) * dt); v0.set(0, base.h[1], 0); if (hw) v0.lerp(q2.set(act.h[0], act.h[1], act.h[2], 0), hw); v0.y += lift * (clipA ? 0 : 1) * low + 0.012; D.root.lerp(v0, rk); root.position.copy(root.userData.rest).add(D.root);
  // ---- kľúčne kosti sledujú zdvih ramien ----
  for (const s of 'LR') { const sg = s === 'L' ? 1 : -1; v0.set(0, -1, 0).applyQuaternion(r.b['arm' + s].quaternion); const up = clamp(v0.y + 0.55, 0, 1.5), f = clamp(v0.z, -1, 1), e = pose?.['clav' + s], eb = poseB?.['clav' + s]; const ex = (i) => ((e?.[i] ?? 0) * (1 - mix) + (eb?.[i] ?? 0) * mix) * aw; r.b['clav' + s].quaternion.slerp(setE(q1, [0, -sg * f * 0.14 + ex(1), sg * (up * 0.26 + br * 0.008 * dead) + ex(2)]), kq); }
  // ---- zbraň: v ruke, alebo ustálená v priestore ----
  let aim = null, aimW = 0; if (r.bow) { aim = aw > 0 && d?.aim ? d.aim : [0.75, 0, 0]; aimW = 1; } else if (r.xbow) { aim = [0.5 * (1 - guard * 0.55) + (mv * 0.12), 0.25, 0]; aimW = 0.9; } else if (r.pole) { aim = [-1.5, 0, 0.04]; aimW = d && !d.up ? calm : 1; } if (d?.aim && aw > 0) { const k = u > wu && d.kick ? d.kick * smooth(0.95, wu + 0.05, u) : 0; aim = r.pole && !r.bow && name === 'raise' ? [-1.35, 0, -0.1] : aim && aw < 0.99 ? aim.map((x, i) => x + (d.aim[i] - x) * aw) : d.aim; if (k) aim = [aim[0] + k, aim[1], aim[2]]; aimW = Math.max(aimW, aw); } if (!dead) aimW = 0;
  const wb = r.b.weapon; if (wb) { setE(q1, pose?.weapon, (1 - mix) * aw); if (poseB?.weapon) q1.multiply(setE(q2, poseB.weapon, mix * aw)); if (!aim && !clipA) q1.multiply(setE(q2, [0.35 * (1 - aw) * (1 - guard), 0, 0])); if (aim && aimW > 0) { q0.copy(r.b.hips.quaternion); for (const n of ['spine', 'chest', 'clavR', 'armR', 'foreR', 'handR']) q0.multiply(r.b[n].quaternion); q0.invert().multiply(setE(q2, aim)); q1.slerp(q0, aimW); } D.wq.slerp(q1, D.first ? 1 : 1 - Math.exp(-(aim ? 60 : 30) * dt)); wb.quaternion.copy(D.wq); }
  // krídla sa pri útoku rozovrú, v pokoji ťažko dýchajú; chvost sa vlní
  if (r.b.wingL) { const w = ease('wing', name === 'raise' || name === 'cast' ? -0.35 : aw > 0.2 ? -0.12 : 0.3 - mv * 0.12, 7) + S(t * 1.6) * 0.07; r.b.wingL.rotation.set(0.05, w * -1, S(t * 1.6 + 0.6) * 0.07); r.b.wingR.rotation.set(0.05, w, -S(t * 1.6 + 0.6) * 0.07); r.b.tailB.rotation.set(S(t * 0.9) * 0.08, S(t * 1.3) * 0.35, 0); }
  // žezlo v ľavej ruke mieri nahor, pri vyvolávaní k nebu
  if (r.rod && dead) { q0.copy(r.b.hips.quaternion); for (const n of ['spine', 'chest', 'clavL', 'armL', 'foreL', 'handL']) q0.multiply(r.b[n].quaternion); r.b.rod.quaternion.copy(q0.invert().multiply(setE(q2, name === 'raise' && aw > 0 ? [-1.45, 0, 0.1] : [-0.95 - 0.15 * guard, 0.12, 0]))); }
  // ---- plášť a sukňa ----
  const wind = S(t * 1.1) * 0.05 + S(t * 2.7 + g.x) * 0.03, blow = clamp(vz * 0.085, -0.12, 0.72) + (c.dash ? 0.45 : 0), sway = clamp(-tr * 0.055 - vx * 0.03, -0.5, 0.5), pit = 2 * (r.b.hips.quaternion.x + r.b.spine.quaternion.x + r.b.chest.quaternion.x), hop = -(D.root.y - (D.ry ?? D.root.y)) / Math.max(dt, 0.001) * 0.05; D.ry = D.root.y;
  const c1 = clamp(spring(D, 'c1', 0.05 + blow * 0.75 + wind, dt, 9, 0.5) - Math.min(pit, 0.9) * 0.55, -0.02, 1.5), c2 = clamp(spring(D, 'c2', blow * 0.35 + wind * 0.8 + D.c1_ * -0.05 + hop, dt, 7.5, 0.35), -0.2, 0.8), c3 = clamp(spring(D, 'c3', blow * 0.22 + S(t * 3.3 - 1.5) * (0.04 + Math.abs(vz) * 0.014) + D.c2_ * -0.06, dt, 7, 0.28), -0.3, 0.8), z1 = spring(D, 'z1', sway, dt, 8, 0.4), z2 = spring(D, 'z2', sway * 0.8 + S(t * 2.2) * 0.02, dt, 6, 0.3);
  if (dead) { r.b.cape1?.quaternion.copy(setE(q1, [c1, 0, z1 * 0.6])); r.b.cape2?.quaternion.copy(setE(q1, [c2, 0, z2 * 0.6])); r.b.cape3?.quaternion.copy(setE(q1, [c3, 0, z2 * 0.5])); }
  const la = (n) => { v0.set(0, -1, 0).applyQuaternion(r.b[n].quaternion); return [Math.atan2(v0.z, -v0.y), Math.atan2(v0.x, -v0.y)]; }, [lx, lz] = la('legL'), [rx, rz] = la('legR'), fr = clamp(Math.max(lx, rx, 0) * 0.82, 0, 1.3), bk2 = clamp(Math.min(lx, rx, 0) * 0.8, -1.1, 0); const hipI = q2.copy(r.b.hips.quaternion); const sF = clamp(spring(D, 'sF', -fr + S(t * 1.9) * 0.015, dt, 16, 0.5), r.gown ? -0.7 : -1.4, 0.04), sB = clamp(spring(D, 'sB', -bk2 + blow * 0.3 + wind * 0.4, dt, 11, 0.4), -0.04, 1.3);
  if (r.b.skF) { r.b.skF.quaternion.copy(setE(q1, [sF, 0, z1 * 0.2])); r.b.skB.quaternion.copy(setE(q1, [sB, 0, z1 * 0.3])); r.b.skL.quaternion.copy(setE(q1, [clamp(-lx * 0.7, r.gown ? -0.55 : -9, 9), 0, clamp(lz * 0.8, -0.05, r.gown ? 0.45 : 0.9) + z1 * 0.25])); r.b.skR.quaternion.copy(setE(q1, [clamp(-rx * 0.7, r.gown ? -0.55 : -9, 9), 0, clamp(rz * 0.8, r.gown ? -0.45 : -0.9, 0.05) + z1 * 0.25])); }
  // ---- tvár ----
  if (r.face.length) {
    const E = r.expr; r.blinkT -= dt; const bl = dead ? (r.blinkT < 0.16 ? 1 - Math.abs(r.blinkT - 0.08) / 0.08 : 0) : 1; if (r.blinkT < 0) r.blinkT = 1.6 + Math.random() * 4; if (!dead && !(D.eye > 1)) D.eye = 0; const to = (k, v, s) => { E[k] += (v - E[k]) * (1 - Math.exp(-s * dt)); };
    const shout = aw > 0.5 && u > wu * 0.7 && u < 0.7 && d && !d.hold ? 0.75 : 0; to('blink', clamp(bl, 0, 1), dead ? 60 : 8); to('open', h.talk ? 0.12 + 0.62 * Math.abs(S(t * 9.3) * S(t * 5.1 + 1)) : c.hitT > 0 ? 0.5 : shout, 18); to('angry', dead * Math.max(guard * 0.55, aw * 0.9, h.mood === 'angry' ? 0.8 : 0), 7); to('smile', h.mood === 'smile' ? 0.6 : 0, 5); to('brow', h.talk ? 0.25 + 0.35 * S(t * 1.7) : c.hitT > 0 ? 0.7 : 0, 6);
    for (const m of r.face) { const I = m.morphTargetInfluences; I[0] = E.blink; I[1] = E.open; I[2] = E.smile; I[3] = E.angry; I[4] = E.brow; }
    D.sac = (D.sac ?? 0) - dt; if (D.sac < 0) { D.sac = 0.5 + Math.random() * 2.2; D.ex = (Math.random() - 0.5) * 0.22; D.ey = (Math.random() - 0.5) * 0.1; } const ex = clamp((h.look ?? D.ex) * 0.35 + D.ex * 0.4, -0.4, 0.4); for (const n of ['eyeL', 'eyeR']) { const o = r.b[n]; o.quaternion.slerp(setE(q1, [D.ey, ex]), 1 - Math.exp(-30 * dt)); }
  }
  D.first = false;
}

export function animateBeast(r, c, dt, h) {
  r.zero(); r.time += dt; const t = r.time, mv = clamp(h.speed / 4, 0, 1.6), a = clamp(mv * 1.8, 0, 1), run = smooth(0.6, 1.2, mv); r.phase += dt * (3 + h.speed * (r.kind === 'cat' ? 3.0 : 1.9)) * (h.speed > 0.15 ? 1 : 0); const p = r.phase, q = 0.55 + run * 0.35, off = run * 1.2;
  r.addPose({ legFL: [-S(p) * q], legBR: [-S(p + 0.3 - off) * q], legFR: [S(p + off * 0.4) * q], legBL: [S(p + 0.3 - off) * q], lowFL: [Math.max(0, S(p + 2)) * 0.9], lowFR: [Math.max(0, -S(p + 2)) * 0.9], lowBL: [-Math.max(0, -S(p + 2)) * 0.8], lowBR: [-Math.max(0, S(p + 2)) * 0.8], hips: [S(p) * 0.08 * run], chest: [-S(p) * 0.1 * run], neck: [0, 0, 0] }, a);
  r.addPose({ neck: [S(t * 1.1) * 0.05, S(t * 0.37) * 0.35 * (1 - a)], tail1: [0.25 + S(t * 1.2) * 0.1, S(t * 1.5) * 0.35], tail2: [0.2, S(t * 1.5 - 0.7) * 0.4], tail3: [0.15, S(t * 1.5 - 1.4) * 0.45] });
  if (r.kind === 'cat') { // Pirri sa správa takmer ako mačka
    r.addPose({ tail1: [-0.25, 0], tail2: [-0.1, 0], tail3: [-0.1, S(t * 3.1) * 0.12] }); const w = t % 11, tilt = smooth(6, 6.7, w) * smooth(10, 9.4, w), e1 = Math.max(0, S(t * 23)) * (S(t * 0.9) > 0.93 ? 1 : 0), e2 = Math.max(0, S(t * 21)) * (S(t * 0.7 + 2) > 0.95 ? 1 : 0); r.addPose({ head: [h.talk ? S(t * 5.3) * 0.05 : 0, (h.look ?? 0) * 0.55 * (1 - a * 0.5), tilt * 0.62 * (1 - a)], neck: [0, (h.look ?? 0) * 0.3, 0], earL: [e1 * 0.25, 0, -e1 * 0.45 - tilt * 0.2], earR: [e2 * 0.25, 0, e2 * 0.45], jaw: [h.talk ? 0.1 + Math.abs(S(t * 10.3) * S(t * 5.7 + 1)) * 0.5 : 0] }); const q = r.b.eyeL; if (q) { const x = clamp((h.look ?? 0) * 0.15, -0.12, 0.12); q.rotation.y = r.b.eyeR.rotation.y = x; } delete r.pose.eyeL; delete r.pose.eyeR; }
  const an = c.anim; let k = 16;
  if (an?.name === 'dead') { r.zero(); r.addPose({ hips: [0, 0, 1.5], neck: [0.3] }); r.lift = -r.b.hips.userData.rest.y * 0.65; k = 7; }
  else if (an?.name === 'pounce') { const u = an.t / an.dur; k = 28; if (u < an.windup) { r.addPose({ hips: [0.15], neck: [0.3], legFL: [-0.3], legFR: [-0.3], lowFL: [0.5], lowFR: [0.5] }); r.lift = -0.06; } else if (u < 0.7) { r.addPose({ hips: [-0.5], legFL: [-1.2], legFR: [-1.0], legBL: [0.6], legBR: [0.6], neck: [0.2], jaw: [0.5] }); r.lift = 0.12 * r.b.hips.userData.rest.y * 3; } }
  else if (an?.name === 'howl') { const u = an.t / an.dur, q = smooth(0, an.windup, u) * smooth(1, 0.85, u); r.addPose({ hips: [0.12 * q], chest: [-0.3 * q], neck: [-0.75 * q], head: [-0.65 * q], jaw: [0.55 * q + S(t * 34) * 0.05 * q], tail1: [-0.5 * q] }); k = 14; }
  else if (r.kind === 'cat' && a < 0.05 && h.idle > 2.5) { r.addPose({ hips: [-0.75], legBL: [-0.75], legBR: [-0.75], lowBL: [0.9], lowBR: [0.9], legFL: [0.75], legFR: [0.75], neck: [0.5], tail1: [1.4, 0.6] }); r.lift = -0.07; k = 6; }
  r.commit(dt, k);
}

export function animateDragon(r, c, dt, h) {
  r.zero(); r.time += dt; const t = r.time, an = c.anim, u = an ? clamp(an.t / an.dur, 0, 1) : 0, flap = an?.name === 'flap', fire = an?.name === 'breath', D = (r.dg ??= { f: 0, lean: 0, bank: 0, yaw: r.group.rotation.y, fire: 0, glide: 0 }), k = 1 - Math.exp(-6 * dt);
  // let: v pokoji hlboké pomalé zábery, v rýchlosti kĺzanie; zákruta nakloní celé telo
  const yaw = r.group.rotation.y, turn = dt > 0 ? clamp(angDiff(D.yaw, yaw) / dt, -3, 3) : 0; D.yaw = yaw; D.lean += (clamp(h.speed * 0.045, 0, 0.42) - D.lean) * k; D.bank += (turn * 0.16 - D.bank) * k * 0.6; D.fire += ((fire ? 1 : 0) - D.fire) * (1 - Math.exp(-14 * dt)); D.glide += ((h.speed > 4 ? 0.5 + 0.5 * S(t * 0.7) : 0) * (flap ? 0 : 1) - D.glide) * k * 0.4;
  D.f += dt * (flap ? 12 : 4.4 + h.speed * 0.22); const f = D.f, w = S(f) * (1 - D.glide * 0.75), w2 = S(f - 1.05) * (1 - D.glide * 0.6), down = Math.max(0, -Math.cos(f)); r.lift = -w * 0.3 + 0.1; const e = D.fire, g = D.glide * 0.12;
  r.addPose({ hips: [0.12 - D.lean * 0.5 + w * 0.04, 0, D.bank], wingL1: [-0.1 - down * 0.12, 0.08 + D.lean * 0.5, w * 0.62 + 0.2 + g], wingR1: [-0.1 - down * 0.12, -0.08 - D.lean * 0.5, -w * 0.62 - 0.2 - g], wingL2: [down * 0.1, D.lean * 0.55 + Math.max(0, w2) * 0.3, w2 * 0.58 - 0.12], wingR2: [down * 0.1, -D.lean * 0.55 - Math.max(0, w2) * 0.3, -w2 * 0.58 + 0.12],
    neck1: [-0.3 + S(t * 1.7) * 0.05 - w * 0.05 + e * 0.32, S(t * 0.6) * 0.08], neck2: [0.06 + e * 0.2, S(t * 0.6 - 0.5) * 0.08], neck3: [0.2 + D.lean * 0.7 - e * 0.1, S(t * 0.6 - 1) * 0.1], head: [0.28 + D.lean * 0.4 - e * 0.18, S(t * 0.6 - 1.4) * 0.12, D.bank * -0.5], jaw: [0.1 + S(t * 1.3) * 0.03 + e * (0.52 + S(t * 38) * 0.03)],
    legFL: [0.75 + D.lean * 0.4 + w * 0.05, 0, 0.1], legFR: [0.75 + D.lean * 0.4 + w * 0.05, 0, -0.1], legBL: [0.95 + D.lean * 0.6], legBR: [0.95 + D.lean * 0.6], lowFL: [-0.85], lowFR: [-0.85], lowBL: [-0.5], lowBR: [-0.5] });
  for (let i = 1; i <= 5; i++) r.addPose({ ['tail' + i]: [(i < 3 ? 0.09 : -0.07) + S(f - i * 0.7) * 0.05 + D.lean * 0.05, S(t * 1.5 - i * 0.75) * (0.07 + i * 0.045) - D.bank * 0.35, 0] });
  if (flap) { const q = Math.sin(Math.min(1, u * 1.6) * Math.PI); r.addPose({ hips: [-0.35 * q], neck1: [0.2 * q], wingL1: [0, -0.4 * q], wingR1: [0, 0.4 * q] }); }
  r.commit(dt, 20);
}
