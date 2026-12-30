const NIC = [];
/** Kraj, v ktorom sa vedľajšia úloha práve odohráva: cieľ môže ležať inde než ten, kto ju zadal. */
export const kraj = (q, s) => (s?.state === 'active' ? q.objective.zone ?? q.zone : q.zone);
/** Hlavná dejová línia + vedľajšie questy. Postup riadia výhradne udalosti z EventBusu. */
export class QuestSystem {
  constructor({ data, zones, bus, run }) {
    this.data = data; this.zones = zones; this.bus = bus; this.run = run;
    this.step = 0; this.busy = false; this.progress = 0; this.side = {}; this.zone = null; this.started = false;
    bus.on('enemy:killed', ({ char }) => this.each('kill', (o) => o.groups.includes(char.group)));
    bus.on('area:enter', ({ area }) => this.each('reach', (o) => o.area === area));
    bus.on('prop:used', ({ prop }) => this.each(['collect', 'interact'], (o) => o.tag === prop.tag));
    bus.on('escort:out', ({ quest }) => this.each('escort', (o) => o === quest.objective));
    bus.on('flag:set', ({ flag }) => this.each('flag', (o) => o.flag === flag));
    for (const t of ['waves', 'bring']) bus.on(`quest:${t}`, ({ tag }) => this.each(t, (o) => o.tag === tag)); // vlna v aréne, privedená žaba, dokotúľaný syr
    bus.on('npc:talked', ({ npc }) => this.each('talk', (o) => o.npc === npc));
  }
  /** Hlavná úloha, ktorá je na rade. Kto čaká na vedľajšiu (`needs`), ten zatiaľ nemá žiadnu. */
  get current() { const q = this.data.main[this.step]; return q && (!q.needs || this.side[q.needs]?.state === 'done') ? q : null; }
  /** Aktívny hlavný quest, ak patrí do tejto zóny. */
  get here() { const q = this.current; return q && q.zone === this.zone ? q : null; }
  need(o) { return o.type === 'kill' ? o.groups.reduce((n, g) => n + this.groupSize(g), 0) : o.count ?? 1; }
  groupSize(g) { for (const z of Object.values(this.zones)) if (z.groups[g]) return z.groups[g].length; return 0; }

  enterZone(zone) { this.zone = zone; this.busy = false; this.begin(); }
  begin() {
    for (let q; (q = this.current) && this.hotova?.(q);) { this.step++; this.bus.emit('quest:complete', { quest: q }); } // hrdina ju splnil skôr, než ju dostal
    this.progress = 0; this.started = !!this.here;
    if (this.here) { this.run(this.here.onStart ?? []); this.bus.emit('quest:start', { quest: this.here }); }
    this.bus.emit('quest:update', {});
  }
  each(type, match) {
    const ok = (o) => [].concat(type).includes(o.type) && match(o);
    if (this.here && this.started && ok(this.here.objective)) { this.progress++; if (this.progress >= this.need(this.here.objective)) this.complete(); }
    for (const q of this.data.side) {
      const s = this.side[q.id];
      if (s?.state === 'active' && (q.objective.zone ?? q.zone) === this.zone && ok(q.objective)) {
        s.n++; if (s.n >= this.need(q.objective)) { s.state = 'return'; this.bus.emit('side:ready', { quest: q }); }
      }
    }
    this.bus.emit('quest:update', {});
  }
  complete() {
    const q = this.here; this.started = false; this.step++; this.busy = true;
    this.bus.emit('quest:complete', { quest: q });
    this.run(q.onComplete ?? [], () => { this.busy = false; if (this.current) this.begin(); });
  }
  /** Vedľajší quest, ktorý môže NPC práve ponúknuť alebo uzavrieť. */
  sideFor(npc) {
    const O = (this.offers ??= this.data.side.reduce((m, q) => m.set(q.giver, [...(m.get(q.giver) ?? []), q]), new Map())), L = O.get(npc); if (!L) return undefined; // väčšina ľudí žiadnu úlohu nemá a hra sa pýta na každého v každom kroku
    return L.find((q) => q.zone === this.zone && this.side[q.id]?.state !== 'done' && this.side[q.id]?.state !== 'active' && this.moze(q));
  }
  /** Patrí úloha tomuto hrdinovi a dostal sa k nej už príbeh? */
  moze(q) { return (!q.hero || q.hero === this.hero) && (q.needs ? [].concat(q.needs) : NIC).every((id) => this.side[id]?.state === 'done') && (!q.requires || this.data.main.findIndex((m) => m.id === q.requires) < this.step); }
  startSide(q) { this.side[q.id] = { state: 'active', n: 0, ...(q.objective.type === 'escort' && { free: [], out: [] }) }; this.bus.emit('side:start', { quest: q }); this.bus.emit('quest:update', {}); }
  finishSide(q) { this.side[q.id].state = 'done'; this.bus.emit('side:done', { quest: q }); if (this.current?.needs === q.id) this.begin(); else this.bus.emit('quest:update', {}); }
  get activeSide() { return this.data.side.filter((q) => ['active', 'return'].includes(this.side[q.id]?.state) && kraj(q, this.side[q.id]) === this.zone); }
}

/** Príznaky odvodené z príbehu: platia, keď je úloha splnená. Neukladajú sa, preto sedia aj v dávno rozohranej hre. */
const AFTER = { zvony_zvonia: 't_zvony', bistusk_porazeny: 'm19' };
export function storyFlag(f, q) { return AFTER[f] ? q.step > q.data.main.findIndex((m) => m.id === AFTER[f]) : undefined; }
const PATHS = { domov: 'SHADOW_ENDING', spolu: 'GOOD_ENDING', svadba: 'WEDDING_ENDING', straz: 'SACRIFICE_ENDING', hlas: 'DARK_ENDING' };
/** Výsledok hry: pokľaknutie a prehra vedú k zlému koncu, inak rozhodne cesta zvolená po boji. `last` je súboj s Tmarom. */
export function resolveEnding({ knelt = false, won = false, hope = 0, partner = null, path = 'spolu', last = false, hero = '', flags = {} }, texts) {
  const id = knelt || !won ? 'BAD_ENDING' : PATHS[path] ?? 'GOOD_ENDING', t = texts[id], put = (s) => s.replaceAll('{partner}', partner ?? 'Belle').replaceAll('{hero}', hero);
  const text = id === 'BAD_ENDING' ? [knelt ? t.knelt : last ? t.tmar : t.lost] : [t.text, hope >= 4 ? t.high : t.low, ...(t.fates ?? []).filter((f) => flags[f.flag]).map((f) => f.text), ...(t.end ? [t.end] : []), ...(partner && t.love ? [(hero === 'Belle' && t.love_belle) || t.love] : [])];
  return { id, kind: t.kind, title: t.title, text: text.map(put) };
}
