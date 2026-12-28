/** Bistuskova premena na leva: príde raz pri `at` zdravia a pri `back` sa vráti ľudská podoba. Zdravie sa nedopĺňa. V aréne je bez replík. */
export function premena(c, w) {
  const P = c.def.premena, k = c.hp / c.maxHp; if (!P) return;
  if (c.form?.lev) { if (k > P.back) return; stop(c); c.endForm(w); c.lockT = 0.7; povedz(c, w, P.spat); w.fx.ring(c.pos, 5, c.def.forms[P.form].color); w.fx.sound('vanish', c.pos); return; }
  if (c.ai.premena || k > P.at || k <= P.back) return;
  const F = c.def.forms[P.form]; c.ai.premena = true; stop(c); c.startForm(F, 1e6, w); for (const s of ['a2', 'a3', 'bonus']) c.cooldowns[`form:${s}`] = { t: F.abilities[s].first, max: F.abilities[s].first };
  c.playAnim('howl', 1.5, 0.6); c.lockT = 1.5; povedz(c, w, P.repliky); w.fx.supernova(c.pos.clone(), 5, F.color, 'fire'); w.fx.shake(0.5, c.pos); w.fx.sound('roar', c.pos);
}
const stop = (c) => { c.queue = []; c.dash = null; c.stunT = 0; c.anim = null; };
const povedz = (c, w, L) => { if (c.group !== 'arena') for (const l of L) w.bus.emit('bark', { ...l }); };
