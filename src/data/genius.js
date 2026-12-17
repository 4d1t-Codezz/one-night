// Lyrics come from Genius's own lyrics box. The game stores only the song numbers, which the player adds by pasting the code from the Embed button on a song's Genius page.
import { matchTitle } from '../audio/song.js';
const KEY = 'onenight.genius', KNOWN = { Mercy: 70324 };
/** the lyrics box needs the game's own small server, so the web copy does without it */
export const LOCAL = typeof location === 'undefined' || ['localhost', '127.0.0.1'].includes(location.hostname);
export const numbers = () => { if (!LOCAL) return {}; try { return { ...KNOWN, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...KNOWN }; } };
const keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private window */ } };
/** reads one or more pasted Embed codes: [{ id, title }] */
export function readCodes(text) { const out = new Map(); for (const m of text.matchAll(/data-song-id=['"]?(\d{1,12})['"]?[^>]*>([\s\S]*?)(?=<script|$)/g)) { const q = m[2].replace(/<[^>]*>/g, '').match(/[“"](.+?)[”"] by /); out.set(+m[1], { id: +m[1], title: q ? q[1] : '' }); } if (!out.size) for (const m of text.matchAll(/genius\.com\/songs\/(\d{1,12})/g)) out.set(+m[1], { id: +m[1], title: '' }); return [...out.values()]; }
/** which song a pasted code is for. row: the song whose box it was pasted into */
export function place(codes, titles, row) { const got = {}; for (const c of codes) { const t = (c.title && matchTitle(c.title, titles)) || (codes.length === 1 ? row : null); if (t) got[t] = c.id; } return got; }
export function add(text, titles, row) { const got = place(readCodes(text), titles, row); if (Object.keys(got).length) keep({ ...numbers(), ...got }); return Object.keys(got); }
export const page = s => 'https://genius.com/search?q=' + encodeURIComponent(`${s.show.replace(/\*/g, '')} Kanye West`);
/** the box is served from the other name of this computer, so the browser keeps its scripts away from the game */
const home = () => (location.hostname === 'localhost' ? 'http://127.0.0.1:5204' : 'http://localhost:5204') + '/lyrics.html?id=';
export class Words {
  constructor(el, fail) { this.el = el; this.id = 0; this.fail = fail; this.sent = 0; this.on = e => { if (this.f && e.source === this.f.contentWindow && e.data?.lyrics === 'fail') this.fail?.(); }; addEventListener('message', this.on); // a click inside the box would take the keyboard away from the game, so it is handed straight back
    this.back = () => setTimeout(() => { if (this.f && document.activeElement === this.f) { this.f.blur(); focus(); } }, 0); addEventListener('blur', this.back); }
  load(id) { if (id === this.id) return; this.id = id; this.f?.remove(); this.f = null; if (!id) return; const f = this.f = document.createElement('iframe'); f.title = 'Lyrics from Genius'; f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'); f.referrerPolicy = 'origin'; f.src = home() + id; this.el.append(f); }
  at(k, now) { if (!this.f || now - this.sent < 0.25) return; this.sent = now; this.f.contentWindow?.postMessage({ at: k }, '*'); }
  stop() { removeEventListener('message', this.on); removeEventListener('blur', this.back); this.f?.remove(); this.f = null; }
}
