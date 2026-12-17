// The running order of the Houston show and what the lights do when. No drawing in here, so it can be tested on its own.
import data from '../../data/houston.json' with { type: 'json' };
/** parts used when the player wants the short version: [song, from, to] in seconds of that song on the night */
export const HIGHLIGHTS = [['Dark Fantasy', 0, 40], ['Waves', 0, 87], ['Father Stretch My Hands Pt. 1', 0, 141], ['Black Skinhead', 0, 100], ['Blood on the Leaves', 40, 181], ['Power', 0, 110], ['Carnival', 60, 200], ['Father', 0, 116], ['All of the Lights', 60, 208], ['Flashing Lights', 20, 130], ['Stronger', 60, 240], ['Ghost Town', 30, 180], ['Runaway', 0, 150], ['Runaway', 395, 435]];
const LOUD = { 'Father Stretch My Hands Pt. 1': 0.8, 'Niggas in Paris': 0.85, Mercy: 0.75, 'Black Skinhead': 0.85, 'On Sight': 0.75, 'Blood on the Leaves': 0.75, Power: 0.8, Carnival: 0.9, 'Evil Jordan': 0.8, Fein: 0.95, Father: 0.75, Famous: 0.75, 'All of the Lights': 0.8, 'Flashing Lights': 0.7, Stronger: 0.8, 'Gold Digger': 0.75, 'Good Life': 0.7, 'Ghost Town': 0.7, Runaway: 0.65, "Can't Tell Me Nothing": 0.7 };
/** how he carries himself: mostly on the spot, slow circles in between, bouncing on the loud ones. r: metres from the middle, still: how often he just stands */
export const STYLE = {
  stand: { r: 0.9, turn: 0.10, k: 0.45, still: 0.45, moves: ['talk', 'nod', 'listen', 'talk'] }, // turns slowly on the spot, microphone up
  pace: { r: 2.3, turn: 0.20, k: 0.62, still: -0.1, moves: ['hype', 'nod', 'dance4', 'hype'] }, // side to side with bent knees, dipping on the beat
  bounce: { r: 1.6, turn: 0.26, k: 0.75, still: 0.15, moves: ['hype', 'dance4', 'hype', 'jump'] }, desk: { r: 0.2, turn: 0, k: 0.3, still: 2, moves: ['nod', 'talk', 'nod', 'hands'] }, // bent over the drum machine, an arm thrown out now and then
};
const styleOf = t => t === 'Runaway' ? 'desk' : t === 'Waves' ? 'pace' : LOUD[t] >= 0.8 ? 'bounce' : LOUD[t] >= 0.7 ? 'pace' : 'stand', NAMES = { 'Niggas in Paris': 'N****s in Paris', 'Evil Jordan': 'Evil J0rdan', Fein: 'Fe!n' };
let last = 0; data.songs.forEach((s, i) => { if (s.drum) last = i; });
const seg = (s, a, b) => ({ t: s.t, name: NAMES[s.t] || s.t, at: s.at, sec: s.sec, a, b, drum: s.drum, after: !s.drum && data.songs.findIndex(q => q.t === 'Through the Wire') <= data.songs.indexOf(s), looks: s.looks, guest: data.guests[s.t] || '', style: styleOf(s.t), open: s.t === 'Dark Fantasy' });
/** length: 'full' or 'short'. real: played from the recording, so every second lines up. Without it the opening still needs its own 44 seconds */
export function plan(length, real, from = 0) {
  const by = Object.fromEntries(data.songs.map(s => [s.t, s])); let L = length === 'full' ? data.songs.map(s => seg(s, 0, s.sec)) : HIGHLIGHTS.map(([t, a, b]) => seg(by[t], a, b));
  if (!real) L = L.filter((x, i) => !(i && L[i - 1].t === x.t)).filter(x => x.t !== 'Legacy').map(x => ({ ...x, b: x.open ? x.a + 52 : x.b })); return L.slice(from);
}
/** the look at one moment. u: how far into the song, 0 to 1 */
export function lookAt(x, u) { let i = 0; while (i + 1 < x.looks.length && x.looks[i + 1][0] <= u) i++; const [, gl, b, c, smoke] = x.looks[i]; return { i, gl, b, c, smoke, next: x.looks[i + 1]?.[0] ?? null }; }
export function hype(x, gl, beam) { return Math.min(0.9, (LOUD[x.t] || 0.5) * (beam && beam !== 'none' ? 1 : 0.86) * (gl === 'dark' && (!beam || beam === 'none') ? 0.8 : 1)); }
