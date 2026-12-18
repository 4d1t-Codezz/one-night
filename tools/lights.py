# Do the buttons answer at once, and do the lights hit the drop? Plays the running game on a test clock in a muted hidden browser.
# usage: lights.py [song …]   prints, per button, how many frames pass before it shows; per drop, when the beams duck and when the flash lands (thousandths of a second from the drop)
import json, sys
from playwright.sync_api import sync_playwright
FAKE = open(__file__.replace('lights.py', 'strip.py')).read().split("FAKE = '''")[1].split("'''")[0]; J = json.load(open('public/live.json', encoding='utf8')); names = sys.argv[1:] or ['Power', 'Carnival', 'Stronger', 'Black Skinhead']
AT = '''([t,n])=>{const N=app.cur,S=N.music,a=S.live[t].a;let i=0;while(i<a.length-2&&a[i+1][1]<=n)i++;const [x0,n0]=a[i],[x1,n1]=a[i+1],at=x0+(n-n0)/(n1-n0)*(x1-x0);if(N.seg.t!==t)N.jump(N.list,N.list.findIndex(x=>x.t===t));return at}'''
# every button: press it, step one frame of 1/60 s, and see whether what it does is already there
BTN = '''()=>{const N=app.cur,w=N.w,st=N.st,fx=w.fx,dt=1/60,out={};T.t=N.seg.at+60;go(3);
const f=(name,press,seen,release)=>{let n=0;const a=seen();press();while(n<30){app.step(dt);n++;if(seen()!==a)break}out[name]=n;release&&release();go(1.5)};
const soft=()=>fx.soft.i,glow=()=>fx.glow.i;
f('smoke',()=>N.press('smoke',true),soft,()=>N.press('smoke',false));f('flames',()=>N.press('flames',true),glow,()=>N.press('flames',false));f('fireworks',()=>N.act('fireworks'),glow);
f('strobe',()=>N.press('strobe',true),()=>w.desk.strobe>0,()=>N.press('strobe',false));f('blinders',()=>N.press('blind',true),()=>st.bump>0||st.blind>0,()=>N.press('blind',false));f('blackout',()=>N.act('blackout'),()=>w.desk.dark>0.4,()=>N.act('blackout'));
f('beams',()=>N.light('b','fan'),()=>st.beamNow);f('colour',()=>N.light('c','pink'),()=>st.tint);
// pressed five times in a row with no pause: every press has to fire
const a0=soft();for(let i=0;i<5;i++){N.act('smoke');app.step(dt)}out.smokeFiveTimes=(soft()-a0+fx.soft.n)%fx.soft.n;
// held down: it keeps coming, and stops when let go
const b0=soft();N.press('smoke',true);go(2);const b1=soft();N.press('smoke',false);go(0.5);const b2=soft();go(1);out.smokeHeld2s=(b1-b0+fx.soft.n)%fx.soft.n;out.afterLetGo=(soft()-b2+fx.soft.n)%fx.soft.n;N.back();return out}'''
RUN = '''at=>{const N=app.cur,st=N.st,d=N.w.desk;T.t=at-6;go(4);let hit=null,bump=null,duck0=null,duckMax=0,jets=null;const s0=N.w.fx.soft.i;let sPrev=s0;for(let k=0;k<3.5*120;k++){T.t+=1/120;const h0=d.hit;app.step(1/120);const t=Math.round((T.t-at)*1000);if(d.hit>h0+0.3&&hit===null)hit=t;if(st.bump>0.3&&bump===null)bump=t;if(st.duck>0.02&&duck0===null)duck0=t;duckMax=Math.max(duckMax,st.duck);}return {duckFrom:duck0,duckMax:+duckMax.toFixed(2),flash:hit,blinders:bump,energy:+N.energy.toFixed(2)}}'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=640, height=400)); g.on('pageerror', lambda m: print('ERR', str(m)[:300]))
    g.goto('http://localhost:5203/'); g.wait_for_function('window.app&&app.cur&&!app.busy', timeout=40000); g.evaluate(FAKE); g.evaluate('app.plan.start=6;app.perform()'); g.wait_for_function("app.cur&&app.cur.phase=='song'&&!app.busy")
    print('frames before each button shows (1 = the very next frame):'); print(' ', g.evaluate(BTN))
    for t in names:
        for n in J[t]['x'][:3]:
            at = g.evaluate(AT, [t, n]); g.wait_for_timeout(250); print(t, n, g.evaluate(RUN, at))
    b.close()
