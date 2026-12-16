// Keyboard, gamepad and touch, read as one set of controls.
export class Input {
  constructor() {
    this.k = new Set(); this.stick = { x: 0, y: 0 }; this.tb = new Set(); this.pad = { x: 0, y: 0, go: 0, stop: 0, lx: 0, ly: 0 }; this.was = []; this.on = {}; this.touch = matchMedia('(pointer: coarse)').matches; this.usesPad = false;
    addEventListener('keydown', e => { if (e.target.matches?.('input,textarea,select')) return; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && !e.target.closest?.('.scroll')) e.preventDefault(); if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { this.k.add(e.code); this.emit(e.code, e); } }); addEventListener('keyup', e => { this.k.delete(e.code); this.on.up?.(e.code); }); addEventListener('blur', () => { this.k.clear(); this.tb.clear(); this.stick.x = this.stick.y = 0; }); addEventListener('touchstart', () => { this.touch = true; document.body.classList.add('touch'); }, { passive: true }); if (this.touch) document.body.classList.add('touch');
  }
  emit(code, e) { this.on.key?.(code, e); }
  /** call once a frame */
  poll() {
    const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.axes.length >= 2), P = this.pad, dz = v => Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; if (!g) { P.x = P.y = P.go = P.stop = P.lx = P.ly = 0; return; } P.x = dz(g.axes[0]); P.y = -dz(g.axes[1]); P.lx = dz(g.axes[2] || 0); P.ly = dz(g.axes[3] || 0); P.go = g.buttons[7]?.value || 0; P.stop = g.buttons[6]?.value || 0;
    g.buttons.forEach((b, i) => { if (b.pressed && !this.was[i]) { this.usesPad = true; this.on.pad?.(i); } if (!b.pressed && this.was[i]) this.on.padup?.(i); this.was[i] = b.pressed; });
  }
  down(...c) { return c.some(x => this.k.has(x) || this.tb.has(x)); }
  /** direction: x right, y forward */
  move(arrowsOnly) { const a = arrowsOnly, x = (this.down('ArrowRight') || (!a && this.down('KeyD')) ? 1 : 0) - (this.down('ArrowLeft') || (!a && this.down('KeyA')) ? 1 : 0) + this.stick.x + this.pad.x, y = (this.down('ArrowUp') || (!a && this.down('KeyW')) ? 1 : 0) - (this.down('ArrowDown') || (!a && this.down('KeyS')) ? 1 : 0) + this.stick.y + this.pad.y, l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y }; }
}
/** a thumb stick for touch screens */
export function thumb(el, stick) { const k = el.firstElementChild || el.appendChild(document.createElement('i')); let id = null; const set = e => { const r = el.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = Math.abs(x) < 0.12 ? 0 : x; stick.y = Math.abs(y) < 0.12 ? 0 : -y; k.style.transform = `translate(${x * R * 0.62}px,${y * R * 0.62}px)`; }, end = e => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; k.style.transform = ''; }; el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); set(e); }); el.addEventListener('pointermove', e => { if (e.pointerId === id) set(e); }); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
/** drag anywhere on the picture to look around */
export function dragLook(el, f) { let id = null, x = 0, y = 0; el.addEventListener('pointerdown', e => { if (id === null) { id = e.pointerId; x = e.clientX; y = e.clientY; el.setPointerCapture(id); } }); el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; f(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }); const end = e => { if (e.pointerId === id) id = null; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
