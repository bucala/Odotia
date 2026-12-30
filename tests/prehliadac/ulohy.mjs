/** Dáma s Gelertom a nové úlohy krajov v skutočnej hre. Funkcie bežia na stránke. */
const pomoc = () => {
  const g = odotia, run = (s) => { for (let i = 0; i < s * 30; i++) g.advance(1 / 30); }, skip = () => { for (let i = 0; i < 80 && g.dialogue.active; i++) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance(); }, put = (x, z) => { g.hero.pos.set(x, 0, z); g.zoneMap.ground(g.hero.pos); }, uloha = (id) => g.data.quests.side.find((q) => q.id === id);
  window.T = { g, run, skip, put, uloha, wait: (t) => new Promise((r) => setTimeout(r, t)), klik: (s) => document.querySelector(s)?.click() };
};
/** Vsadí päťdesiat mincí, potiahne raz a partiu odloží. */
const zacni = async () => { const { g, run, skip, put, wait, klik } = T; g.bag.coins = 60; put(22, 14); run(0.5); g.talk(g.npcs.find((n) => n.id === 'gelert')); await wait(30); skip(); run(0.3); klik('[data-s="2"]'); klik('[data-a=hraj]'); const m = g.bag.coins, A = () => document.activeElement, sip = (key) => A().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })), od = +A().dataset.p; sip('ArrowRight'); const klavesy = [od, +A().dataset.p]; sip('ArrowLeft'); A().click(); klik('.doska .kam'); klik('[data-a=tah]'); klik('[data-a=ok]'); return { klavesy, mince: m, zostala: !!g.life.dama.hra, stav: g.state }; };
/** Dohrá odloženú partiu z výhodnej pozície a po výhre odovzdá úlohu. */
const dohraj = async () => {
  const { g, run, skip, put, wait, klik } = T, D = g.life.dama, pred = [g.bag.coins, D.stavka?.n, !!D.hra]; put(22, 14); run(0.5); D.hra.P.fill(0); D.hra.P[32] = 1; D.hra.P[27] = -1; D.hra.na = 1; g.npcs.find((n) => n.id === 'gelert').go(); const skok = document.querySelectorAll('.doska .moze').length; klik('.doska .moze'); klik('.doska .kam'); klik('[data-a=tah]'); await wait(900); const text = document.querySelector('.dama').innerText; klik('[data-a=ok]'); await wait(30); skip(); run(0.3);
  return { pred, skok, vyhra: /Výhra/i.test(text), mince: g.bag.coins, uloha: g.quests.side.p_dama.state, ihla: !!g.ext.gelert.ihla };
};
/** Zbor a lávka v bažinách, syry pod horou a roh pri brlohu. */
const kraje = () => {
  const { g, run, skip, put, uloha } = T, Q = g.quests, r = {}, prec = () => { for (const c of g.combat.chars) if (c.team === 'enemy') c.pos.set(400, 0, 400); }, diel = (k) => g.ext.diely.find((d) => d[k]), zone = (z) => { g.setZone(z); Q.enterZone(z); skip(); run(0.2); skip(); prec(); };
  zone('baziny'); Q.startSide(uloha('b_zbor')); Q.startSide(uloha('b_lavka')); skip(); for (const z of diel('zaby').zaby) { put(1, 62); z.pos.set(2, 0, 62.5); prec(); run(2.5); } r.zbor = Q.side.b_zbor.state; for (const p of g.props.filter((p) => p.tag === 'dosky')) g.useProp(p); put(12.1, 60.4); g.fighting = false; run(0.2); prec(); run(0.2); r.znacka = g.near?.label; g.near?.go(); r.lavka = Q.side.b_lavka.state; zone('les'); zone('baziny'); r.ostala = g.zoneMap.oprava === true;
  zone('les'); Q.startSide(uloha('o_obri')); skip(); for (const s of diel('obri').syry) { put(3, -40); s.p.set(4, 0, -41); s.vx = 1; s.vz = -1; run(2); } r.syry = Q.side.o_obri.state; Q.finishSide(uloha('o_obri')); skip(); r.mier = diel('obri').obri.every((c) => c.mier);
  zone('mraz'); Q.startSide(uloha('o_hrungar')); skip(); put(-6, -39.5); run(0.3); r.roh = g.near?.label; g.near?.go(); r.odkaz = Q.side.o_hrungar.state; return r;
};
export const UL2 = { pomoc, zacni, dohraj, kraje };
