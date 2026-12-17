// YouTube's own embedded player, always in plain sight. The official upload plays inside it; the game only reads the time, never the sound.
let api = null;
function loadApi() { return api ||= new Promise((ok, no) => { const to = setTimeout(() => { api = null; no(new Error('offline')); }, 12000); window.onYouTubeIframeAPIReady = () => { clearTimeout(to); ok(window.YT); }; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { clearTimeout(to); api = null; s.remove(); no(new Error('offline')); }; document.head.append(s); }); }
export class Tube {
  constructor(host) { this.host = host; this.p = null; this.est = 0; this.raw = -1; this.last = 0; this.state = -1; this.err = null; this.volume = 100; }
  async open(id) {
    this.err = null; this.est = 0; this.raw = -1; this.state = -1; this.id = id; this.tries = 0; const YT = await loadApi(); if (this.p) { this.p.cueVideoById(id); return; } const d = document.createElement('div'); this.host.append(d);
    await new Promise((ok, no) => { const to = setTimeout(() => no(new Error('player')), 12000); this.p = new YT.Player(d, { width: '100%', height: '100%', videoId: id, playerVars: { playsinline: 1, rel: 0, cc_load_policy: 1, origin: location.origin, disablekb: 1 }, events: { onReady: () => { clearTimeout(to); const f = this.p.getIframe(); f.title = 'Official song video on YouTube'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; this.p.setVolume(this.volume); ok(); }, onStateChange: e => { this.state = e.data; if (e.data === 5 && this.want) this.p.playVideo(); this.onstate?.(e.data); }, onError: e => { this.err = e.data; /* a hiccup part-way: pick it up again where it stopped, twice at most */ if (e.data === 5 && this.est > 3 && (this.tries = (this.tries || 0) + 1) < 3) { const at = this.est; this.raw = -1; this.p.loadVideoById(this.id, at); return; } this.onerror?.(e.data); } } }); });
  }
  play() { this.want = true; this.p?.playVideo?.(); } pause() { this.want = false; this.p?.pauseVideo?.(); } seek(t) { this.p?.seekTo?.(t, true); this.est = t; this.raw = -1; } stop() { this.want = false; this.p?.stopVideo?.(); this.state = -1; }
  vol(v) { this.volume = Math.round(v * 100); this.p?.setVolume?.(this.volume); }
  get dur() { return this.p?.getDuration?.() || 0; } get playing() { return this.state === 1; } get ended() { return this.state === 0; }
  /** smooth song time: the player reports in steps, so run our own clock and lean it toward each report */
  time() { const n = performance.now() / 1000, dt = Math.min(0.2, n - this.last); this.last = n; const r = this.p?.getCurrentTime?.() ?? 0; if (this.state === 1) this.est += dt; if (r !== this.raw) { const e = r - this.est; this.raw = r; if (Math.abs(e) > 0.3) this.est = r; else this.est += e * 0.12; } return this.est; }
}
