/** Jednoduchá zbernica udalostí. Questy, triggre, HUD aj zvuk počúvajú len ju. */
export class EventBus {
  constructor() { this.map = new Map(); }
  on(type, fn) {
    if (!this.map.has(type)) this.map.set(type, new Set());
    this.map.get(type).add(fn);
    return () => this.map.get(type)?.delete(fn);
  }
  emit(type, data = {}) {
    for (const fn of [...(this.map.get(type) ?? [])]) fn(data, type);
    for (const fn of [...(this.map.get('*') ?? [])]) fn(data, type);
  }
}
