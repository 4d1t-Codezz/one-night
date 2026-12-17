# Compares the game's song clock with the real position of YouTube's player, read inside its own frame. usage: clock.py [seconds]
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-site-isolation-trials', '--disable-web-security']); g = b.new_page(viewport=dict(width=1440, height=860))
    g.goto('http://localhost:5203/'); g.wait_for_function('window.app&&app.cur&&!app.busy', timeout=40000); g.evaluate('app.perform()'); g.wait_for_function("app.cur&&app.cur.phase=='song'&&!app.busy&&app.cur.music.t>2", timeout=60000)
    f = next(x for x in g.frames if 'youtube' in x.url and '/embed/' in x.url); N = int(float(sys.argv[1]) if len(sys.argv) > 1 else 12)
    f.evaluate("()=>{const v=document.querySelector('video');window.S=[];setInterval(()=>S.push([performance.timeOrigin+performance.now(),v.currentTime]),4)}")
    g.evaluate("()=>{window.G=[];const k=()=>{G.push([performance.timeOrigin+performance.now(),app.tube.est,app.tube.p.getCurrentTime()]);requestAnimationFrame(k)};k()}"); g.wait_for_timeout(N * 1000)
    S, G = f.evaluate('S'), g.evaluate('G'); b.close()
import numpy as np
S, G = np.array(S), np.array(G); G = G[(G[:, 0] > S[5, 0]) & (G[:, 0] < S[-5, 0])]; real = np.interp(G[:, 0], S[:, 0], S[:, 1])
for n, k in (("game's clock", 1), ("player's report", 2)): d = (G[:, k] - real) * 1000; print(f"{n}: middle {np.median(d):.0f} ms, 5 to 95%: {np.percentile(d, 5):.0f} to {np.percentile(d, 95):.0f} ms")
for a in range(0, len(G), max(1, len(G) // 10)): print(round((G[a, 1] - real[a]) * 1000), end=' ')
