// Music for the drive and the party: the same songs and the same three sources as the show, one after another.
import { h } from '../ui/dom.js';
export class Radio {
  /** list: song titles. ui: the .hud element, so the layout knows where the video is */
  constructor(app, list, ui, o = {}) { this.app = app; this.list = list.length ? list : ['Father Stretch My Hands Pt. 1']; this.i = -1; this.ui = ui; this.o = o; this.b = 0; this.idle = 0; this.pulse = 0; this.loud = 0.6; this.title = ''; this.el = h('div.radio', this.name = h('b', ''), this.sub = h('span', ''), this.row = h('div.row')); }
  get m() { return this.app.music; }
  async next(d = 1) { const n = this.list.length; this.i = ((this.i + d) % n + n) % n; return this.play(this.list[this.i]); }
  async play(t) {
    const a = this.app, k = this.token = (this.token || 0) + 1, at = this.list.indexOf(t); if (at >= 0) this.i = at; this.ready = false; this.title = t; const f = a.files.get(t), out = !f && a.plan.from === 'spotify', m = a.track(t), tube = !f && !out && m.yt, u = this.ui.classList; u.remove('tube', 'file', 'drums', 'out'); u.add(f ? 'file' : out ? 'out' : tube ? 'tube' : 'drums'); a.tubeOn(!!tube); a.music.vol = a.set.vol;
    try { await a.music.load(m, { file: f, out }); } catch { if (this.dead || k !== this.token) return; a.tubeOn(false); u.remove('tube'); u.add('drums'); await a.music.load(m, { drums: true, cap: 240 }); } if (this.dead || k !== this.token) return;
    a.tube.onerror = () => { if (this.dead || this.m.kind !== 'tube') return; this.bad = (this.bad || 0) + 1; if (this.bad < Math.min(4, this.list.length)) this.next(); else { a.tubeOn(false); this.m.load(m, { drums: true, cap: 600 }).then(() => this.m.play()); } }; this.ready = true; a.music.play(); this.paint(); this.o.change?.(t);
  }
  paint() { const a = this.app, s = a.song(this.title), k = this.m.kind; this.name.textContent = s?.show || this.title; this.sub.textContent = k === 'out' ? 'Play it in your Spotify window' : k === 'file' ? 'Your file' : k === 'drums' ? 'Practice drums' : 'Official video, played by YouTube'; this.row.replaceChildren(...(k === 'out' ? [h('button.alt', { onclick: () => a.spotify(s) }, 'Open Spotify'), h('button.alt', { onclick: () => this.tap() }, 'Tap the beat')] : []), h('button.alt', { onclick: () => this.next() }, 'Next song')); }
  tap() { const n = this.m.tap(); this.app.sound.play('tick', 0, 0.5); this.sub.textContent = n < 4 ? `Keep tapping: ${4 - n} more` : 'Locked to the beat'; }
  pause(on) { this.held = on; if (on) this.m.pause(); else if (this.ready) this.m.play(); }
  /** beat that never runs backwards, for lights and dancing */
  update(dt) { const m = this.m; if (this.ready && m.kind) { m.tick(dt); const b = m.beat; if (m.rolling && Number.isFinite(b)) { const bpm = m.bpm || 92; this.bpm = bpm; let d = (b - (this.was ?? b)); if (d < 0 || d > 2) d = dt * bpm / 60; this.was = b; this.b += d; const off = ((b - this.b + 2) % 4 + 4) % 4 - 2; this.b += off * Math.min(1, dt * 3); this.pulse = m.pulse; this.loud = m.loud; } else if (!this.held) { this.b += dt * (m.bpm || 92) / 60; this.was = undefined; this.pulse = Math.exp(-(this.b % 1) * 5) * 0.5; } if (m.done && !this.going) { this.going = true; this.next().finally(() => { this.going = false; this.was = undefined; }); } } else { this.b += dt * 1.5; this.pulse = Math.exp(-(this.b % 1) * 5) * 0.5; } this.beat = this.b; }
  stop() { this.dead = true; this.app.tube.onerror = null; this.m.stop(); this.app.tubeOn(false); }
}
/** songs for after the show: what was just played last, then other well-known ones that are in the list */
export const after = app => { const own = app.plan.songs, more = ['Stronger', 'Touch the Sky', 'Good Life', 'All of the Lights', 'Fade', 'Power', 'Flashing Lights', 'Famous', 'Can\'t Tell Me Nothing'].filter(t => app.song(t)); return [...new Set([...more.filter(t => !own.includes(t)), ...own])]; };
