import { $, hlas } from './dom.js';

/** Most medzi administráciou a skúšobnou hrou v rámčeku. Hra má v ňom vlastné ukladanie (src/core/skusobna.js), takže skutočný postup sa nedá pokaziť. */
const TU = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('zdroj'), ADRESA = TU ? '../index.html' : '../docs/index.html', ram = $('hra');
export const zivaAdresa = TU ? '../ladenie.json' : '../docs/ladenie.json', testAdresa = '../docs/?skuska';
export const H = { g: null, L: null, rychlost: 1, boh: false, rana: false, bezCakania: false, mana: false, kruhy: false, mena: false, steny: false, obsluha: new Set(), zapisy: [], naZapis: null, casy: new Float32Array(240), n: 0, kresli: { calls: 0, triangles: 0 } };
export const okno = () => ram.contentWindow;
const pocuvaju = []; export const poSpusteni = (fn) => pocuvaju.push(fn);
export const vHre = () => { const g = H.g; if (!g?.hero || !g.zone) throw new Error('Najprv spusti skúšobnú hru v časti Skúšanie.'); return g; };

export function zapis(druh, text) { const z = H.zapisy, p = z.at(-1); if (p && p.druh === druh && p.text === text) p.n++; else { z.push({ druh, text, n: 1, cas: new Date().toLocaleTimeString('sk') }); if (z.length > 400) z.shift(); } H.naZapis?.(); }
function odpocuvaj(w) {
  if (w.odotiaAdmin) return; w.odotiaAdmin = true; for (const d of ['log', 'info', 'warn', 'error']) { const f = w.console[d].bind(w.console); w.console[d] = (...a) => { f(...a); zapis(d === 'info' ? 'log' : d, a.map((x) => (x instanceof w.Error ? x.stack ?? x.message : typeof x === 'object' ? (() => { try { return JSON.stringify(x)?.slice(0, 400); } catch { return String(x); } })() : String(x))).join(' ')); }; }
  w.addEventListener('error', (e) => zapis('error', e.message)); w.addEventListener('unhandledrejection', (e) => zapis('error', String(e.reason?.stack ?? e.reason)));
}
let pokus = 0;
/** Spustí hru nanovo. Vráti prísľub, ktorý sa splní, keď je v hlavnom menu. */
export function spusti() {
  const moj = ++pokus; H.g = null; ram.src = `${ADRESA}?admin=${Date.now()}`; const od = Date.now();
  return new Promise((ok, zle) => { const c = setInterval(() => {
    if (moj !== pokus) { clearInterval(c); return; } let w; try { w = okno(); if (w.document?.readyState && w.location.href !== 'about:blank') odpocuvaj(w); } catch { return; }
    const g = w.odotia; if (g?.state === 'menu') { clearInterval(c); if (!g.ladenie) return zle(new Error('Táto verzia hry ešte administráciu nepozná. Najprv treba vydať novú verziu hry.')); H.g = g; H.L = g.ladenie; napoj(g); for (const f of pocuvaju) f(g); ok(g); }
    else if (Date.now() - od > 120000) { clearInterval(c); zle(new Error('Hra sa do dvoch minút nespustila. Skús ju načítať znova.')); }
  }, 150); });
}
function napoj(g) {
  const chyt = g.input.grab.bind(g.input); g.input.grab = (...a) => { if (document.activeElement === ram) chyt(...a); }; // myš si hra vezme až po kliknutí do nej, inak by sa nedalo klikať na nástroje
  g.renderer.info.autoReset = false; const krok = g.advance.bind(g); g.advance = (dt) => { pred(g); krok(Math.max(1e-6, dt * H.rychlost)); }; const snimka = g.frame.bind(g); let last = 0;
  g.frame = (t) => { const I = g.renderer.info; H.kresli = { calls: I.render.calls, triangles: I.render.triangles }; I.reset(); snimka(t); if (last) H.casy[H.n++ % H.casy.length] = t - last; last = t; for (const f of H.obsluha) f(g); };
}
/** Výhody pre skúšanie. Držia sa pri živej hre každú snímku, lebo smrť či prechod ich inak zruší. */
function pred(g) {
  const h = g.hero; if (!h) return; const drz = (id, on, mods) => { const je = h.buffs.some((b) => b.id === id); if (on && !je) h.addBuff(id, mods, 1e9); else if (!on && je) h.buffs = h.buffs.filter((b) => b.id !== id); };
  drz('admin-boh', H.boh, { invulnerable: 1 }); drz('admin-rana', H.rana, { damage: 1000 }); if (H.bezCakania) for (const k in h.cooldowns) h.cooldowns[k].t = 0; if (H.mana) h.mana = h.maxMana; if (H.boh) h.dychT = undefined;
}

