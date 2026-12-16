# Opens each official upload in YouTube's own player inside a local page, muted, and notes whether it is allowed to play there. usage: embed_check.py raw/yt.json out.json
import json, re, sys, http.server, threading
from playwright.sync_api import sync_playwright
d = json.load(open(sys.argv[1], encoding='utf8')); OK = {'Kanye West', 'JAŸ-Z', 'KIDS SEE GHOSTS', '¥$ - Topic', 'Ye - Topic', 'Rihanna', 'Estelle'}; bad = re.compile(r'live|brit awards|free larry|trailer|film|campaign|radio|no rap|MTV|pt 2 \(', re.I)
norm = lambda s: re.sub(r'[^a-z0-9]', '', re.sub(r'\(.*?\)|\[.*?\]|ft\..*|feat\..*', '', s.lower()).replace('ø', 'o'))
def sec(s): p = [int(x) for x in s.split(':')] if s else [0]; return sum(v * 60 ** i for i, v in enumerate(reversed(p)))
def cands(s, l):
    k = norm(s) or norm(s.replace('(', '').replace(')', '')); o = [v for v in l if v['by'] in OK and not bad.search(v['title']) and (k[:9] in norm(v['title']) or norm(v['title']) in k) and 40 < sec(v['len']) < 620]
    return sorted(o, key=lambda v: ('VERSION (EDITED)' in v['title'].upper(), not re.search('audio', v['title'], re.I) and ' - ' in v['title'] and not v['title'].startswith('YE -'), l.index(v)))[:4]
PAGE = '''<body><div id=p></div><script src="https://www.youtube.com/iframe_api"></script><script>let P,st=[];function onYouTubeIframeAPIReady(){P=new YT.Player('p',{width:480,height:270,videoId:'L53gjP-TtGE',playerVars:{origin:location.origin,playsinline:1},events:{onReady:()=>{window.ready=1;P.mute()},onStateChange:e=>st.push(e.data),onError:e=>st.push('E'+e.data)}})}</script>'''
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s): s.send_response(200); s.send_header('content-type', 'text/html'); s.send_header('referrer-policy', 'strict-origin-when-cross-origin'); s.end_headers(); s.wfile.write(PAGE.encode())
    def log_message(*a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 5203), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); out = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(); g.goto('http://localhost:5203/'); g.wait_for_function('window.ready', timeout=30000)
    for s, l in d.items():
        out[s] = None; tried = []
        for v in cands(s, l):
            g.evaluate('id=>{st.length=0;P.loadVideoById(id)}', v['id']); r = None
            for _ in range(24):
                g.wait_for_timeout(300); st = g.evaluate('st'); e = [x for x in st if isinstance(x, str)]
                if e: r = e[0]; break
                if 1 in st: r = 'ok'; break
            tried.append((v['id'], r))
            if r == 'ok': out[s] = dict(yt=v['id'], len=sec(v['len']), title=v['title'], by=v['by'], real=g.evaluate('P.getDuration()')); break
        print(s, '|', out[s] and (out[s]['yt'], out[s]['title'], out[s]['len']), '' if out[s] else tried, flush=True)
    b.close()
json.dump(out, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False, indent=0); print(sum(1 for v in out.values() if v), 'of', len(out))
