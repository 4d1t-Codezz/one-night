# Pictures of one scene in a muted headless browser. usage: look.py hash out "js;js|js" [WxH]   each |-part gives one picture
import sys
from playwright.sync_api import sync_playwright
h, out, js = sys.argv[1:4]; W, H = map(int, (sys.argv[4] if len(sys.argv) > 4 else '1440x860').split('x'))
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']); g = b.new_page(viewport=dict(width=W, height=H)); bad = []
    g.on('console', lambda m: bad.append(m.text[:1500]) if m.type in ('error', 'warning') else None); g.on('pageerror', lambda e: bad.append('ERR ' + str(e)[:900])); g.goto('http://127.0.0.1:5203/' + (h if '.html' in h else 'look.html#' + h))
    try: g.wait_for_function('window.ready', timeout=40000)
    except Exception as e: print('not ready'); print('\n'.join(bad)[:6000]); sys.exit(1)
    for i, part in enumerate(js.split('|')): print(i, g.evaluate(part)); g.wait_for_timeout(120); g.screenshot(path=f'shots/{out}{i}.png')
    print('\n'.join(dict.fromkeys(bad))[:5000]); b.close()

from PIL import Image
n = len(js.split('|'))
if n > 1:
    c = 2; a = [Image.open(f'shots/{out}{i}.png') for i in range(n)]; w, hh = a[0].size; o = Image.new('RGB', (w * c, hh * ((n + 1) // c)))
    for i, x in enumerate(a): o.paste(x, (i % c * w, i // c * hh))
    k = min(1, 1900 / o.width); o.resize((int(o.width * k), int(o.height * k)), Image.LANCZOS).save(f'shots/{out}.png')
