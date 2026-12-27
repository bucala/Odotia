/** Chyby, ktoré sa stali počas hrania. Ostávajú iba v tejto karte prehliadača; hráč ich môže z pauzy skopírovať a poslať, sama hra nikam nič neposiela. */
const MAX = 20;
export class Errors {
  constructor(env = globalThis) {
    this.list = []; this.onNew = null;
    env.addEventListener?.('error', (e) => this.add(e.error ?? e.message)); env.addEventListener?.('unhandledrejection', (e) => this.add(e.reason));
  }
  /** Rovnaká chyba sa iba počíta, aby chyba v každej snímke nezaplnila pamäť. */
  add(e) {
    const text = `${e?.name ?? 'Chyba'}: ${e?.message ?? e}`.slice(0, 300), where = String(e?.stack ?? '').split('\n').filter((l) => /:\d+:\d+/.test(l)).slice(0, 4).map((l) => l.trim().replace(/https?:\/\/[^\s)]*\//g, '')).join(' < '), old = this.list.find((x) => x.text === text && x.where === where);
    if (old) { old.n++; return; } this.list.push({ text, where, n: 1, at: new Date().toISOString().slice(0, 19) }); if (this.list.length > MAX) this.list.shift(); this.onNew?.();
  }
  /** Text pre hlásenie: bez mena hráča, účtu a uloženej hry. */
  report(info = {}) { return ['Odotia, hlásenie o chybe', ...Object.entries(info).map(([k, v]) => `${k}: ${v}`), ...this.list.map((x) => `${x.at} ${x.n}× ${x.text}${x.where ? ` | ${x.where}` : ''}`)].join('\n'); }
}
