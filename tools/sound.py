# Renders the game's sound chain faster than real time, without playing it, and measures loudness, bass and clipping. usage: sound.py
import json
from playwright.sync_api import sync_playwright
JS = r'''async () => {
  const { Sound, SUB, HIGH } = await import('/src/audio/engine.js'), { Motor } = await import('/src/drive/motor.js'), SR = 48000, out = {};
  const measure = b => { const a = b.getChannelData(0), n = a.length; let pk = 0, e = 0, flat = 0, run = 0, jump = 0, e2 = 0, l1 = 0, l2 = 0; const k = 1 - Math.exp(-2 * Math.PI * 90 / SR); for (let i = 1; i < n; i++) { const v = Math.abs(a[i]); pk = Math.max(pk, v); e += a[i] * a[i]; if (v > .5 && Math.abs(a[i] - a[i - 1]) < 1e-6) { run++; if (run > 3) flat++; } else run = 0; jump = Math.max(jump, Math.abs(a[i] - a[i - 1])); l1 += k * (a[i] - l1); l2 += k * (l1 - l2); e2 += l2 * l2; } const db = x => +(10 * Math.log10(x + 1e-12)).toFixed(1); return { peak: +pk.toFixed(3), rms: db(e / n), bass: db(e2 / n), flatSamples: flat }; };
  const run = async (sec, f, bass = .6) => { const c = new OfflineAudioContext(2, SR * sec, SR), s = new Sound(c); s.bass = bass; s.sub.gain.value = SUB(bass); s.high.gain.value = HIGH(bass); s.low.gain.value = .25 + bass * 1.1; await f(s, c); return measure(await c.startRendering()); };
  // a made-up, very loud test signal: drum hits, a bass note and noise, pushed to full scale like a finished record
  const loud = (c, sec) => { const b = c.createBuffer(2, SR * sec, SR); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) { const t = i / SR, q = t % .625, p = 2 * Math.PI * (48 * q + 80 * .05 * (1 - Math.exp(-q / .05))); d[i] = Math.max(-.99, Math.min(.99, 1.0 * Math.sin(p) * Math.exp(-q * 5) + .5 * Math.sin(2 * Math.PI * 41 * t) + .28 * Math.sin(2 * Math.PI * 330 * t) + .22 * (Math.random() * 2 - 1))); } } return b; };
  const song = (s, c, sec) => { const n = c.createBufferSource(); n.buffer = loud(c, sec); n.connect(s.in); n.start(); };
  { const c = new OfflineAudioContext(2, SR * 6, SR), n = c.createBufferSource(); n.buffer = loud(c, 6); n.connect(c.destination); n.start(); out['test signal, untouched'] = measure(await c.startRendering()); }
  for (const b of [0, .6, 1]) out['song file, bass ' + b] = await run(6, (s, c) => song(s, c, 6), b);
  const all = (s, t) => { for (const n of ['sub', 'kick', 'pop', 'co2', 'flame', 'sparks']) s.play(n, 0, 1, t); for (let i = 0; i < 6; i++) s.play('boom', i * 5 - 12, 1, t + i * .12); s.cheer(1, t); };
  out['song + everything at once, bass 1'] = await run(6, (s, c) => { song(s, c, 6); s.crowdBed().set(1, 1); all(s, 1); all(s, 3); }, 1);
  out['effects only (YouTube mode), bass .6'] = await run(6, s => { s.crowdBed().set(1, 1); for (let i = 0; i < 9; i++) s.thump(i * .625 + .1, 1); all(s, 2); });
  out['beat rumble alone, bass 0'] = await run(6, s => { for (let i = 0; i < 9; i++) s.thump(i * .625 + .1, 1); }, 0);
  out['beat rumble alone, bass 1'] = await run(6, s => { for (let i = 0; i < 9; i++) s.thump(i * .625 + .1, 1); }, 1);
  out['car at full speed with boost, tunnel'] = await run(6, s => { s.setRoom('tunnel'); const m = new Motor(s); for (let i = 0; i < 5; i++) m.set(.1, { v: 100, gas: 1, boost: true, rub: 0, level: 1 }); s.play('crash', 0, 1, 3); });
  // how clean is a pure 50 Hz tone at full level
  { const c = new OfflineAudioContext(1, SR * 4, SR), s = new Sound(c); s.setRoom('dry'); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 50; g.gain.value = .7; o.connect(g); g.connect(s.in); o.start(); const a = (await c.startRendering()).getChannelData(0).slice(SR * 2, SR * 3); const H = f => { let x = 0, y = 0; a.forEach((v, i) => { x += v * Math.cos(2 * Math.PI * f * i / SR); y += v * Math.sin(2 * Math.PI * f * i / SR); }); return Math.hypot(x, y) / a.length * 2; }, h1 = H(50); let r = 0; for (let k = 2; k < 20; k++) r += H(50 * k) ** 2; out['added harmonics on a 50 Hz tone'] = (Math.sqrt(r) / h1 * 100).toFixed(1) + '%'; }
  return out; }'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio']); g = b.new_page(); g.goto('http://localhost:5203/'); g.wait_for_timeout(1500)
    for k, v in g.evaluate(JS).items(): print(f'{k:42}', json.dumps(v))
    b.close()