const cakaj = (ms) => new Promise((r) => setTimeout(r, ms)), hladaj = (o, k, co) => { if (!Object.hasOwn(o, k)) throw new Error(`${co} „${k}“ neexistuje.`); return k; };
const prog = (g, uroven) => { const X = g.data.upgrades.xpCurve; let need = X.base; for (let i = 1; i < uroven; i++) need = Math.round(need * X.growth); return { level: uroven, xp: 0, need, points: uroven - 1, up: {} }; };
export const Akcie = {
  async zacni({ hero = 'gadin', step = 0, zone, uroven = 1, mince = 0 } = {}) {
    const g = H.g; if (!g) throw new Error('Hra sa ešte načítava.'); const Q = g.data.quests.main; step = Math.min(Q.length - 1, Math.max(0, step)); H.rychlost ||= 1; g.shut?.();
    await g.begin({ side: {}, flags: {}, hero, step, zone: zone || Q[step].zone, prog: prog(g, uroven) }); g.bag.coins = mince; g.applyMods();
  },
  /** Skutočný postup hráča sa iba prečíta a do skúšobnej hry vstúpi jeho kópia. */
  hraci() { try { return (JSON.parse(localStorage.getItem('odotia-hraci-v1'))?.list ?? []).filter((p) => p.save).map((p) => ({ meno: p.name, save: p.save })); } catch { return []; } },
  async kopia(save) { const g = H.g, s = g?.savedGame(structuredClone(save)); if (!s) throw new Error('Tento postup sa nedá otvoriť.'); await g.begin(s); },
  zona(id) { const g = vHre(); hladaj(g.data.zones, id, 'Oblasť'); g.resume?.(); g.travel(id); return `Idem do oblasti ${g.data.zones[id].name}.`; },
  async uloha(id) { const g = vHre(), Q = g.data.quests.main, i = Number.isInteger(id) ? id : Q.findIndex((q) => q.id === id); if (!Q[i]) throw new Error(`Hlavná úloha „${id}“ neexistuje.`); const s = g.snapshot(Q[i].zone); s.step = i; delete s.quest; await g.begin(s); return Q[i].title; },
  splnit() { const g = vHre(), q = g.quests.current; if (!q) return 'Žiadna hlavná úloha nečaká.'; if (g.dialogue.active) throw new Error('Najprv dokonči rozhovor.'); if (!g.quests.here) { this.zona(q.zone); return `Úloha je v inej oblasti (${q.zone}), presúvam sa. Potom to skús znova.`; } if (!g.quests.started) throw new Error('Úloha sa ešte nezačala.'); g.quests.complete(); return `Splnené: ${q.title}`; },
  rozhovor() { const g = vHre(); let n = 0; while (g.dialogue.active && n++ < 300) g.dialogue.current.choices ? g.dialogue.choose(0) : g.dialogue.advance(); return n ? 'Rozhovor preskočený, pri voľbách prvá možnosť.' : 'Nikto práve nehovorí.'; },
  ciel() { const g = vHre(), t = g.target; if (!t) throw new Error('Teraz nie je kam ísť.'); g.hero.pos.set(t.x, 0, t.z); g.zoneMap.resolve(g.hero.pos, g.hero.radius); g.zoneMap.ground(g.hero.pos); g.snapCam = true; return 'Hrdina je pri cieli.'; },
  mince(n = 500) { const g = vHre(); g.bag.coins = Math.max(0, g.bag.coins + n); return `Mince: ${g.bag.coins}`; },
  uroven(n) { const g = vHre(); n = Math.min(60, Math.max(1, Math.round(n ?? g.prog.level + 1))); const up = g.prog.up, p = prog(g, n), dane = Object.values(up).reduce((a, b) => a + b, 0); Object.assign(g.prog, p, { up, points: Math.max(0, p.points - dane) }); g.applyMods(); g.hero.hp = g.hero.maxHp; return `Úroveň ${n}`; },
  lieč() { const g = vHre(); for (const c of g.party) { c.hp = c.maxHp; c.mana = c.maxMana; if (c.downT > 0) c.downT = 0.01; } return 'Družina je zdravá.'; },
  zabi() { const g = vHre(); let n = 0; for (const c of [...g.combat.chars]) if (c.team === 'enemy' && c.active) { c.buffs = c.buffs.filter((b) => !b.mods.invulnerable); c.shield = 0; c.takeDamage(1e9, g.hero, g.combat); n++; } return `Porazených: ${n}`; },
  vytvor(typ = 'vojak', n = 1) { const g = vHre(); hladaj(g.data.enemies, typ, 'Nepriateľ'); n = Math.min(12, Math.max(1, n)); const h = g.hero; for (let i = 0; i < n; i++) { const a = h.yaw + (i - (n - 1) / 2) * 0.35; g.spawnEnemy(typ, h.pos.x + Math.sin(a) * 6, h.pos.z + Math.cos(a) * 6); } return `${g.data.enemies[typ].name} × ${n}`; },
  pocasie(s = 'jasno') { const g = vHre(); if (!['jasno', 'dazd', 'burka', 'sneh'].includes(s)) throw new Error('Počasie je jasno, dazd, burka alebo sneh.'); g.ext.pocasie.zmen(s); return `Počasie: ${s}`; },
  rychlost(x = 1) { H.rychlost = Math.min(5, Math.max(0, Number(x))); return `Rýchlosť času: ${H.rychlost}×`; },
  stav() { return vHre().snapshot(); },
};

