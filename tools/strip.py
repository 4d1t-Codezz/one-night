# Films a moment as a strip of frames, with the game's clock moved by hand so every frame is exact. usage: strip.py out "Song" share camera [seconds] [frames] ["js to run first"] [pitch]
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
out, song, share, cam = sys.argv[1:5]; sec = float(sys.argv[5]) if len(sys.argv) > 5 else 2.4; n = int(sys.argv[6]) if len(sys.argv) > 6 else 12; js = sys.argv[7] if len(sys.argv) > 7 else '0'; pitch = sys.argv[8] if len(sys.argv) > 8 else '-0.08'
FAKE = '''app.wake();app.held=true;window.T={t:0,on:0};app.tube={id:'',p:1,tries:0,async open(i){this.id=i},play(){T.on=1},pause(){T.on=0},seek(t){T.t=t},stop(){T.on=0},vol(){},get playing(){return !!T.on},time(){return T.t}};app.tubeOn=()=>{};app.plan.from='night';app.plan.length='full';app.set.vol=0;
window.go=(sec,dt=1/60)=>{for(let k=0;k<sec;k+=dt){if(T.on)T.t+=dt;app.step(dt)}app.cur.render()};0'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=960, height=573)); bad = []; g.on('pageerror', lambda e: bad.append(str(e)[:300]))
    g.goto('http://localhost:5203/'); g.wait_for_function('window.app&&app.cur&&!app.busy', timeout=40000); g.evaluate(FAKE); g.evaluate('app.perform()'); g.wait_for_function("app.cur&&app.cur.phase=='song'&&!app.busy", timeout=20000)
    g.evaluate('([s,u,c,p])=>{const n=app.cur,k=n.list.findIndex(x=>x.t===s);n.jump(n.list,k);window.N=n;window.C=c;window.U=u;window.PP=p}', [song, float(share), cam, float(pitch)]); g.wait_for_timeout(300)
    g.evaluate("N.cam(C);N.w.dir.pitch=PP;N.ui.style.display='none';T.t=N.seg.at+N.seg.sec*U;go(2.5);N.w.dir.pitch=PP;" + js); fr = []
    for i in range(n): g.evaluate('s=>go(s)', sec / n); g.wait_for_timeout(30); g.screenshot(path='shots/_s.png'); fr.append(Image.open('shots/_s.png').convert('RGB').resize((480, 286)))
    if bad: print(bad[:3])
    b.close()
c = 4; s = Image.new('RGB', (c * 484, ((n + c - 1) // c) * 290)); [s.paste(f, ((i % c) * 484, (i // c) * 290)) for i, f in enumerate(fr)]; s.save(f'shots/{out}.png')
