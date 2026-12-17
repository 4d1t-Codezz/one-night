# How close each part of him lands to the beat, in thousandths of a second (minus: early). usage: onbeat.py
from playwright.sync_api import sync_playwright
FAKE = open(__file__.replace('onbeat.py', 'strip.py')).read().split("FAKE = '''")[1].split("'''")[0]
JS = '''([bpm,body,left,right])=>{const n=app.cur,w=n.w,D=w.dancer,M=w.man,c=w.cam,dt=1/120,per=60/bpm;let b=1000;n.st.steer=()=>null;w.dir.pitch=-.1;w.vel?.set?.(0,0);
const orig=D.update;D.say([body,left,right,100000]);D.phrase.from=1000;const S={knees:[],hand:[],mic:[],eyes:[],nod:[]},feet=[],low=(a,k,y,t)=>{const s=S[k];s.push(y);const i=s.length-2;if(i>0&&s[i]<s[i-1]&&s[i]<=s[i+1])a.push([t-dt,y])},L={knees:[],hand:[],mic:[],eyes:[],nod:[]};let u=[1,1];
for(let i=0;i<24*per/dt;i++){const t=i*dt;b=1000+t/per;D.update(dt,{x:0,z:0,yaw:0,vx:0,vz:0,beat:b,bpm,e:.8,style:'x',fp:true,cut:false,t,pitch:-.1,mic:null,left:null});D.phrase.mine=true;D.style='x';if(t<4*per)continue;low(L.knees,'knees',M.P[0].y,t);low(L.hand,'hand',M.P[8].y-M.P[0].y*0,t);low(L.mic,'mic',M.P[12].y,t);low(L.eyes,'eyes',D.head.y,t);low(L.nod,'nod',-D.look.nod,t);D.feet.forEach((f,k)=>{if(f.u>=1&&u[k]<1)feet.push(t);u[k]=f.u})}
const off=a=>{if(!a.length)return null;const ph=a.map(t=>{const x=t/per;return (x-Math.round(x))*per*1000});ph.sort((x,y)=>x-y);return [Math.round(ph[ph.length>>1]),a.length]};const out={bpm,body,left};for(const k in L){const ys=L[k].map(q=>q[1]),m=Math.min(...ys),M2=Math.max(...S[k]);out[k]=off(L[k].filter(q=>q[1]<m+(M2-m)*.45).map(q=>q[0]))}out.feet=off(feet);D.phrase=null;return out}'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=640, height=400)); g.on('pageerror', lambda m: print('ERR', str(m)[:300]))
    g.goto('http://localhost:5203/'); g.wait_for_function('window.app&&app.cur&&!app.busy', timeout=40000); g.evaluate(FAKE); g.evaluate('app.perform()'); g.wait_for_function("app.cur&&app.cur.phase=='song'&&!app.busy"); print('thousandths of a second from the beat [middle value, how many]')
    for bpm in (75, 90, 115, 130):
        for m in (['bounce', 'pump', 'hype'], ['rock', 'chop', 'up']): print(g.evaluate(JS, [bpm, *m]))
    b.close()