// ---- kreslenie nad hrou: kruhy postáv, mená, prekážky ----------------------------
const platno = $('kresba'), K = platno.getContext('2d');
export function kresli(g) {
  const w = okno().innerWidth, v = okno().innerHeight, on = g.hero && g.state === 'play' && (H.kruhy || H.mena || H.steny); if (!on) { if (platno.width > 1) platno.width = platno.height = 1; return; } if (platno.width !== w || platno.height !== v) { platno.width = w; platno.height = v; } K.clearRect(0, 0, w, v);
  const V = g.hero.pos.clone(), bod = (x, y, z) => g.project(V.set(x, y, z)), kruh = (p, r, farba, y = 0.08) => { K.strokeStyle = farba; K.beginPath(); let dal = false; for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832, q = bod(p.x + Math.sin(a) * r, p.y + y, p.z + Math.cos(a) * r); if (q.behind) { dal = false; continue; } dal ? K.lineTo(q.x, q.y) : K.moveTo(q.x, q.y); dal = true; } K.stroke(); };
  const napis = (p, y, t, farba) => { const q = bod(p.x, p.y + y, p.z); if (q.behind) return; K.fillStyle = '#000b'; const s = K.measureText(t).width; K.fillRect(q.x - s / 2 - 4, q.y - 15, s + 8, 18); K.fillStyle = farba; K.fillText(t, q.x - s / 2, q.y - 2); }; K.lineWidth = 2; K.font = '13px system-ui, sans-serif'; const h = g.hero.pos, blizko = (p, d) => Math.hypot(p.x - h.x, p.z - h.z) < d;
  for (const c of g.combat.chars) { if (c.dead || !blizko(c.pos, 60)) continue; const f = c.team === 'enemy' ? '#ff6b5e' : '#7cc4ff'; if (H.kruhy) kruh(c.pos, c.radius, f); if (H.mena) napis(c.pos, c.height * 1.3, `${c.name} ${Math.ceil(c.hp)}/${c.maxHp}`, f); }
  if (H.mena) { for (const n of g.npcs) if (blizko(n.pos, 40)) napis(n.pos, 2.2, `${n.id}`, '#ffe08a'); for (const p of g.portals) if (blizko(p, 60)) napis({ x: p.x, y: g.zoneMap.heightAt(p.x, p.z), z: p.z }, 3, `→ ${p.to}${g.isOpen(p) ? '' : ' (zatvorené)'}`, '#c9a0ff'); }
  if (H.steny) { let n = 0; for (const c of g.zoneMap.statics) { if (n > 250) break; if (!blizko(c, 24)) continue; n++; const y = g.zoneMap.heightAt(c.x, c.z); if (c.r !== undefined) { kruh({ x: c.x, y, z: c.z }, c.r, '#8cff9a'); continue; } if (c.hx === undefined) continue; const s = Math.sin(c.rot ?? 0), k = Math.cos(c.rot ?? 0); K.strokeStyle = '#8cff9a'; K.beginPath(); let dal = false; for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]) { const x = a * c.hx, z = b * c.hz, q = bod(c.x + x * k + z * s, y + 0.1, c.z - x * s + z * k); if (q.behind) { dal = false; continue; } dal ? K.lineTo(q.x, q.y) : K.moveTo(q.x, q.y); dal = true; } K.stroke(); } }
}
H.obsluha.add(kresli);
export { cakaj, hlas };
