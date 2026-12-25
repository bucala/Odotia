/** Uložené hry viacerých hráčov na jednom zariadení: každý má vlastný postup a vlastnú zbierku koncov. */
const KEY = 'odotia-hraci-v1', OLD = 'odotia-save-v1', MARK = 'ODOTIA1.', VERSION = 1;
export const MAX_PLAYERS = 8, NAME_LEN = 20;

const uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36);
const cleanName = (s) => String(s ?? '').replace(/[<>&"'\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_LEN);
const sum = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
const obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** Uložená hra môže prísť aj zvonka, preto smie obsahovať iba krátke texty bez značiek, konečné čísla a jednoduché štruktúry. */
function plain(o, deep = 0) {
  if (o === null || typeof o === 'boolean') return true; if (typeof o === 'number') return Number.isFinite(o); if (typeof o === 'string') return o.length < 200 && !/[<>]/.test(o);
  if (typeof o !== 'object' || deep > 8) return false; const L = Object.entries(o); return L.length < 3000 && L.every(([k, v]) => k !== '__proto__' && k.length < 80 && !/[<>]/.test(k) && plain(v, deep + 1));
}

/** Je to hra, ktorú vieme otvoriť? `known` = { heroes, zones, quests }. */
export function validSave(s, known) {
  if (!obj(s) || !plain(s)) return false; if (!known.heroes.includes(s.hero) || !known.zones.includes(s.zone) || !Number.isInteger(s.step) || s.step < 0) return false;
  if (s.quest !== undefined && !known.quests.includes(s.quest)) return false; for (const k of ['side', 'flags', 'perks', 'usedProps', 'life', 'triggers', 'prog', 'bag']) if (s[k] !== undefined && !obj(s[k])) return false;
  for (const v of [s.level, s.hope, s.prog?.level, s.prog?.xp, s.prog?.need, s.prog?.points, s.bag?.coins, s.bag?.picks, s.bag?.seed]) if (v !== undefined && typeof v !== 'number') return false;
  return s.back === undefined || s.back === null || (s.back.back === undefined && validSave(s.back, known));
}
const b64 = (s) => { const b = new TextEncoder().encode(s); let t = ''; for (const c of b) t += String.fromCharCode(c); return btoa(t).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const un64 = (s) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)));

export class Saves {
  /** `store` je localStorage alebo čokoľvek s getItem/setItem/removeItem; bez neho sa hrá len z pamäte. */
  constructor(store, known) { this.store = store; this.known = known; this.lock = false; this.s = this.load(); this.onWrite = null; }
  load() {
    let s = null; try { s = JSON.parse(this.store.getItem(KEY)); } catch { /* prázdne alebo nedostupné úložisko */ }
    if (!obj(s) || !Array.isArray(s.list)) { s = { active: null, list: [], gone: {} }; let old = null; try { old = JSON.parse(this.store.getItem(OLD)); } catch { /* staršia hra nie je */ } s.list.push(this.fresh('Hráč 1', old && obj(old) ? old : null)); }
    s.gone = obj(s.gone) ? s.gone : {}; s.list = s.list.filter((p) => obj(p) && p.id).map((p) => ({ ...this.fresh(cleanName(p.name) || 'Hráč'), ...p, name: cleanName(p.name) || 'Hráč', endings: obj(p.endings) ? p.endings : {} })); if (!s.list.length) s.list.push(this.fresh('Hráč 1')); if (!s.list.some((p) => p.id === s.active)) s.active = s.list[0].id; return s;
  }
  fresh(name, save = null) { return { id: uid(), name, save, endings: {}, at: Date.now() }; }
  /** Vráti false, ak zariadenie zápis odmietlo; hra potom drží postup iba v pamäti. */
  flush() { this.ok = true; try { this.store.setItem(KEY, JSON.stringify(this.s)); } catch { this.ok = false; } this.onWrite?.(); return this.ok; }
  get list() { return this.s.list; }
  get active() { return this.s.list.find((p) => p.id === this.s.active); }
  get(id) { return this.s.list.find((p) => p.id === id); }
  touch(p) { p.at = Date.now(); return this.flush(); }

  name(want) { const base = cleanName(want) || `Hráč ${this.list.length + 1}`; let n = base; for (let i = 2; this.list.some((p) => p.name === n); i++) n = `${base.slice(0, NAME_LEN - 3)} ${i}`; return n; }
  create(name) { if (this.list.length >= MAX_PLAYERS) return null; const p = this.fresh(this.name(name)); this.list.push(p); this.s.active = p.id; this.flush(); return p; }
  rename(id, name) { const p = this.get(id), n = cleanName(name); if (!p || !n || n === p.name) return false; p.name = ''; p.name = this.name(n); this.touch(p); return true; }
  select(id) { if (!this.get(id)) return false; this.s.active = id; this.flush(); return true; }
  /** Zmazaného hráča si zapamätá, aby ho nevrátila staršia kópia z Google účtu. */
  remove(id) { if (!this.get(id)) return false; this.s.gone[id] = Date.now(); this.s.list = this.list.filter((p) => p.id !== id); if (!this.list.length) this.s.list.push(this.fresh('Hráč 1')); if (this.s.active === id) this.s.active = this.list[0].id; this.flush(); return true; }

