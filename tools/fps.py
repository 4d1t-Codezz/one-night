# Real frame times in a muted headless browser. usage: fps.py hash tier seconds
import sys
from playwright.sync_api import sync_playwright
h, tier, sec = sys.argv[1], int(sys.argv[2]), float(sys.argv[3])
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync']); g = b.new_page(viewport=dict(width=1440, height=860)); g.goto('http://localhost:5203/look.html#' + h); g.wait_for_function('window.ready', timeout=60000)
    for shot in ['wide', 'crowd', 'front', 'crane']:
        print(shot, g.evaluate('''async ([tier,shot,sec])=>{E.tier=tier;E.size(innerWidth,innerHeight);W.dir.force=shot;W.dir.until=-1;step(.3);
const gl=E.r.getContext();let n=0,cpu=0;const px=new Uint8Array(4),a=performance.now();while(performance.now()-a<sec*1000){const c=performance.now();step(1/60,1/60);cpu+=0;gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);n++;if(n%30==0)await new Promise(r=>setTimeout(r));}return {ms:+((performance.now()-a)/n).toFixed(2),calls:E.r.info.render.calls,tris:E.r.info.render.triangles}}''', [tier, shot, sec]))
    b.close()
