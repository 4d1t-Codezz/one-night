// One Night: pick a real show, perform it, drive to the after party. This file only moves between the parts.
import '@fontsource-variable/archivo/wdth.css';
import './style.css';
import { Engine, Pacer } from './core/engine.js';
import { loadPeople } from './core/people.js';
import { Input } from './core/input.js';
import { Sound } from './audio/engine.js';
import { Tube } from './audio/tube.js';
import { Song } from './audio/song.js';
import { Mic } from './audio/mic.js';
import { STAGES, isPlayable } from './show/stages.js';
import { ShowWorld } from './show/world.js';
import { MOODS } from './show/lights.js';
import { OUTFITS } from './data/wardrobe.js';
import { $, h } from './ui/dom.js';
import { title, picker, planner } from './ui/menus.js';
import { Perform } from './show/perform.js';
import shows from '../data/shows.json';
import stages from '../data/stages.json';

const KEY = 'onenight.save', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export class App {
  constructor() {
    const s = load(); this.set = { soft: matchMedia('(prefers-reduced-motion: reduce)').matches, vol: 0.9, bass: 0.65, level: 'normal', rumble: true, ...s.set }; this.shows = shows; this.stages = stages; this.eng = new Engine($('#gl')); this.pace = new Pacer(this.eng); this.input = new Input(); this.ui = $('#ui'); this.files = new Map(); this.words = new Map(); this.cur = null; this.clock = 0; this.last = performance.now(); this.speed = 1;
    this.plan = { show: shows.find(x => x.stage === 'saint-pablo' && x.venue === 'United Center')?.id || shows.find(x => x.stage === 'saint-pablo').id, songs: ['Father Stretch My Hands Pt. 1', 'Power', 'Stronger'], walkin: 'rise', outfit: 'pablo', mood: 'amber', intro: true, finale: true, full: false, how: 'keys', from: 'tube', ...s.plan }; if (!OUTFITS[this.plan.outfit]) this.plan.outfit = 'pablo'; if (!MOODS[this.plan.mood]) this.plan.mood = 'amber'; $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.append(h('div.box', h('div', h('h2', 'The graphics card let go'), h('p', 'This can happen when the computer is busy. Your plan is saved.'), h('button.go', { onclick: () => location.reload() }, 'Reload')))); }); if (!this.find(this.plan.show)) this.plan.show = shows.find(x => x.stage === 'saint-pablo').id;
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ set: this.set, plan: this.plan })); } catch { /* private window */ } }
  find(id) { return shows.find(s => s.id === id); } song(t) { return this.songs.find(s => s.t === t); }
  /** everything the song player needs to know about a title */
  track(t) { const s = this.song(t), b = this.beats[t]; return { title: t, yt: s.yt, len: s.len || 200, bpm: s.bpm, beats: s.beat === 1 && b ? b.map(v => v / 100) : null, first: 0, lyrics: this.words.get(t) }; }
  /** sound can only begin after a click, so this runs inside one */
  wake() { if (!this.sound) { const C = window.AudioContext || window.webkitAudioContext; this.sound = new Sound(new C({ latencyHint: 'interactive' })); this.sound.setMaster(this.set.vol); this.sound.setBass(this.set.bass); this.tube = new Tube($('#tube .in')); this.music = new Song(this.sound, this.tube); this.music.weight = this.set.rumble; this.music.vol = this.set.vol; this.mic = new Mic(this.sound); } if (this.sound.c.state !== 'running') this.sound.c.resume(); return this.sound; }
  volume(v) { this.set.vol = v; this.sound?.setMaster(v); if (this.music?.kind === 'tube') this.music.setVol(v); this.save(); } bass(v) { this.set.bass = v; this.sound?.setBass(v); this.save(); }
  /** open a song in the player's own Spotify, in its own window beside the game. Only a link: the game never touches that player */
  spotify(s, app) { const q = encodeURIComponent(`Kanye West ${s.t.replace(/\.1$/, '')}`); if (app) { location.href = `spotify:search:${q}`; return; } const w = Math.min(820, Math.round(screen.availWidth * 0.42)); window.open(`https://open.spotify.com/search/${q}/tracks`, 'onenight-music', `popup,width=${w},height=${screen.availHeight - 80},left=${screen.availWidth - w},top=0`); }
  tubeOn(on) { $('#tube').classList.toggle('off', !on); }
  async start() { const [a, b] = await Promise.all(['songs.json', 'beats.json'].map(f => fetch(f).then(r => r.json()))); this.songs = a.songs; this.sets = a.sets; this.beats = b; await loadPeople(); this.plan.songs = this.plan.songs.filter(t => this.song(t)); addEventListener('resize', () => { this.eng.size(innerWidth, innerHeight); this.cur?.resize?.(); }); this.eng.size(innerWidth, innerHeight); const f = t => { this.loop(t); requestAnimationFrame(f); }; requestAnimationFrame(f); this.input.on.key = (c, e) => this.cur?.key?.(c, e); this.input.on.up = c => this.cur?.keyup?.(c); this.input.on.pad = b => this.cur?.pad?.(b); this.input.on.padup = b => this.cur?.padup?.(b); this.home(); }
  loop(t) { const ms = t - this.last; this.last = t; if (this.held || !this.cur) return; const dt = Math.min(0.05, ms / 1000) * this.speed; this.step(dt); this.cur.render(); this.pace.tick(ms); this.frames = (this.frames || 0) + 1; }
  step(dt) { this.clock += dt; this.input.poll(); this.cur.update(dt); }
  /** swap the running part of the game, with a short fade to black */
  async go(make) { if (this.busy) return; this.busy = true; $('#shade').classList.add('on'); await new Promise(r => setTimeout(r, 460)); this.cur?.dispose?.(); this.cur = null; this.ui.replaceChildren(); await new Promise(r => setTimeout(r, 30)); try { const n = await make(); this.cur = n; n.resize?.(); this.eng.cut = true; } finally { this.busy = false; requestAnimationFrame(() => requestAnimationFrame(() => $('#shade').classList.remove('on'))); } }
  accent(mood) { document.documentElement.style.setProperty('--c', MOODS[mood].css); }
  home() { this.go(() => new Menu(this, title)); } choose() { this.menu(picker); } prepare() { this.menu(planner); }
  menu(screen) { if (this.cur instanceof Menu) this.cur.show(screen); else this.go(() => new Menu(this, screen)); }
  perform() { this.wake(); this.save(); this.go(() => new Perform(this)); }
  async leave(result) { this.result = result; const { Backstage } = await import('./after/backstage.js'); this.go(() => new Backstage(this)); }
  async drive() { const { Drive } = await import('./drive/drive.js'); this.go(() => new Drive(this)); }
  async party() { const { Party } = await import('./after/party.js'); this.go(() => new Party(this)); }
}
/** the stage behind the menus, with a quiet crowd and no sound */
class Menu {
  constructor(app, screen) { this.app = app; this.t = 0; this.build(); this.show(screen); }
  get kind() { const s = this.app.find(this.app.plan.show); return isPlayable(s.stage) ? s.building : 'arena'; }
  build() { const a = this.app, p = a.plan, s = a.find(p.show); this.stage = isPlayable(s.stage) ? s.stage : 'saint-pablo'; this.b = this.kind; this.w?.dispose(); this.w = new ShowWorld(a.eng, { stage: this.stage, building: this.b, outfit: p.outfit, mood: p.mood, soft: true }); a.accent(p.mood); this.w.crowd.phones = 0.18; this.frame(); a.eng.cut = true; for (let i = 0; i < 20; i++) this.w.update(0.1, { beat: i / 6, pulse: 0, energy: 0.6, voice: 0 }); }
  /** rebuild only if the building or stage is a different one */
  refresh() { const s = this.app.find(this.app.plan.show), st = isPlayable(s.stage) ? s.stage : 'saint-pablo'; if (st !== this.stage || this.kind !== this.b) this.build(); }
  show(screen) { this.screen = screen; this.app.ui.replaceChildren(); this.off = screen(this.app, this); this.frame(); }
  frame() { const c = this.w.cam, W = innerWidth, H = innerHeight, d = this.w.dir; let x = 0, y = 0; if (this.screen === picker) { if (W > 760) x = -0.23 * W; d.set('auto'); } else if (this.screen === planner) { if (W > 760) x = -0.015 * W; else y = 0.19 * H; d.set('follow'); d.yaw = this.w.face + 0.35; d.pitch = 0.02; d.dist = W > 760 ? 4.4 : 5; } else d.set('auto'); c.setViewOffset(W, H, x, y, W, H); }
  resize() { this.frame(); }
  update(dt) { this.t += dt; const b = this.t * 1.36; this.w.update(dt, { beat: b, pulse: Math.exp(-(b % 1) * 5) * 0.6, energy: 0.62, voice: 0 }); } render() { this.w.render(); }
  key(c, e) { this.off?.key?.(c, e); }
  dispose() { this.w.cam.clearViewOffset(); this.w.dispose(); }
}
document.body.append(h('div', { id: 'ui' }), h('div.off', { id: 'tube' }, h('div.in')), h('div.on', { id: 'shade' })); const app = window.app = new App(); void STAGES; void OUTFITS;
app.start().catch(e => { console.error(e); document.body.append(h('div.box', h('div', h('h2', 'This browser could not start the game'), h('p', 'It needs 3D graphics (WebGL 2). Try the latest Chrome or Edge.')))); $('#shade').classList.remove('on'); });
