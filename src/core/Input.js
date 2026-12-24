/** Klávesnica + myš a dotyk. Stav sa číta raz za snímku; jednorazové akcie idú cez on(). */
const KEYS = { Digit1: 'a1', Digit2: 'a2', Digit3: 'a3', KeyQ: 'bonus', KeyF: 'defense', KeyR: 'super' };

export class Input {
  constructor(canvas) {
    this.canvas = canvas; this.keys = new Set(); this.held = new Set(); this.look = { x: 0, y: 0 }; this.stick = { x: 0, y: 0, on: false }; this.zoom = 0; this.handlers = {}; this.enabled = false; this.locked = false; this.touch = matchMedia('(pointer: coarse)').matches; this.canLock = !this.touch;
    addEventListener('keydown', (e) => { if (['SELECT', 'INPUT'].includes(e.target.tagName)) return; if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code) && this.enabled) e.preventDefault(); if (e.repeat) return; this.keys.add(e.code); if (KEYS[e.code]) this.press(KEYS[e.code]); this.emit('key', e.code); });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); if (KEYS[e.code]) this.release(KEYS[e.code]); }); addEventListener('blur', () => this.clear()); document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === canvas; if (was && !this.locked) { this.release('a1'); this.release('defense'); this.emit('unlock'); } });
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => {
      canvas.focus?.({ preventScroll: true }); if (!this.enabled) return;
      if (e.pointerType === 'touch') { this.setTouch(true); if (e.clientX < innerWidth * 0.42 && !this.stick.on) { this.stick = { x: 0, y: 0, on: true, id: e.pointerId, ox: e.clientX, oy: e.clientY }; this.emit('stick', this.stick); } else this.lookId ??= { id: e.pointerId, x: e.clientX, y: e.clientY }; this.capture(e); return; }
      this.setTouch(false);
      if (this.locked) { this.press(e.button === 2 ? 'defense' : e.button === 1 ? 'a2' : 'a1'); return; }
      if (this.canLock) { this.emit('ability', e.button === 2 ? 'defense' : e.button === 1 ? 'a2' : 'a1'); try { const r = canvas.requestPointerLock(); r?.catch?.(() => { this.canLock = false; }); } catch { this.canLock = false; } }
      // Ak prehliadač uzamknutie myši nedovolí, kamera sa otáča ťahaním a klik útočí.
      drag = { x: e.clientX, y: e.clientY, moved: 0, b: e.button }; this.capture(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.enabled) return;
      if (e.pointerType === 'touch') { if (this.stick.on && e.pointerId === this.stick.id) { let x = (e.clientX - this.stick.ox) / 46, y = (e.clientY - this.stick.oy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick.x = x; this.stick.y = y; this.emit('stick', this.stick); } else if (this.lookId?.id === e.pointerId) { this.look.x += (e.clientX - this.lookId.x) * 1.9; this.look.y += (e.clientY - this.lookId.y) * 1.5; this.lookId.x = e.clientX; this.lookId.y = e.clientY; } return; }
      if (this.locked) { this.look.x += e.movementX; this.look.y += e.movementY; } else if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); this.look.x += dx * 1.6; this.look.y += dy * 1.6; }
    });
    const up = (e) => { if (e.pointerType === 'touch') { if (e.pointerId === this.stick.id) { this.stick = { x: 0, y: 0, on: false }; this.emit('stick', this.stick); } if (this.lookId?.id === e.pointerId) this.lookId = null; return; } if (this.locked) this.release(e.button === 2 ? 'defense' : e.button === 1 ? 'a2' : 'a1'); else if (drag && drag.moved < 6 && !this.canLock) this.emit('ability', drag.b === 2 ? 'defense' : 'a1'); drag = null; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); canvas.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); }, { passive: true });
  }
  capture(e) { try { this.canvas.setPointerCapture(e.pointerId); } catch { /* myš je práve uzamknutá */ } }
  setTouch(t) { if (t !== this.touch) { this.touch = t; this.emit('touch', t); } }
  on(n, f) { (this.handlers[n] ??= []).push(f); } emit(n, d) { this.handlers[n]?.forEach((f) => f(d)); }
  press(s) { if (this.enabled) { this.held.add(s); this.emit('ability', s); } } release(s) { this.held.delete(s); }
  clear() { this.keys.clear(); this.held.clear(); this.stick = { x: 0, y: 0, on: false }; this.lookId = null; this.emit('stick', this.stick); }
  setEnabled(on) { if (this.enabled === on) return; this.enabled = on; if (!on) { this.clear(); if (this.locked) document.exitPointerLock(); } }
  axis() { const k = this.keys, x = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.stick.x, y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - this.stick.y, l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y }; }
  takeLook(dt) { const k = this.keys, a = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0); const r = { x: this.look.x + a * 900 * dt, y: this.look.y, zoom: this.zoom }; this.look.x = this.look.y = this.zoom = 0; return r; }
}
