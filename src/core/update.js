/** Nová verzia hry na webe. Hra sa sama nikdy neobnoví: iba ukáže malé tlačidlo a počká na hráča. */
const EVERY = 10 * 60000, SOON = 2 * 60000, FILES = /assets\/index-[\w-]+\.(?:js|css)/g;
/** Podpis verzie: názvy úvodných súborov obsahujú odtlačok ich obsahu. */
export const stamp = (html) => [...new Set(String(html).match(FILES) ?? [])].sort().join(' ');

export class Update {
  /** `prepare` pred obnovením uloží hru, `show` dostane true, keď je nová verzia pripravená. */
  constructor({ prepare, show, env = globalThis }) {
    this.env = env; this.prepare = prepare; this.show = show; this.ready = false; this.at = 0; const d = env.document; this.mine = /^https?:$/.test(env.location?.protocol ?? '') ? stamp([...d.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') ?? e.getAttribute('href')).join(' ')) : '';
    if (!this.mine) return; env.setTimeout(() => this.check(), 5000); env.setInterval(() => { if (!d.hidden) this.check(); }, EVERY); d.addEventListener('visibilitychange', () => { if (!d.hidden && Date.now() - this.at > SOON) this.check(); });
  }
  async check() {
    if (this.ready || !this.mine) return this.ready; this.at = Date.now();
    try { const l = this.env.location, r = await this.env.fetch(l.origin + l.pathname, { cache: 'no-store' }); if (!r.ok) return false; const s = stamp(await r.text()); if (s && s !== this.mine) { this.ready = true; this.show(true); } } catch { /* bez siete sa skúsi neskôr */ }
    return this.ready;
  }
  /** Prihlásenie Google ostáva: obnovenie stránky v tej istej karte dočasnú pamäť nemaže. */
  async apply() { if (this.busy) return; this.busy = true; try { await Promise.race([this.prepare(), new Promise((r) => this.env.setTimeout(r, 5000))]); } catch { /* postup je uložený v zariadení */ } this.env.location.reload(); }
}
