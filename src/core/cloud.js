/** Záloha hráčov v skrytom priečinku aplikácie na Disku Google. Nič sa nenačíta ani neodošle, kým sa hráč sám neprihlási. */
const SCRIPT = 'https://accounts.google.com/gsi/client', SCOPE = 'https://www.googleapis.com/auth/drive.appdata', API = 'https://www.googleapis.com/drive/v3/files', ABOUT = 'https://www.googleapis.com/drive/v3/about', UP = 'https://www.googleapis.com/upload/drive/v3/files';

export class Cloud {
  constructor({ clientId, file }, saves, env = globalThis) { this.id = clientId; this.file = file; this.saves = saves; this.env = env; this.token = null; this.until = 0; this.last = 0; this.busy = null; env.document?.addEventListener?.('visibilitychange', () => { if (env.document.hidden && this.on && this.dirty && !this.busy) this.sync().catch(() => {}); }); }
  /** Prihlásenie funguje iba na webovej stránke hry, nie v stiahnutom súbore ani vo vloženom okne. */
  get offered() { const e = this.env; return !!this.id && e.location?.protocol === 'https:' && e.top === e.self; }
  get on() { return !!this.token && Date.now() < this.until; }
  /** Účet, ktorého hráči sú práve v ponuke, aj keď prihlásenie medzitým vypršalo. */
  get who() { return this.saves.who; }
  script() { return (this.ready ??= new Promise((ok, no) => { const s = this.env.document.createElement('script'); s.src = SCRIPT; s.async = true; s.onload = ok; s.onerror = () => { this.ready = null; no(new Error('Google sa nepodarilo načítať. Skontroluj pripojenie.')); }; this.env.document.head.append(s); })); }
  /** `other` ponúkne výber iného účtu. */
  async signIn(other = false) {
    await this.busy?.catch(() => {}); await this.script(); await new Promise((ok, no) => { this.env.google.accounts.oauth2.initTokenClient({ client_id: this.id, scope: SCOPE, ...(other ? { prompt: 'select_account' } : this.who?.mail ? { login_hint: this.who.mail, prompt: '' } : {}), callback: (r) => { if (r.error || !r.access_token) return no(new Error('Prihlásenie sa nedokončilo.')); if (!this.env.google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return no(new Error('Bez povolenia ukladať údaje hry sa záloha nedá vytvoriť.')); this.token = r.access_token; this.until = Date.now() + (r.expires_in - 60) * 1000; ok(); }, error_callback: (e) => no(new Error(e?.type === 'popup_failed_to_open' ? 'Prehliadač zablokoval prihlasovacie okno. Povoľ vyskakovacie okná a ťukni znova.' : 'Prihlásenie sa zavrelo skôr, než sa dokončilo.')) }).requestAccessToken(); });
    const { user } = await (await this.call(`${ABOUT}?fields=user(permissionId,displayName,emailAddress)`)).json(); if (!user?.permissionId) throw new Error('Google neposlal údaje o účte. Skús to znova.');
    this.saves.enter({ id: user.permissionId, name: user.displayName || 'Google účet', mail: user.emailAddress || '' }); return this.sync();
  }
  /** Pred odhlásením pošle posledný postup. Povolenie účtu ostáva, takže nabudúce stačí jedno ťuknutie. */
  async signOut() { if (this.on) try { await this.sync(); } catch { /* ostane v zariadení a pošle sa nabudúce */ } this.token = null; this.saves.leave(); }
  async call(url, o = {}) { const r = await this.env.fetch(url, { ...o, headers: { ...o.headers, Authorization: `Bearer ${this.token}` } }); if (r.status === 401) { this.token = null; throw new Error('Prihlásenie vypršalo. Prihlás sa znova.'); } if (!r.ok) throw new Error('Disk Google teraz neodpovedá. Postup zostal uložený v tomto zariadení.'); return r; }
  /** Stiahne kópiu, spojí ju s hráčmi v zariadení a výsledok pošle späť. */
  sync() { return (this.busy ??= this.run().catch((e) => { this.dirty = true; throw e; }).finally(() => { this.busy = null; })); }
  async run() {
    const q = new URLSearchParams({ spaces: 'appDataFolder', fields: 'files(id)', orderBy: 'modifiedTime desc', pageSize: '1', q: `name='${this.file}'` }), id = (await (await this.call(`${API}?${q}`)).json()).files?.[0]?.id;
    if (id) { let far = null; try { far = await (await this.call(`${API}/${id}?alt=media`)).json(); } catch (e) { if (!(e instanceof SyntaxError)) throw e; } if (far) this.saves.merge(far); }
    this.dirty = false; const body = JSON.stringify(this.saves.upload); if (id) await this.call(`${UP}/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
    else { const b = 'odotia-hranica'; await this.call(`${UP}?uploadType=multipart`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: this.file, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--` }); }
    this.last = Date.now();
  }
  /** Počas hry stačí poslať kópiu raz za dve minúty. */
  nudge() { this.dirty = true; if (!this.on || this.busy || Date.now() - this.last < 120000) return; this.last = Date.now(); this.sync().catch(() => {}); }
}
