/** Záloha hráčov v skrytom priečinku aplikácie na Disku Google. Nič sa nenačíta ani neodošle, kým sa hráč sám neprihlási. */
const TOKEN = 'odotia-google', STATE = 'odotia-google-stav', LOGIN = 'https://accounts.google.com/o/oauth2/v2/auth', SCOPE = 'https://www.googleapis.com/auth/drive.appdata', API = 'https://www.googleapis.com/drive/v3/files', ABOUT = 'https://www.googleapis.com/drive/v3/about', UP = 'https://www.googleapis.com/upload/drive/v3/files';

export class Cloud {
  constructor({ clientId, file }, saves, env = globalThis) { this.id = clientId; this.file = file; this.saves = saves; this.env = env; this.token = null; this.until = 0; this.last = 0; this.busy = null; env.document?.addEventListener?.('visibilitychange', () => { if (env.document.hidden && this.on && this.dirty && !this.busy) this.sync().catch(() => {}); }); this.back = this.receive(); if (!this.offered) this.back = null; else if (!this.back) this.recall(); }
  /** Prihlásenie funguje iba na webovej stránke hry, nie v stiahnutom súbore ani vo vloženom okne. */
  get offered() { const e = this.env; return !!this.id && !e.odotiaSkuska && e.location?.protocol === 'https:' && e.top === e.self; }
  get on() { return !!this.token && Date.now() < this.until; }
  /** Účet, ktorého hráči sú práve v ponuke, aj keď prihlásenie medzitým vypršalo. */
  get who() { return this.saves.who; }
  /** Dočasná pamäť karty: prežije cestu na Google a späť aj obnovenie stránky, po zavretí karty zmizne. */
  keep(k, v) { try { if (v === null) this.env.sessionStorage.removeItem(k); else this.env.sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* bez nej sa treba po obnovení stránky prihlásiť znova */ } }
  kept(k) { try { return JSON.parse(this.env.sessionStorage.getItem(k)); } catch { return null; } }
  recall() { const t = this.kept(TOKEN); if (t && t.who === this.who?.id && Date.now() < t.until) { this.token = t.token; this.until = t.until; } }
  /** Adresa hry, na ktorú sa Google vracia. Presne tá istá musí byť v Google Cloud Console medzi Authorized redirect URIs. */
  get page() { const l = this.env.location; return l.origin + l.pathname.replace(/index\.html$/, ''); }
  /** Prihlásenie bez vyskakovacieho okna: karta s hrou prejde na Google a po povolení sa vráti. Výber účtu si Google pýta sám, keď ich je v prehliadači viac; hra ho vynúti iba pri `other` a hneď po odhlásení, aby ďalší hráč neskončil v cudzom účte. */
  go(other = false) {
    const state = this.env.crypto.randomUUID(); this.keep(STATE, state); const q = new URLSearchParams({ client_id: this.id, redirect_uri: this.page, response_type: 'token', scope: SCOPE, state }); if (other || this.left) q.set('prompt', 'select_account'); else if (this.who?.mail) q.set('login_hint', this.who.mail); this.env.location.assign(`${LOGIN}?${q}`);
  }
  /** Po návrate prečíta odpoveď za mriežkou a hneď ju z adresy zmaže. Cudziu odpoveď, o ktorú hra nežiadala, odmietne. */
  receive() {
    const l = this.env.location, q = new URLSearchParams((l?.hash ?? '').slice(1)); if (!q.has('access_token') && !(q.has('state') && q.has('error'))) return null;
    this.env.history.replaceState(null, '', l.pathname + (l.search ?? '')); const mine = this.kept(STATE); this.keep(STATE, null);
    if (!mine || q.get('state') !== mine) return { error: 'Prihlásenie sa nepodarilo overiť. Skús to znova.' }; if (q.has('error')) return { error: q.get('error') === 'access_denied' ? 'Prihlásenie bolo zrušené.' : `Google prihlásenie odmietol (${q.get('error').replace(/[^\w-]/g, '').slice(0, 40)}).` };
    if (!(q.get('scope') ?? '').split(' ').includes(SCOPE)) return { error: 'Bez povolenia ukladať údaje hry na Disk sa prihlásenie nedá dokončiť. Skús to znova a povolenie zaškrtni.' };
    return { token: q.get('access_token'), until: Date.now() + ((+q.get('expires_in') || 3600) - 60) * 1000 };
  }
  /** Dokončí prihlásenie po návrate z Googlu: zistí účet a spojí jeho hráčov. */
  async finish() {
    const r = this.back; this.back = null; if (r.error) throw new Error(r.error); this.token = r.token; this.until = r.until;
    try { const { user } = await (await this.call(`${ABOUT}?fields=user(permissionId,displayName,emailAddress)`)).json(); if (!/^\w{1,64}$/.test(user?.permissionId ?? '')) throw new Error('Google neposlal údaje o účte. Skús to znova.'); this.saves.enter({ id: user.permissionId, name: user.displayName || 'Google účet', mail: user.emailAddress || '' }); } catch (e) { this.token = null; throw e; }
    this.keep(TOKEN, { token: this.token, until: this.until, who: this.who.id }); return this.sync();
  }
  /** Pred odhlásením pošle posledný postup. Povolenie účtu ostáva, takže nabudúce stačí jedno ťuknutie. */
  async signOut() { if (this.on) try { await this.sync(); } catch { /* ostane v zariadení a pošle sa nabudúce */ } this.token = null; this.keep(TOKEN, null); this.saves.leave(); this.left = true; }
  async call(url, o = {}) { let r; try { r = await this.env.fetch(url, { ...o, headers: { ...o.headers, Authorization: `Bearer ${this.token}` } }); } catch { throw new Error('Disk Google je nedostupný. Skontroluj pripojenie. Postup zostal uložený v tomto zariadení.'); } if (r.status === 401) { this.token = null; this.keep(TOKEN, null); throw new Error('Prihlásenie vypršalo. Prihlás sa znova.'); } if (r.status === 403 && /accessNotConfigured|SERVICE_DISABLED/.test(await r.text().catch(() => ''))) throw new Error('V Google Cloud Console ešte nie je zapnuté Google Drive API. Postup zostal uložený v tomto zariadení.'); if (!r.ok) throw new Error('Disk Google teraz neodpovedá. Postup zostal uložený v tomto zariadení.'); return r; }
  /** Stiahne kópiu, spojí ju s hráčmi v zariadení a výsledok pošle späť. */
  sync() { return (this.busy ??= this.run().catch((e) => { this.dirty = true; throw e; }).finally(() => { this.busy = null; })); }
  async run() {
    const q = new URLSearchParams({ spaces: 'appDataFolder', fields: 'files(id)', orderBy: 'modifiedTime desc', pageSize: '1', q: `name='${this.file}'` }), id = (await (await this.call(`${API}?${q}`)).json()).files?.[0]?.id;
    if (id) { let far = null; try { far = await (await this.call(`${API}/${id}?alt=media`)).json(); } catch (e) { if (!(e instanceof SyntaxError)) throw e; } if (this.saves.newer(far)) throw new Error('Na Disku je postup z novšej verzie hry. Aktualizuj hru, potom sa spojí. Tvoj postup zostal uložený v tomto zariadení.'); if (far) this.saves.merge(far); }
    this.dirty = false; const body = JSON.stringify(this.saves.upload); if (id) await this.call(`${UP}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
    else { const b = 'odotia-hranica'; await this.call(`${UP}?uploadType=multipart`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: this.file, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--` }); }
    this.last = Date.now();
  }
  /** Počas hry stačí poslať kópiu raz za dve minúty. */
  nudge() { this.dirty = true; if (!this.on || this.busy || Date.now() - this.last < 120000) return; this.last = Date.now(); this.sync().catch(() => {}); }
}
