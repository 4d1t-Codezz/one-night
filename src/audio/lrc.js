// Reads timed lyric files (.lrc) that the player adds. The game never ships any lyrics.
/** returns [{t, text, end, words: [{t, text}] }] sorted by time */
export function parseLrc(s) {
  const out = []; let shift = 0; for (const raw of String(s).replace(/^﻿/, '').split(/\r?\n/)) {
    const off = raw.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/i); if (off) { shift = +off[1] / 1000; continue; } const ts = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)]; if (!ts.length) continue; const sec = m => +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 10 ** m[3].length : 0);
    let body = raw.slice(ts[ts.length - 1].index + ts[ts.length - 1][0].length).trim(); const words = [...body.matchAll(/<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>\s*([^<]*)/g)].map(m => ({ t: sec(m) - shift, text: m[4].trim() })).filter(w => w.text); body = body.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); for (const m of ts) out.push({ t: Math.max(0, sec(m) - shift), text: body, words });
  }
  out.sort((a, b) => a.t - b.t); out.forEach((l, i) => { const n = out[i + 1]; l.end = Math.min(n ? n.t : l.t + 5, l.t + Math.max(1.6, l.text.length * 0.11 + 1.2)); }); return out;
}
/** index of the line being sung at time t, or -1 */
export function lineAt(lines, t) { let a = 0, b = lines.length; while (a < b) { const m = (a + b) >> 1; lines[m].t <= t ? a = m + 1 : b = m; } return a - 1; }
