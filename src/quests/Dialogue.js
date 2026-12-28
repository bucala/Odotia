/** Prehrávač dialógov. UI len číta `current` a volá advance()/choose(). */
export class DialogueSystem {
  constructor({ data, bus, format = (s) => s, run = () => {}, flag = () => true, can = () => true }) { this.data = data; this.bus = bus; this.format = format; this.run = run; this.flag = flag; this.can = can; this.lines = null; this.waiting = []; }
  get active() { return !!this.lines; }
  get current() { return this.lines?.[this.i] ?? null; }

  /** Podmienka repliky; pole znamená, že musia platiť všetky. */
  plati(l) { return !l.if || [].concat(l.if).every((f) => this.flag(f)); }
  /** `lines` dovolí prehrať aj krátku repliku mimo hlavných dialógov, napríklad pozdrav mešťana. */
  play(id, onEnd, lines) {
    if (!lines && !this.data[id]) throw new Error(`Neznámy dialóg: ${id}`);
    if (this.active) { this.waiting.push([id, onEnd, lines]); return; }
    this.id = id; this.lines = (lines ?? this.data[id]).filter((l) => this.plati(l)); this.i = 0; this.onEnd = onEnd;
    this.bus.emit('dialogue:start', { id }); this.show();
  }
  /** Voľba, na ktorú hrdina nemá (napríklad mince), sa vôbec neponúkne. */
  show() { if (this.current.choices) this.lines[this.i] = { ...this.current, choices: this.current.choices.filter((c) => !c.need || this.can(c.need)) }; const l = this.current; this.bus.emit('dialogue:line', { who: l.who, text: this.format(l.text), choices: l.choices?.map((c) => this.format(c.text)) }); }
  advance() {
    if (!this.active || this.current.choices) return;
    this.i++;
    if (this.current) return this.show();
    const { id, onEnd } = this; this.lines = null;
    this.bus.emit('dialogue:end', { id }); onEnd?.();
    if (!this.active && this.waiting.length) this.play(...this.waiting.shift());
  }
  choose(n) {
    const c = this.current?.choices?.[n]; if (!c) return;
    this.lines[this.i] = { ...this.current, choices: null };
    this.lines.splice(this.i + 1, 0, ...(c.next ?? []).filter((l) => this.plati(l)));
    if (c.set) this.run([{ do: 'flag', id: c.set.flag }]);
    // Koniec hry aj odchod do inej oblasti musia počkať, kým dobehnú posledné repliky.
    const wait = (a) => a.do === 'ending' || a.do === 'travel', late = (c.actions ?? []).filter(wait);
    this.run((c.actions ?? []).filter((a) => !wait(a)));
    if (late.length) { const prev = this.onEnd; this.onEnd = () => { prev?.(); this.run(late); }; }
    this.advance();
  }
}
