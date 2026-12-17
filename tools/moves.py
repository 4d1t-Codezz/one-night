# A sheet of moves, each one from his eyes (top) and from the front (below). usage: moves.py out "body,left,right" "body,left,right" … [pitch=-0.12] [e=0.8]
import sys
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
out = sys.argv[1]; ph = [a for a in sys.argv[2:] if '=' not in a]; opt = dict(a.split('=') for a in sys.argv[2:] if '=' in a); pitch = opt.get('pitch', '-0.12'); e = opt.get('e', '0.8'); n = int(opt.get('n', 4)); src = open(__file__.replace('moves.py', 'strip.py')).read(); FAKE = src.split("FAKE = '''")[1].split("'''")[0]
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=800, height=500)); bad = []; g.on('pageerror', lambda x: bad.append(str(x)[:300]))
    g.goto('http://localhost:5203/'); g.wait_for_function('window.app&&app.cur&&!app.busy', timeout=40000); g.evaluate(FAKE); g.evaluate('app.perform()'); g.wait_for_function("app.cur&&app.cur.phase=='song'&&!app.busy", timeout=20000); g.evaluate("window.N=app.cur;N.jump(N.list,N.list.findIndex(x=>x.t==='Power'))"); g.wait_for_timeout(300)
    g.evaluate("N.ui.style.display='none';N.st.steer=()=>null;T.t=N.seg.at+N.seg.sec*.5;go(2)"); rows = []
    for q in ph:
        a = q.split(','); g.evaluate("([a,e])=>{const D=N.w.dancer;N.w.energy=+e;N.boost=0;D.say([...a,400]);D.phrase.from=Math.floor(D.beat);D.phrase.till=1e9}", [a, e]); f1, f2 = [], []
        g.evaluate("p=>{N.cam('eyes');N.w.dir.pitch=+p;N.w.face=0;go(1.6)}", pitch)
        for i in range(n):
            g.evaluate('k=>{N.cam("eyes");N.w.face=0;N.w.dir.pitch=k[1];go(k[0]);}', [60 / 84 * 2 / n, float(pitch)]); g.screenshot(path='shots/_m.png'); f1.append(Image.open('shots/_m.png').convert('RGB').resize((400, 250)))
            g.evaluate("()=>{const d=N.w.dir,f=N.w.face;N.cam('follow');d.yaw=f+.45;d.pitch=.05;d.dist=2.9;d.cutNow=true;go(.0001,.0001);N.w.face=f}"); g.screenshot(path='shots/_m.png'); f2.append(Image.open('shots/_m.png').convert('RGB').crop((200, 0, 600, 500)).resize((400, 500)).crop((0, 60, 400, 500)))
        r = Image.new('RGB', (n * 404, 696)); [r.paste(x, (i * 404, 0)) for i, x in enumerate(f1)]; [r.paste(x, (i * 404, 252)) for i, x in enumerate(f2)]; ImageDraw.Draw(r).text((8, 6), q, fill=(255, 220, 0)); rows.append(r)
    if bad: print(bad[:3])
    b.close()
c = 2 if len(rows) > 1 and n <= 4 else 1; s = Image.new('RGB', (c * rows[0].width, ((len(rows) + c - 1) // c) * 700)); [s.paste(r, ((i % c) * r.width, (i // c) * 700)) for i, r in enumerate(rows)]; k = min(1, 1900 / s.width); s.resize((int(s.width * k), int(s.height * k)), Image.LANCZOS).save(f'shots/{out}.png')
