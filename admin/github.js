/** Vydanie do živej hry. Kľúč zadá správca, ostáva iba v pamäti otvorenej stránky a posiela sa výhradne na api.github.com. V stránke ani v repozitári žiadny nie je, preto ju smie mať otvorenú ktokoľvek. */
export const REPO = 'bucala/Odotia', VETVA = 'main', SUBORY = ['public/ladenie.json', 'docs/ladenie.json'], SKUSKA = ['public/ladenie-skuska.json', 'docs/ladenie-skuska.json'];
export const text = (L) => `${JSON.stringify(L, null, 2)}\n`;
const zB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const CHYBY = { 401: 'GitHub kľúč neprijal. Skontroluj, či je celý a či mu nevypršala platnosť.', 403: 'Kľúč na to nemá oprávnenie. Potrebuje „Contents: Read and write“ pre repozitár Odotia. Ak je vetva main chránená, vydanie odtiaľto nepôjde.', 404: 'GitHub repozitár alebo súbor nenašiel. Kľúč naň asi nemá prístup.', 409: 'Medzitým sa v repozitári niečo zmenilo. Skús to znova.', 422: 'Medzitým pribudla v main iná zmena alebo je vetva chránená. Skús to znova.' };

export class GitHub {
  #kluc = null;
  constructor(siet = (...a) => fetch(...a)) { this.siet = siet; }
  get ma() { return !!this.#kluc; }
  zabudni() { this.#kluc = null; }
  async api(cesta, telo, sposob = telo ? 'POST' : 'GET') {
    const r = await this.siet(`https://api.github.com/repos/${REPO}${cesta}`, { method: sposob, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { Accept: 'application/vnd.github+json', ...(this.#kluc ? { Authorization: `Bearer ${this.#kluc}` } : {}) }, ...(telo ? { body: JSON.stringify(telo) } : {}) });
    if (!r.ok) throw Object.assign(new Error(CHYBY[r.status] ?? `GitHub odpovedal chybou ${r.status}.`), { stav: r.status }); return r.json();
  }
  /** Overí kľúč skôr, než sa použije. Neplatný sa hneď zahodí. */
  async prihlas(kluc) {
    kluc = String(kluc).trim(); if (!/^(github_pat_|gh[pousr]_)\w{20,}$/.test(kluc)) throw new Error('Toto nevyzerá ako kľúč GitHubu. Začína sa na github_pat_.'); this.#kluc = kluc;
    try { const r = await this.api(''); if (!r.permissions?.push) throw new Error('Kľúč vie repozitár iba čítať. Potrebuje „Contents: Read and write“.'); } catch (e) { this.zabudni(); throw e; }
  }
  async subor(cesta, ref = VETVA) { try { return JSON.parse(zB64((await this.api(`/contents/${cesta}?ref=${encodeURIComponent(ref)}`)).content)); } catch (e) { if (e.stav === 404) return null; throw e; } }
  async historia() { return (await this.api(`/commits?sha=${VETVA}&path=${encodeURIComponent(SUBORY[0])}&per_page=15`)).map((c) => ({ id: c.sha, sprava: c.commit.message.split('\n')[0], cas: c.commit.committer.date })); }
  /** Jeden commit s oboma súbormi. `subory` určujú, či ide o živú hru alebo testovaciu verziu. `povodne` je ladenie, z ktorého návrh vychádzal: ak je v main medzitým iné, nič sa neprepíše. Vetva sa nikdy neposúva nasilu. */
  async vydaj(L, sprava, povodne, subory = SUBORY) {
    if (!this.ma) throw new Error('Najprv zadaj kľúč.'); const hlava = (await this.api(`/git/ref/heads/${VETVA}`)).object.sha, teraz = await this.subor(subory[0], hlava);
    if (povodne && JSON.stringify(teraz ?? { verzia: 1 }) !== JSON.stringify(povodne)) throw new Error('V živej hre je medzitým iné ladenie, než z akého vychádza tvoj návrh. Klikni na „Načítať živú verziu“, porovnaj zmeny a vydaj znova.');
    const strom = (await this.api(`/git/commits/${hlava}`)).tree.sha, novy = await this.api('/git/trees', { base_tree: strom, tree: subory.map((path) => ({ path, mode: '100644', type: 'blob', content: text(L) })) }); if (novy.sha === strom) throw new Error('Táto verzia už presne toto ladenie má.');
    const c = await this.api('/git/commits', { message: sprava, tree: novy.sha, parents: [hlava] }); await this.api(`/git/refs/heads/${VETVA}`, { sha: c.sha, force: false }, 'PATCH'); return c.sha;
  }
}
/** Zoznam rozdielov dvoch ladení: [cesta, predtým, potom]. */
export function rozdiely(a, b, cesta = []) {
  const out = []; for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) { const x = a?.[k], y = b?.[k], p = [...cesta, k]; if ((x && typeof x === 'object') || (y && typeof y === 'object')) out.push(...rozdiely(x, y, p)); else if (x !== y) out.push([p, x, y]); } return out;
}
