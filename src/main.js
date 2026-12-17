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
import { ShowWorld } from './show/world.js';
import { MOODS } from './show/lights.js';
import { OUTFITS } from './data/wardrobe.js';
import { $, h } from './ui/dom.js';
import { home } from './ui/home.js';
import { Night } from './show/night.js';

const KEY = 'onenight.save', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export class App {
  constructor() {
    const s = load(); this.set = { soft: matchMedia('(prefers-reduced-motion: reduce)').matches, vol: 0.9, bass: 0.65, rumble: true, steady: matchMedia('(prefers-reduced-motion: reduce)').matches, ...s.set }; this.eng = new Engine($('#gl')); this.pace = new Pacer(this.eng); this.input = new Input(); this.ui = $('#ui'); this.files = new Map(); this.words = new Map(); this.cur = null; this.clock = 0; this.last = performance.now(); this.speed = 1;
    this.plan = { from: 'night', length: 'short', outfit: 'houston', mood: 'cold', cam: 'eyes', ...(s.v === 2 ? s.plan : {}) }; if (!OUTFITS[this.plan.outfit]) this.plan.outfit = 'houston'; this.plan.songs = ['Runaway', 'Ghost Town', 'Stronger', 'Father Stretch My Hands Pt. 1', 'Carnival']; this.plan.start = 0;
    $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.append(h('div.box', h('div', h('h2', 'The graphics card let go'), h('p', 'This can happen when the computer is busy.'), h('button.go', { onclick: () => location.reload() }, 'Reload')))); });
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ v: 2, set: this.set, plan: this.plan })); } catch { /* private window */ } }
  song(t) { return this.songs.find(s => s.t === t); }
  /** everything the song player needs to know about a title */
  track(t) { const s = this.song(t), b = this.beats[t]; return { title: t, yt: s.yt, len: s.len || 200, bpm: s.bpm, beats: s.beat === 1 && b ? b.map(v => v / 100) : null, first: 0, lyrics: this.words.get(t) }; }
  /** sound can only begin after a click, so this runs inside one */
  wake() { if (!this.sound) { const C = window.AudioContext || window.webkitAudioContext; this.sound = new Sound(new C({ latencyHint: 'interactive' })); this.sound.setMaster(this.set.vol); this.sound.setBass(this.set.bass); this.tube = new Tube($('#tube .in')); this.music = new Song(this.sound, this.tube); this.music.weight = this.set.rumble; this.music.vol = this.set.vol; this.mic = new Mic(this.sound); } if (this.sound.c.state !== 'running') this.sound.c.resume(); return this.sound; }
  volume(v) { this.set.vol = v; this.sound?.setMaster(v); if (this.music?.kind === 'tube') this.music.setVol(v); this.save(); } bass(v) { this.set.bass = v; this.sound?.setBass(v); this.save(); }
  /** open a song in the player's own Spotify, in its own window beside the game. Only a link: the game never touches that player */
  spotify(s, app) { const q = encodeURIComponent(`Kanye West ${s.t.replace(/\.1$/, '')}`); if (app) { location.href = `spotify:search:${q}`; return; } const w = Math.min(820, Math.round(screen.availWidth * 0.42)); window.open(`https://open.spotify.com/search/${q}/tracks`, 'onenight-music', `popup,width=${w},height=${screen.availHeight - 80},left=${screen.availWidth - w},top=0`); }
  tubeOn(on) { $('#tube').classList.toggle('off', !on); }
  async start() { const [a, b, l] = await Promise.all(['songs.json', 'beats.json', 'live.json'].map(f => fetch(f).then(r => r.json()))); this.live = l; this.songs = a.songs; this.sets = a.sets; this.beats = b; await loadPeople(); addEventListener('resize', () => { this.eng.size(innerWidth, innerHeight); this.cur?.resize?.(); }); this.eng.size(innerWidth, innerHeight); const f = t => { this.loop(t); requestAnimationFrame(f); }; requestAnimationFrame(f); this.input.on.key = (c, e) => this.cur?.key?.(c, e); this.input.on.up = c => this.cur?.keyup?.(c); this.input.on.pad = b => this.cur?.pad?.(b); this.input.on.padup = b => this.cur?.padup?.(b); this.home(); }
  loop(t) { const ms = t - this.last; this.last = t; if (this.held || !this.cur) return; const dt = Math.min(0.05, ms / 1000) * this.speed; this.step(dt); this.cur.render(); this.pace.tick(ms); this.frames = (this.frames || 0) + 1; }
  step(dt) { this.clock += dt; this.input.poll(); this.cur.update(dt); }
  /** swap the running part of the game, with a short fade to black */
  async go(make) { if (this.busy) return; this.busy = true; $('#shade').classList.add('on'); await new Promise(r => setTimeout(r, 460)); this.cur?.dispose?.(); this.cur = null; this.ui.replaceChildren(); await new Promise(r => setTimeout(r, 30)); try { const n = await make(); this.cur = n; n.resize?.(); this.eng.cut = true; } finally { this.busy = false; requestAnimationFrame(() => requestAnimationFrame(() => $('#shade').classList.remove('on'))); } }
  accent(mood) { document.documentElement.style.setProperty('--c', MOODS[mood].css); }
  home() { this.go(() => new Menu(this)); }
  perform() { this.wake(); this.save(); this.go(() => new Night(this)); }
  async leave(result) { this.result = result; const { Backstage } = await import('./after/backstage.js'); this.go(() => new Backstage(this)); }
  async drive() { const { Drive } = await import('./drive/drive.js'); this.go(() => new Drive(this)); }
  async party() { const { Party } = await import('./after/party.js'); this.go(() => new Party(this)); }
}
/** the stadium behind the front screen, with a quiet crowd and no sound */
class Menu {
  constructor(app) { this.app = app; this.t = 0; this.k = -1; const w = this.w = new ShowWorld(app.eng, { stage: 'houston', building: 'reliant', outfit: app.plan.outfit, mood: 'white', soft: true }); app.accent('cold'); w.gold(); w.crowd.phones = 0.3; w.noMic = false; w.dir.set('wide'); w.dir.yaw = 0.5; w.stage.curtain.y = -20; w.stage.curtain.h = 1; app.ui.replaceChildren(); this.off = home(app); }
  update(dt) { this.t += dt; const b = this.t * 1.3, L = [['earth', 'none', 'blue'], ['earth', 'cone', 'blue'], ['mono', 'cage', 'white'], ['earth', 'rods', 'white'], ['moon', 'skirt', 'warm']], k = Math.floor(this.t / 11) % L.length; if (k !== this.k) { this.k = k; this.w.stage.setLook(...L[k], 0.3); } this.w.dir.yaw += dt * 0.012; this.w.update(dt, { beat: b, pulse: 0.15, energy: 0.5, voice: 0 }); }
  render() { this.w.render(); } resize() { const c = this.w.cam, W = innerWidth, H = innerHeight; c.setViewOffset(W, H, W > 760 ? -W * 0.17 : 0, W > 760 ? 0 : H * 0.16, W, H); } key(c) { this.off?.key?.(c); }
  dispose() { this.w.cam.clearViewOffset(); this.w.dispose(); }
}
document.body.append(h('div', { id: 'ui' }), h('div.off', { id: 'tube' }, h('div.in')), h('div.on', { id: 'shade' })); const app = window.app = new App(); 
app.start().catch(e => { console.error(e); document.body.append(h('div.box', h('div', h('h2', 'This browser could not start the game'), h('p', 'It needs 3D graphics (WebGL 2). Try the latest Chrome or Edge.')))); $('#shade').classList.remove('on'); });
