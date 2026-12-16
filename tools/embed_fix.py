# Second pass: checks hand-picked official uploads and retries titles the first pass missed. usage: embed_fix.py raw/yt_ok.json
import json, sys, re, http.server, threading, urllib.parse, urllib.request
from playwright.sync_api import sync_playwright
src = open('tools/embed_check.py', encoding='utf8').read(); ns = {}; exec('import json,re,http.server\n' + src[src.index("PAGE = "):src.index('srv =')], ns); fs = open('tools/find_songs.py', encoding='utf8').read(); exec('import json\n' + fs[fs.index('def vids'):fs.index('res = {}')], ns)
d = json.load(open(sys.argv[1], encoding='utf8')); sec = lambda s: sum(int(v) * 60 ** i for i, v in enumerate(reversed(s.split(':')))) if s else 0
HAND = {'Niggas in Paris': ['gG_dA32oH44'], 'Black Skinhead': ['q604eed4ad0'], 'Power': ['chPDTUjnWgA', 'L53gjP-TtGE'], 'All of the Lights': ['w2Yh9sxfTd8', 'HAfFfqiYLp0'], 'H•A•M': ['U2ozD2B3gIk'], 'Runaway': ['EMnQwBTJnMM', 'Bm5iA4Zupek']}
def search(q):
    r = urllib.request.Request('https://www.youtube.com/results?hl=en&gl=US&search_query=' + urllib.parse.quote(q), headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140', 'Accept-Language': 'en-US', 'Cookie': 'SOCS=CAI'}); out = []; m = re.search(r'var ytInitialData = (\{.*?\});</script>', urllib.request.urlopen(r, timeout=20).read().decode('utf8'), re.S); ns['vids'](json.loads(m.group(1)), out); return out
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 5203), ns['H']); threading.Thread(target=srv.serve_forever, daemon=True).start()
todo = {k: list(HAND.get(k, [])) for k, v in d.items() if not v or v.get('check') or k in HAND}; by = {}
for k, q in {'I Wonder': 'Kanye West I Wonder', 'Cold': 'Kanye West Cold DJ Khaled Theraflu audio', 'Burn': 'Ye Ty Dolla Sign BURN', 'Back to Me': 'Ye Ty Dolla Sign BACK TO ME', 'Everybody': 'Ye Ty Dolla Sign Everybody'}.items():
    if k not in todo: continue
    try:
        for v in search(q)[:12]:
            print('   ', k, v['id'], v['title'], '|', v['by'], v['len'], v['badge']); by[v['id']] = v
            if (v['by'] in ('Kanye West', 'Ye', 'Ty Dolla $ign', '¥$') or 'Topic' in v['by']) and k.lower() in v['title'].lower(): todo[k].append(v['id'])
    except Exception as e: print('!', k, e)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(); g.goto('http://localhost:5203/'); g.wait_for_function('window.ready', timeout=30000)
    for s, ids in todo.items():
        new = None
        for i in dict.fromkeys(ids):
            g.evaluate('id=>{st.length=0;P.loadVideoById(id)}', i); r = None
            for _ in range(30):
                g.wait_for_timeout(300); st = g.evaluate('st'); e = [x for x in st if isinstance(x, str)]
                if e: r = e[0]; break
                if 1 in st: r = 'ok'; break
            data = g.evaluate('P.getVideoData()'); print(s, i, r, data.get('title'), '|', data.get('author'), g.evaluate('P.getDuration()'), flush=True)
            if r == 'ok' and data.get('author') not in (None, ''): new = dict(yt=i, len=round(g.evaluate('P.getDuration()')), title=data['title'], by=data['author'], real=g.evaluate('P.getDuration()')); break
        d[s] = new
    b.close()
json.dump(d, open(sys.argv[1], 'w', encoding='utf8'), ensure_ascii=False, indent=0); print(sum(1 for v in d.values() if v), 'of', len(d), [k for k, v in d.items() if not v])
