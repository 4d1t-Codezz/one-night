// The light desk the player can open during the show. The show runs every row by itself until the player picks something in it; "Auto" hands that row back.
import { h, slider } from '../ui/dom.js';
import { TINT } from './houston.js';

const dot = c => `background:rgb(${c.map(v => Math.round(Math.min(1, v) ** 0.45 * 255)).join(',')})`, cap = s => s[0].toUpperCase() + s.slice(1), COLS = Object.keys(TINT).map(n => [n, cap(n)]);
/** k: what it sets, o: the choices, auto: what the first choice is called, key: the key that steps through it */
export const ROWS = [
  { k: 'b', t: 'Beams', key: 'B', o: [['none', 'Off'], ['cone', 'Cone'], ['rods', 'Rods'], ['cage', 'Cage'], ['spokes', 'Sunburst'], ['skirt', 'Crown'], ['fan', 'Fan'], ['cross', 'Cross'], ['up', 'Pillars']] },
  { k: 'c', t: 'Colour', key: 'V', o: COLS },
  { k: 'c2', t: 'Second colour, on every other lamp', o: [['same', 'None'], ...COLS] },
  { k: 'move', t: 'Movement', key: 'R', o: [['still', 'Still'], ['sway', 'Sway'], ['wave', 'Wave'], ['circle', 'Circle'], ['inout', 'In and out'], ['wild', 'Wild']] },
  { k: 'flash', t: 'Flashing', key: 'X', o: [['steady', 'Steady'], ['beat', 'On the beat'], ['breathe', 'Breathe'], ['chase', 'Chase'], ['flip', 'Flip'], ['sparkle', 'Sparkle']] },
  { k: 'speed', t: 'Speed', auto: 'With the beat', o: [[0.5, 'Half'], [2, 'Double']] },
  { k: 'gl', t: 'Picture on the globe', key: 'G', o: [['earth', 'Earth'], ['mono', 'Black and white'], ['moon', 'Moon'], ['night', 'City lights'], ['dark', 'Off']] },
  { k: 'las', t: 'Lasers', o: [['on', 'On'], ['off', 'Off']] },
  { k: 'spot', t: 'Spotlight on you', key: '9', auto: 'On', o: [['off', 'Off']] },
  { k: 'hz', t: 'Strobe speed', auto: 'Fast', o: [[5, 'Slow'], [18, 'Faster']] },
];
/** sliders: from, to, where it starts, the keys that nudge it */
export const LEVELS = [{ k: 'dim', t: 'Brightness', a: 0, b: 1.5, d: 1, key: '[ ]' }, { k: 'width', t: 'Beam width', a: 0.5, b: 3, d: 1, key: '- =' }, { k: 'haze', t: 'Haze in the air', a: 0.3, b: 2.4, d: 1 }, { k: 'crowd', t: 'Light on the crowd', a: 0, b: 0.7, d: 0 }];
/** pressed with the mouse it acts on the way down, so nothing waits for the button to come back up; a finger still gets to scroll */
const tap = f => ({ onpointerdown: e => { if (e.pointerType === 'mouse') { e.preventDefault(); f(); } }, onclick: e => { if (e.pointerType !== 'mouse') f(); e.currentTarget.blur(); } });

export class LightDesk {
  /** n: the show. It gives light(k, v), level(k, v), press(id, down), back() and holds man and lev */
  constructor(n) {
    this.n = n; this.chips = []; this.sl = {};
    const chip = (r, v, t) => { const b = h('button.chip', tap(() => n.light(r.k, v)), TINT[v] ? h('i', { style: dot(TINT[v]) }) : null, t); this.chips.push([r.k, v, b]); return b; };
    const row = r => h('div.lrow', h('label', r.t, r.key ? h('kbd', r.key) : null), h('div.chips', chip(r, 'auto', r.auto || 'Auto'), r.o.map(([v, t]) => chip(r, v, t))));
    const lev = L => { const i = this.sl[L.k] = slider((n.lev[L.k] - L.a) / (L.b - L.a), v => n.level(L.k, L.a + v * (L.b - L.a)), L.t); i.addEventListener('change', () => i.blur()); i.addEventListener('pointerup', () => i.blur()); return h('div.lrow', h('label', L.t, L.key ? h('kbd', L.key) : null), i); };
    const hold = (id, t, k) => { const b = h('button.act2', { onpointerdown: e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* old browsers */ } n.press(id, true); }, onpointerup: () => n.press(id, false), onpointercancel: () => n.press(id, false) }, h('kbd', k), h('span', t)); return b; };
    this.holds = { strobe: hold('strobe', 'Strobe', '4'), blind: hold('blind', 'Blinders', '7'), hit: hold('hit', 'Flash', '8'), blackout: hold('blackout', 'Blackout', '5') };
    this.backB = h('button', tap(() => n.back()), 'Give them all back');
    this.el = h('div.ldesk.hide', h('div.lh', h('b', 'Lights'), this.backB, h('button', tap(() => n.lights()), 'Close')), h('div.holds', Object.values(this.holds)), h('div.scroll', ROWS.map(row), LEVELS.map(lev), h('p.lnote', 'Hold Strobe, Blinders, Smoke or Flames for as long as you want them. 0 gives the lights back to the show.')));
    this.mark();
  }
  /** show what is picked now */
  mark() { const n = this.n, m = n.man; for (const [k, v, b] of this.chips) b.classList.toggle('on', (m[k] ?? 'auto') === v); for (const L of LEVELS) { const i = this.sl[L.k], v = (n.lev[L.k] - L.a) / (L.b - L.a) * 100; if (Math.abs(i.value - v) > 0.6) { i.value = v; i.style.setProperty('--v', v + '%'); } } this.backB.classList.toggle('dimmed', !n.mineNow()); }
}
