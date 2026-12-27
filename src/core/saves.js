/** Uložené hry viacerých hráčov na jednom zariadení: každý má vlastný postup a vlastnú zbierku koncov. */
export const KEY = 'odotia-hraci-v1'; const OLD = 'odotia-save-v1', MARK = 'ODOTIA1.', VERSION = 1;
export const MAX_PLAYERS = 8, NAME_LEN = 20;

const uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36);
const cleanName = (s) => String(s ?? '').replace(/[<>&"'\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_LEN);
const sum = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
const obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** Znaky, ktorými by sa dal do stránky prepašovať kód, a tvar identifikátora hráča. */
const BAD = /[<>"'`&]/, ID = /^[a-z0-9]{4,40}$/, past = (t) => Math.min(t, Date.now());
/** Uložená hra môže prísť aj zvonka, preto smie obsahovať iba krátke texty bez značiek a úvodzoviek, konečné čísla a jednoduché štruktúry. */
function plain(o, deep = 0) {
  if (o === null || typeof o === 'boolean') return true; if (typeof o === 'number') return Number.isFinite(o); if (typeof o === 'string') return o.length < 200 && !BAD.test(o);
  if (typeof o !== 'object' || deep > 8) return false; const L = Object.entries(o); return L.length < 3000 && L.every(([k, v]) => k !== '__proto__' && k.length < 80 && !BAD.test(k) && plain(v, deep + 1));
}

/** Má to bezpečný tvar uloženej hry? Neznámu úlohu či oblasť zo staršej verzie rieši až `transfer`. */
export function safeSave(s) {
  if (!obj(s) || !plain(s) || typeof s.hero !== 'string' || typeof s.zone !== 'string' || !Number.isInteger(s.step) || s.step < 0 || !['undefined', 'string'].includes(typeof s.quest)) return false; if (s.v !== undefined && !Number.isInteger(s.v)) return false; if (s.done !== undefined && !(Array.isArray(s.done) && s.done.every((x) => typeof x === 'string'))) return false;
  for (const k of ['side', 'flags', 'perks', 'usedProps', 'life', 'triggers', 'prog', 'bag']) if (s[k] !== undefined && !obj(s[k])) return false;
  for (const v of [s.level, s.hope, s.prog?.level, s.prog?.xp, s.prog?.need, s.prog?.points, s.bag?.coins, s.bag?.picks, s.bag?.seed, ...Object.values(s.prog?.up ?? {})]) if (v !== undefined && typeof v !== 'number') return false;
  return s.back === undefined || s.back === null || (s.back.back === undefined && safeSave(s.back));
}
/** Je to hra, ktorú vieme otvoriť? `known` = { heroes, zones, quests, version, transfer }. */
export const validSave = (s, known) => safeSave(s) && known.heroes.includes(s.hero) && known.zones.includes(s.zone) && (s.quest === undefined || known.quests.includes(s.quest)) && (!s.back || validSave(s.back, known));
const b64 = (s) => { const b = new TextEncoder().encode(s); let t = ''; for (const c of b) t += String.fromCharCode(c); return btoa(t).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const un64 = (s) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)));

export class Saves {
  /** `store` je localStorage alebo čokoľvek s getItem/setItem/removeItem; bez neho sa hrá len z pamäte. */
  constructor(store, known) { this.store = store; this.known = known; this.lock = false; this.onWrite = null; this.clash = null; this.load(); this.mark(); }
  load() {
    let s = null; try { s = JSON.parse(this.store.getItem(KEY)); } catch { /* prázdne alebo nedostupné úložisko */ }
    if (!obj(s) || !Array.isArray(s.list)) { s = { active: null, list: [], gone: {} }; let old = null; try { old = JSON.parse(this.store.getItem(OLD)); } catch { /* staršia hra nie je */ } s.list.push(this.fresh('Hráč 1', old && obj(old) ? old : null)); }
    s.gone = obj(s.gone) ? s.gone : {}; s.list = s.list.filter((p) => obj(p) && ID.test(p.id)).map((p) => ({ ...this.fresh(cleanName(p.name) || 'Hráč'), ...p, name: cleanName(p.name) || 'Hráč', endings: obj(p.endings) ? p.endings : {} })); s.who = obj(s.who) && typeof s.who.id === 'string' ? s.who : null; this.s = s; this.settle(); return s;
  }
  /** Nový hráč patrí účtu, ktorý je práve prihlásený. Bez účtu patrí iba zariadeniu. */
  fresh(name, save = null) { return { id: uid(), name, save, endings: {}, at: Date.now(), ...(this.s?.who ? { owner: this.s.who.id } : {}) }; }
  /** Vždy musí byť aspoň jeden hráč a niektorý z nich vybraný. */
  settle() { if (!this.list.length) this.s.list.push(this.fresh('Hráč 1')); if (!this.active) this.s.active = [...this.list].sort((a, b) => b.at - a.at)[0].id; }

  // ---- Google účty: na jednom zariadení má každý iba svojich hráčov ----------------
  get who() { return this.s.who; }
  enter(who) { this.s.who = who; this.settle(); this.flush(); }
  leave() { this.enter(null); }
  /** Hráči zariadenia s nejakým postupom, ktorí zatiaľ nepatria žiadnemu účtu. */
  get guests() { return this.s.list.filter((p) => !p.owner && (p.save || Object.keys(p.endings).length)); }
  /** Prenesie ich do prihláseného účtu. Ak tam taký hráč už je, ostane novší postup. */
  adopt() {
    const id = this.who?.id; if (!id) return; const move = this.guests, last = [...move].sort((a, b) => b.at - a.at)[0];
    for (const p of move) { const twin = this.get(p.id); if (!twin) { p.name = this.name(p.name); p.owner = id; continue; } if (p.at > twin.at) Object.assign(twin, { save: p.save, at: p.at }); twin.endings = { ...p.endings, ...twin.endings }; this.s.list = this.s.list.filter((q) => q !== p); }
    this.prune(); if (last) this.s.active = last.id; this.flush();
  }
  /** Prázdny „Hráč 1“, ktorého zariadenie vytvorilo samo, nezavadzia medzi skutočnými hráčmi. */
  prune() { const real = (p) => p.save || Object.keys(p.endings).length || p.name !== 'Hráč 1' || (this.lock && p.id === this.s.active); if (this.list.some(real)) { const L = new Set(this.list.filter((p) => !real(p))); this.s.list = this.s.list.filter((p) => !L.has(p)); } }

  // ---- viac otvorených kariet: každá má v pamäti vlastnú kópiu, do zariadenia preto zapisuje iba to, čo sama zmenila ----
  raw() { try { return this.store.getItem(KEY); } catch { return null; } }
  /** Zapamätá si, v akom stave je zariadenie po poslednom čítaní alebo zápise tejto karty. */
  mark(raw = this.raw()) { this.last = raw; let s = null; try { s = JSON.parse(raw); } catch { /* prázdne úložisko */ } this.base = new Map((Array.isArray(s?.list) ? s.list : []).filter(obj).map((p) => [p.id, JSON.stringify(p.save ?? null)])); this.whoWas = s?.who?.id; }
  /** Čo sa má zapísať, ak medzitým zapisovala iná karta. Jej hráči ostanú; ak obe zmenili toho istého, vyhrá postup, ktorý je už v zariadení, a táto karta to ohlási ako `clash`. */
  blend() {
    const raw = this.raw(); if (raw === this.last && !this.clash) return this.s; let d = null; try { d = JSON.parse(raw); } catch { /* zmazané alebo poškodené */ } if (!obj(d) || !Array.isArray(d.list)) return this.s;
    const L = d.list.filter((p) => obj(p) && ID.test(p.id) && obj(p.endings)), out = []; if (obj(d.gone)) for (const [k, v] of Object.entries(d.gone)) if (ID.test(k) && Number.isFinite(v)) this.s.gone[k] = Math.max(this.s.gone[k] ?? 0, v); this.clash = null;
    for (const p of this.s.list) {
      const q = L.find((x) => x.id === p.id); if (!q) { if (!this.base.has(p.id) || (this.lock && p.id === this.s.active)) out.push(p); continue; } // v druhej karte ho zmazali, rozohraný však ostáva
      const was = this.base.get(p.id), theirs = JSON.stringify(q.save ?? null), mine = JSON.stringify(p.save ?? null); p.endings = { ...q.endings, ...p.endings };
      if (theirs === was || theirs === mine) { out.push(p); continue; } if (mine === was && !(this.lock && p.id === this.s.active)) { Object.assign(p, { save: q.save, name: cleanName(q.name) || p.name, at: q.at }); out.push(p); continue; }
      this.clash = p.id; out.push({ ...q, endings: p.endings });
    }
    const fresh = L.filter((q) => !this.s.list.some((p) => p.id === q.id) && !(this.s.gone[q.id] >= q.at)); this.s.list.push(...fresh.map((q) => ({ ...this.fresh(cleanName(q.name) || 'Hráč'), ...q, owner: q.owner }))); this.s.list = this.s.list.filter((p) => out.some((x) => x.id === p.id) || fresh.some((x) => x.id === p.id));
    return { ...this.s, who: this.s.who?.id === this.whoWas && this.whoWas !== d.who?.id ? d.who : this.s.who, list: [...out, ...fresh] };
  }
  /** Hráč sa rozhodol nechať postup z tejto karty aj napriek novšiemu v zariadení. */
  claim() { this.clash = null; this.mark(); return this.touch(this.active); }
  /** V zariadení zapisovala iná karta. Kým sa tu nehrá, stačí prevziať jej stav; prihlásenie si každá karta drží svoje. */
  refresh() { if (this.lock || this.raw() === this.last) return false; const { who, active } = this.s; this.load(); this.s.who = who; if (this.list.some((p) => p.id === active)) this.s.active = active; this.settle(); this.clash = null; this.mark(); return true; }

  /** Vráti false, ak sa postup nezapísal: zariadenie ho odmietlo alebo ho medzitým zmenila iná karta. Hra ho potom drží iba v pamäti. */
  flush() {
    this.ok = true; const s = this.blend(), text = JSON.stringify(s); try { this.store.setItem(KEY, text); } catch { this.ok = false; }
    if (this.ok) { const base = this.clash ? this.base : null; this.mark(text); if (base) this.base.set(this.clash, base.get(this.clash)); this.kept = this.clash ? s.list.find((p) => p.id === this.clash) : null; } this.onWrite?.(); return this.ok && !this.clash;
  }
  get list() { const id = this.s.who?.id; return this.s.list.filter((p) => p.owner === id); }
  get active() { return this.list.find((p) => p.id === this.s.active); }
  get(id) { return this.list.find((p) => p.id === id); }
  touch(p) { p.at = Date.now(); return this.flush(); }

  name(want) { const base = cleanName(want) || `Hráč ${this.list.length + 1}`; let n = base; for (let i = 2; this.list.some((p) => p.name === n); i++) n = `${base.slice(0, NAME_LEN - 3)} ${i}`; return n; }
  create(name) { if (this.list.length >= MAX_PLAYERS) return null; const p = this.fresh(this.name(name)); this.s.list.push(p); this.s.active = p.id; this.flush(); return p; }
  rename(id, name) { const p = this.get(id), n = cleanName(name); if (!p || !n || n === p.name) return false; p.name = ''; p.name = this.name(n); this.touch(p); return true; }
  select(id) { if (!this.get(id)) return false; this.s.active = id; this.flush(); return true; }
  /** Zmazaného hráča si zapamätá, aby ho nevrátila staršia kópia z Google účtu. */
  remove(id) { const p = this.get(id); if (!p) return false; this.s.gone[id] = Date.now(); this.s.list = this.s.list.filter((q) => q !== p); this.settle(); this.flush(); return true; }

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
    let { id, name, save, endings, at } = o.hrac; if (sum(JSON.stringify({ id, name, save, endings, at })) !== o.sucet) return { error: 'Uložená hra je poškodená alebo upravená.' };
    if (this.known?.transfer && safeSave(save)) { const t = this.known.transfer(save); if (t?.newer) return { error: 'Uložená hra je z novšej verzie. Obnov stránku a skús to znova.' }; if (t) save = t.save; }
    if (typeof id !== 'string' || !ID.test(id) || (save !== null && !validSave(save, this.known)) || !obj(endings) || !plain(endings) || !Number.isFinite(at)) return { error: 'Uložená hra je poškodená alebo upravená.' };
    return { player: { id, name: cleanName(name) || 'Hráč', save, endings, at: past(at) } };
  }
  /** `mode`: 'replace' prepíše rovnakého hráča, 'add' pridá nového. Zozbierané konce sa pri prepísaní spoja. */
  accept(player, mode = 'add') {
    const p = structuredClone(player), old = this.get(p.id); if (mode === 'replace' && old) Object.assign(old, { name: old.name, save: p.save, endings: { ...p.endings, ...old.endings }, at: Date.now() }); else { if (this.list.length >= MAX_PLAYERS) return null; if (old) p.id = uid(); delete this.s.gone[p.id]; p.name = this.name(p.name); p.at = Date.now(); if (this.who) p.owner = this.who.id; this.s.list.push(p); }
    this.s.active = p.id; this.flush(); return this.active;
  }

  /** Čo patrí na Disk prihláseného účtu: jeho hráči a nič cudzie. */
  get upload() { return { verzia: this.known?.version ?? 1, list: this.list.map((p) => (p.id === this.clash && this.kept ? this.kept : p)).map(({ id, name, save, endings, at }) => ({ id, name, save, endings, at })), gone: this.s.gone }; }

  // ---- spojenie s kópiou z iného zariadenia -----------------------------------
  /** Kópiu z novšej verzie hry táto verzia nesmie čítať ani prepísať. */
  newer(other) { return obj(other) && other.verzia > (this.known?.version ?? 1); }
  /** U každého hráča vyhrá novší postup, konce sa zjednotia a zmazaní ostanú zmazaní. */
  merge(other) {
    if (!obj(other) || !Array.isArray(other.list)) return false; const gone = { ...this.s.gone }; for (const [k, v] of Object.entries(obj(other.gone) ? other.gone : {})) if (ID.test(k) && Number.isFinite(v)) gone[k] = Math.max(gone[k] ?? 0, past(v));
    const mine = (p) => this.lock && p.id === this.s.active; // rozohraného hráča kópia nikdy nezmení ani nezmaže
    const by = new Map(this.list.map((p) => [p.id, p])); for (const q of other.list) { if (!obj(q) || !ID.test(q.id) || !Number.isFinite(q.at) || !obj(q.endings) || !plain(q.endings) || (q.save && !safeSave(q.save))) continue; const p = by.get(q.id), n = { id: q.id, name: cleanName(q.name) || 'Hráč', save: q.save ?? null, endings: q.endings, at: past(q.at), ...(this.who ? { owner: this.who.id } : {}) }; if (!p) by.set(q.id, n); else { const e = { ...q.endings, ...p.endings }; if (n.at > p.at && !mine(p)) Object.assign(p, n); p.endings = e; } }
    const own = new Set(this.list), L = [...by.values()].filter((p) => mine(p) || !(gone[p.id] >= p.at)); this.s.gone = gone; this.s.list = [...this.s.list.filter((p) => !own.has(p)), ...L.slice(0, 24)]; this.prune(); this.settle(); this.flush(); return true;
  }
}
