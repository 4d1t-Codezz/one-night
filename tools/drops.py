# Does he land on the drop? Plays the seconds round every drop in the running game and prints when he touches down, in thousandths of a second from the drop. usage: drops.py [song …]
import json, sys
from playwright.sync_api import sync_playwright
FAKE = open(__file__.replace('drops.py', 'strip.py')).read().split("FAKE = '''")[1].split("'''")[0]; J = json.load(open('public/live.json', encoding='utf8')); names = sys.argv[1:] or [k for k, v in J.items() if v.get('x')]
JS = '''([t,n])=>{const N=app.cur,S=N.music,a=S.live[t].a;let i=0;while(i<a.length-2&&a[i+1][1]<=n)i++;const [x0,n0]=a[i],[x1,n1]=a[i+1],at=x0+(n-n0)/(n1-n0)*(x1-x0);if(N.seg.t!==t)N.jump(N.list,N.list.findIndex(x=>x.t===t));return at}'''
RUN = '''at=>{const N=app.cur,D=N.w.dancer;T.t=at-7;go(5.2);let was=0,up=null,land=null,top=0;const said=[],lv=[];for(let k=0;k<3.2*120;k++){T.t+=1/120;app.step(1/120);const a=D.air>0;if(a&&!was)up=T.t-at;if(!a&&was&&land===null)land=T.t-at;was=a;top=Math.max(top,D.head.y);const b=D.phrase?.b;if(said.at(-1)!==b)said.push(b)}return {jump:up&&Math.round(up*1000),land:land&&Math.round(land*1000),beat:+(N.beat%4).toFixed(2),said,lv:N.music.level()}}'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=640, height=400)); g.on('pageerror', lambda m: print('ERR', str(m)[:300]))
    g.goto('http://localhost:5203/'); g.wait_for_function('window.app&&app.cur&&!app.busy', timeout=40000); g.evaluate(FAKE); g.evaluate('app.perform()'); g.wait_for_function("app.cur&&app.cur.phase=='song'&&!app.busy")
    for t in names:
        for n in J[t]['x']:
            at = g.evaluate(JS, [t, n]); g.wait_for_timeout(250); print(t, n, g.evaluate(RUN, at))
    b.close()