  read() { return this.active.save; }
  write(save) { const p = this.active; p.save = structuredClone(save); return this.touch(p); }
  wipe() { const p = this.active; p.save = null; this.touch(p); }
  unlock(ending) { const p = this.active; p.endings[ending] ??= Date.now(); this.touch(p); }

  // ---- export a import -----------------------------------------------------
  pack(id = this.s.active) { const { name, save, endings, at } = this.get(id), body = JSON.stringify({ id, name, save, endings, at }); return JSON.stringify({ hra: 'Odotia', verzia: VERSION, sucet: sum(body), hrac: JSON.parse(body) }, null, 1); }
  code(id) { return MARK + b64(JSON.stringify(JSON.parse(this.pack(id)))); }
  /** Prečíta súbor alebo kód. Vráti { player } alebo { error } so zrozumiteľným dôvodom. */
  parse(text) {
    let o; const t = String(text ?? '').trim(); if (!t) return { error: 'Najprv vlož kód alebo vyber súbor.' }; if (t.length > 3e6) return { error: 'Toto je na uloženú hru priveľké.' };
    try { o = JSON.parse(t.startsWith(MARK) ? un64(t.slice(MARK.length).replace(/\s+/g, '')) : t); } catch { return { error: t.startsWith(MARK) ? 'Kód je neúplný. Skopíruj ho celý, od začiatku po koniec.' : 'Toto nie je uložená hra Odotia.' }; }
    if (!obj(o) || o.hra !== 'Odotia' || !obj(o.hrac)) return { error: 'Toto nie je uložená hra Odotia.' }; if (o.verzia > VERSION) return { error: 'Uložená hra je z novšej verzie. Obnov stránku a skús to znova.' };
    const { id, name, save, endings, at } = o.hrac; if (sum(JSON.stringify({ id, name, save, endings, at })) !== o.sucet) return { error: 'Uložená hra je poškodená alebo upravená.' };
    if (typeof id !== 'string' || !/^[a-z0-9]{4,40}$/.test(id) || (save !== null && !validSave(save, this.known)) || !obj(endings) || !plain(endings) || !Number.isFinite(at)) return { error: 'Uložená hra je poškodená alebo upravená.' };
    return { player: { id, name: cleanName(name) || 'Hráč', save, endings, at } };
  }
  /** `mode`: 'replace' prepíše rovnakého hráča, 'add' pridá nového. Zozbierané konce sa pri prepísaní spoja. */
  accept(player, mode = 'add') {
    const p = structuredClone(player), old = this.get(p.id); if (mode === 'replace' && old) Object.assign(old, { name: old.name, save: p.save, endings: { ...p.endings, ...old.endings }, at: Date.now() }); else { if (this.list.length >= MAX_PLAYERS) return null; if (old) p.id = uid(); delete this.s.gone[p.id]; p.name = this.name(p.name); p.at = Date.now(); this.list.push(p); }
    this.s.active = p.id; this.flush(); return this.active;
  }

  // ---- spojenie s kópiou z iného zariadenia -----------------------------------
  /** U každého hráča vyhrá novší postup, konce sa zjednotia a zmazaní ostanú zmazaní. */
  merge(other) {
    if (!obj(other) || !Array.isArray(other.list)) return false; const gone = { ...this.s.gone }; for (const [k, v] of Object.entries(obj(other.gone) ? other.gone : {})) if (Number.isFinite(v)) gone[k] = Math.max(gone[k] ?? 0, v);
    const mine = (p) => this.lock && p.id === this.s.active; // rozohraného hráča kópia nikdy nezmení ani nezmaže
    const by = new Map(this.list.map((p) => [p.id, p])); for (const q of other.list) { if (!obj(q) || typeof q.id !== 'string' || !Number.isFinite(q.at) || !obj(q.endings) || !plain(q.endings) || (q.save && !validSave(q.save, this.known))) continue; const p = by.get(q.id), n = { id: q.id, name: cleanName(q.name) || 'Hráč', save: q.save ?? null, endings: q.endings, at: q.at }; if (!p) by.set(q.id, n); else { const e = { ...q.endings, ...p.endings }; if (q.at > p.at && !mine(p)) Object.assign(p, n); p.endings = e; } }
    // prázdny hráč, ktorého zariadenie vytvorilo samo, nemá zostať medzi stiahnutými
    const L = [...by.values()].filter((p) => mine(p) || !(gone[p.id] >= p.at)), real = L.filter((p) => mine(p) || p.save || Object.keys(p.endings).length || !/^Hráč 1$/.test(p.name)); this.s.gone = gone; this.s.list = (real.length ? real : L).slice(0, 24); if (!this.list.length) this.s.list.push(this.fresh('Hráč 1')); if (!this.active) this.s.active = [...this.list].sort((a, b) => b.at - a.at)[0].id; this.flush(); return true;
  }
}
