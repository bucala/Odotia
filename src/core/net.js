/** Sťahovanie častí hry podľa potreby. Výpadok siete skúsi preklenúť opakovaním, hra kvôli nemu nikdy nezostane stáť. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function grab(url, tries = 4) {
  for (let i = 0; ; i++) { try { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status}`); return await r.arrayBuffer(); } catch (e) { if (i >= tries - 1 || e.message === '404') throw e; await wait(400 * 3 ** i); } }
}
/** Balíčky súborov s pamäťou na posledné použité; ten istý sa nikdy nesťahuje dvakrát naraz. */
export class Packs {
  constructor(urls, keep = 8, get = grab) { this.urls = urls; this.keep = keep; this.get = get; this.map = new Map(); }
  load(i) {
    let p = this.map.get(i); if (p) this.map.delete(i); else { p = this.get(this.urls[i]); p.catch(() => { if (this.map.get(i) === p) this.map.delete(i); }); }
    this.map.set(i, p); while (this.map.size > this.keep) this.map.delete(this.map.keys().next().value); return p;
  }
  /** Výrez z balíčka ako samostatný ArrayBuffer (dekodér zvuku si ho prisvojí). */
  async cut([i, at, len]) { return (await this.load(i)).slice(at, at + len); }
}
