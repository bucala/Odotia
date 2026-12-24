import { clamp, smooth } from '../core/math.js';

const S = Math.sin, UP = ['armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'weapon'];

/** Útoky: póza nápriahu (a) a zásahu (s). Uhly v radiánoch, x− = dopredu/hore. */
const HUMAN = {
  stab: { a: { chest: [0, -0.7, 0], armR: [0.5, 0, -0.35], foreR: [-1.7], weapon: [1.0], armL: [-0.7, 0, 0.2], foreL: [-0.9] }, s: { chest: [0.15, 0.6, 0], hips: [0.1], armR: [-1.5, 0, -0.05], foreR: [-0.05], weapon: [1.5], armL: [0.4, 0, 0.3], legL: [-0.6], shinL: [0.4], legR: [0.4] } },
  slash: { a: { chest: [-0.1, -0.9, 0], armR: [-1.6, 0, -1.2], foreR: [-1.0], armL: [-0.4, 0, 0.4], foreL: [-0.8] }, s: { chest: [0.25, 0.9, 0], armR: [-1.1, 0, 0.7], foreR: [-0.2], weapon: [0.9, 0, 0], armL: [0.5, 0, 0.5], legL: [-0.45], shinL: [0.3], legR: [0.35] } },
  overhead: { a: { spine: [-0.25], chest: [-0.25], armR: [-2.9, 0, -0.1], foreR: [-0.9], armL: [-2.7, 0, 0.1], foreL: [-1.0], legL: [-0.3], shinL: [0.4] }, s: { spine: [0.5], chest: [0.35], armR: [-0.9, 0, 0.12], foreR: [-0.15], weapon: [0.8], armL: [-0.8, 0, -0.2], foreL: [-0.4], legL: [-0.8], shinL: [0.9], legR: [0.5], shinR: [0.3] }, lift: -0.12 },
  throw: { a: { chest: [0, -0.9], armR: [-1.2, 0, -1.4], foreR: [-1.3], armL: [-1.2] }, s: { chest: [0.3, 0.8], armR: [-1.5, 0, 0.3], foreR: [-0.05], weapon: [1.2], legL: [-0.5], shinL: [0.3], legR: [0.4] } },
  cast: { a: { chest: [-0.1, -0.5], armR: [-0.6, 0, -0.5], foreR: [-1.5], armL: [0.2, 0, 0.4], foreL: [-1.6] }, s: { chest: [0.12, 0.35], armL: [-1.55, 0, 0.05], foreL: [-0.05], handL: [-0.5], armR: [-0.7, 0, -0.45], foreR: [-0.8], legL: [-0.35], shinL: [0.25], legR: [0.25] } },
  punch: { a: { armL: [-0.4, 0, 0.3], foreL: [-2.0], armR: [-0.4, 0, -0.3], foreR: [-2.0] }, s: null },
  raise: { a: { spine: [0.2], armR: [-0.5, 0, -0.4], foreR: [-1.2], armL: [-0.5, 0, 0.4], foreL: [-1.2] }, s: { spine: [-0.2], chest: [-0.2], neck: [-0.25], armR: [-2.9, 0, -0.35], foreR: [-0.15], armL: [-2.7, 0, 0.6], foreL: [-0.2] } },
  power: { a: { spine: [0.3], armR: [-0.7, 0, 0.2], foreR: [-1.9], armL: [-0.7, 0, -0.2], foreL: [-1.9] }, s: { spine: [-0.15], chest: [-0.1], armR: [-0.3, 0, -1.0], foreR: [-0.9], armL: [-0.3, 0, 1.0], foreL: [-0.9] } },
  block: { a: { chest: [0.1, -0.5], armL: [-1.4, 0, -0.25], foreL: [-1.0, 0, 0], armR: [0.3, 0, -0.3], foreR: [-1.2], legL: [-0.5], shinL: [0.6], legR: [0.35], shinR: [0.3] }, s: 'a', lift: -0.06 },
  shoot: { a: { chest: [0.05, -0.25], armR: [-1.45, 0, 0.15], foreR: [-0.35], weapon: [1.75], armL: [-1.35, 0, -0.3], foreL: [-0.5], legL: [-0.25], legR: [0.2] }, s: { chest: [-0.08, -0.25], armR: [-1.6, 0, 0.15], foreR: [-0.5], weapon: [1.95], armL: [-1.35, 0, -0.3], foreL: [-0.6], legL: [-0.25], legR: [0.2] } },
  shootup: { a: { chest: [-0.3, -0.2], armR: [-2.4, 0, 0.1], foreR: [-0.3], weapon: [1.7], armL: [-2.2, 0, -0.3], foreL: [-0.5] }, s: { chest: [-0.35, -0.2], armR: [-2.6, 0, 0.1], foreR: [-0.35], weapon: [1.7], armL: [-2.3, 0, -0.3], foreL: [-0.6] } },
  kick: { a: { spine: [0.15], legR: [-0.6], shinR: [1.7], armL: [-0.3, 0, 0.7], armR: [-0.3, 0, -0.7] }, s: { spine: [-0.45], legR: [-1.75], shinR: [0.05], legL: [0.15], armL: [0.4, 0, 0.9], armR: [0.4, 0, -0.9], foreL: [-0.6], foreR: [-0.6] } },
  charge: { a: { spine: [0.35], chest: [0, -0.6], armR: [0.6, 0, -0.6], foreR: [-1.4], legL: [-0.7], shinL: [0.9], legR: [0.4] }, s: { spine: [0.5], chest: [0.1, 0.4], armR: [-1.5, 0, -0.1], foreR: [-0.1], weapon: [1.5], legL: [-0.9], shinL: [0.5], legR: [0.8], shinR: [0.4] } },
};

export function animateHuman(r, c, dt, h) {
  r.zero(); r.time += dt; const t = r.time, robe = r.kind === 'robe', mv = clamp(h.speed / 5, 0, 1.5), run = smooth(0.35, 0.9, mv);
  r.phase += dt * (h.speed > 0.2 ? 4.2 + h.speed * 1.25 : 0) / Math.sqrt(c.scale); const p = r.phase, s = S(p), a = clamp(mv * 1.6, 0, 1);
  const br = S(t * 1.7) * 0.03;
  r.addPose({ spine: [0.03 + br + run * 0.16], chest: [br, -s * 0.16 * a], neck: [-0.03 - run * 0.1, s * 0.08 * a], armL: [0, 0, 0.13], armR: [0, 0, -0.13], foreL: [-0.25], foreR: [-0.35] });
  if (h.guard) r.addPose({ armR: [-0.35, 0, -0.1], foreR: [-0.9], armL: [-0.45, 0, 0.1], foreL: [-1.0], chest: [0, -0.25], legL: [-0.18], shinL: [0.2], legR: [0.12], shinR: [0.12] }, 1 - a * 0.7);
  if (r.pole) r.addPose(r.bow ? { weapon: [0.5] } : { armR: [-0.25, 0, -0.12], foreR: [-0.75], weapon: [-0.45] });
  const sw = robe ? 0.42 : 0.55 + run * 0.35;
  r.addPose({ legL: [-s * sw], legR: [s * sw], shinL: [Math.max(0, S(p + 2.2)) * (0.6 + run * 0.9)], shinR: [Math.max(0, S(p + 2.2 + Math.PI)) * (0.6 + run * 0.9)], footL: [s * 0.2], footR: [-s * 0.2], armL: [s * (0.35 + run * 0.4)], armR: [-s * (0.3 + run * 0.3)], foreL: [-run * 0.7], foreR: [-run * 0.5], hips: [0, s * 0.1] }, a);
  r.lift = Math.abs(S(p)) * 0.05 * a - 0.02 * a;
  const an = c.anim; let k = 18;
  if (an?.name === 'dead') { r.zero(); r.addPose({ hips: [-1.45, 0.2, 0.1], armL: [-0.3, 0, 1.1], armR: [0.2, 0, -1.2], legL: [-0.25, 0, 0.15], shinL: [0.4], neck: [0.2, 0.4] }); r.lift = -0.8; k = 7; }
  else if (c.stunT > 0) { r.addPose({ spine: [0.35, 0, S(t * 6) * 0.12], neck: [0.3, S(t * 5) * 0.3], armL: [0.1, 0, 0.3], armR: [0.1, 0, -0.3] }); }
  else if (c.dodgeT > 0 && !an) { r.addPose({ spine: [0.8], neck: [0.4], legL: [-1.2], shinL: [1.6], legR: [-0.6], shinR: [1.6], armL: [-0.8], foreL: [-1.5], armR: [-0.8], foreR: [-1.2] }); r.lift = -0.3; k = 26; }
  else if (an && HUMAN[an.name]) {
    const d = HUMAN[an.name], u = an.t / an.dur; k = 30; let pose = u < an.windup ? d.a : d.s === 'a' ? d.a : d.s;
    if (an.name === 'punch') { const f = Math.floor(u * 5) % 2, o = f ? 'L' : 'R', q = f ? 'R' : 'L', g = f ? 1 : -1; pose = { chest: [0.15, -g * 0.6], ['arm' + o]: [-1.55, 0, g * 0.02], ['fore' + o]: [-0.05], ['arm' + q]: [-0.3, 0, -g * 0.3], ['fore' + q]: [-2.1], weapon: [0.6] }; }
    const out = u > 0.82 ? (1 - u) / 0.18 : 1;
    r.fadePose(UP, 1 - out); if (h.speed < 0.6) r.fadePose(['legL', 'legR', 'shinL', 'shinR'], 1 - out * 0.8); r.addPose(pose, out); if (d.lift) r.lift += d.lift * out;
  }
  if (c.stat('block', 0) > 0.6 && (!an || an.name === 'block') && !c.form) { r.fadePose(UP, 0); r.addPose(HUMAN.block.a); }
  if (c.hitT > 0 && c.active) r.addPose({ spine: [-0.2, 0.15], neck: [-0.15] });
  const wind = S(t * 1.3) * 0.05 + S(t * 3.1) * 0.03, lift = clamp(h.speed * 0.13, 0, 0.85) + (c.dash ? 0.5 : 0);
  r.addPose({ cape1: [0.08 + lift * 0.75 + wind], cape2: [lift * 0.25 + S(t * 2.3 - 1) * 0.06 + s * a * 0.08], cape3: [lift * 0.12 + S(t * 2.9 - 2) * 0.09 + s * a * 0.1], skirt: [-Math.abs(s) * 0.05 * a] });
  r.commit(dt, k);
}

export function animateBeast(r, c, dt, h) {
  r.zero(); r.time += dt; const t = r.time, mv = clamp(h.speed / 4, 0, 1.6), a = clamp(mv * 1.8, 0, 1), run = smooth(0.6, 1.2, mv); r.phase += dt * (3 + h.speed * (r.kind === 'cat' ? 3.0 : 1.9)) * (h.speed > 0.15 ? 1 : 0); const p = r.phase, q = 0.55 + run * 0.35, off = run * 1.2;
  r.addPose({ legFL: [-S(p) * q], legBR: [-S(p + 0.3 - off) * q], legFR: [S(p + off * 0.4) * q], legBL: [S(p + 0.3 - off) * q], lowFL: [Math.max(0, S(p + 2)) * 0.9], lowFR: [Math.max(0, -S(p + 2)) * 0.9], lowBL: [-Math.max(0, -S(p + 2)) * 0.8], lowBR: [-Math.max(0, S(p + 2)) * 0.8], hips: [S(p) * 0.08 * run], chest: [-S(p) * 0.1 * run], neck: [0, 0, 0] }, a);
  r.addPose({ neck: [S(t * 1.1) * 0.05, S(t * 0.37) * 0.35 * (1 - a)], tail1: [0.25 + S(t * 1.2) * 0.1, S(t * 1.5) * 0.35], tail2: [0.2, S(t * 1.5 - 0.7) * 0.4], tail3: [0.15, S(t * 1.5 - 1.4) * 0.45] });
  const an = c.anim; let k = 16;
  if (an?.name === 'dead') { r.zero(); r.addPose({ hips: [0, 0, 1.5], neck: [0.3] }); r.lift = -r.b.hips.userData.rest.y * 0.65; k = 7; }
  else if (an?.name === 'pounce') { const u = an.t / an.dur; k = 28; if (u < an.windup) { r.addPose({ hips: [0.15], neck: [0.3], legFL: [-0.3], legFR: [-0.3], lowFL: [0.5], lowFR: [0.5] }); r.lift = -0.06; } else if (u < 0.7) { r.addPose({ hips: [-0.5], legFL: [-1.2], legFR: [-1.0], legBL: [0.6], legBR: [0.6], neck: [0.2], jaw: [0.5] }); r.lift = 0.12 * r.b.hips.userData.rest.y * 3; } }
  else if (r.kind === 'cat' && a < 0.05 && h.idle > 2.5) { r.addPose({ hips: [-0.75], legBL: [-0.75], legBR: [-0.75], lowBL: [0.9], lowBR: [0.9], legFL: [0.75], legFR: [0.75], neck: [0.5], tail1: [1.4, 0.6] }); r.lift = -0.07; k = 6; }
  r.commit(dt, k);
}

export function animateDragon(r, c, dt, h) {
  r.zero(); r.time += dt; const t = r.time, an = c.anim, flap = an?.name === 'flap', f = t * (flap ? 13 : 5.2 + h.speed * 0.25), w = S(f), w2 = S(f - 0.9);
  r.lift = -w * 0.22 + 0.1; const lean = clamp(h.speed * 0.05, 0, 0.35);
  r.addPose({ hips: [0.15 - lean * 0.4], wingL1: [0, 0.1, w * 0.75 + 0.15], wingR1: [0, -0.1, -w * 0.75 - 0.15], wingL2: [0, 0, w2 * 0.6 - 0.15], wingR2: [0, 0, -w2 * 0.6 + 0.15], neck1: [-0.35 + S(t * 2) * 0.05], neck2: [0.1], neck3: [0.25 + lean], head: [0.2, S(t) * 0.1], legFL: [0.7], legFR: [0.7], legBL: [0.9], legBR: [0.9], lowFL: [-0.9], lowFR: [-0.9], lowBL: [-0.6], lowBR: [-0.6], tail1: [0.1 + w * 0.05, S(t * 1.6) * 0.15], tail2: [0.05, S(t * 1.6 - 0.8) * 0.2], tail3: [-0.05, S(t * 1.6 - 1.6) * 0.3], tail4: [-0.1, S(t * 1.6 - 2.4) * 0.35] });
  if (an?.name === 'breath') r.addPose({ neck1: [0.35], neck2: [0.15], jaw: [0.6], head: [0.1] });
  r.commit(dt, 20);
}
