# Plays the game in a muted headless browser. usage: play.py out WxH [touch] < steps.txt
# each line: js:<code> | wait:<sec> | click:<css or text=…> | key:<Key> | shot:<name>
import sys, os
from playwright.sync_api import sync_playwright
out = sys.argv[1]; W, H = map(int, sys.argv[2].split('x')); touch = 'touch' in sys.argv; port = next((a for a in sys.argv if a.isdigit()), '5203')
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    c = b.new_context(viewport=dict(width=W, height=H), has_touch=touch, is_mobile=touch, device_scale_factor=(1 if "x1" in sys.argv else 2) if touch else 1); g = c.new_page(); bad = []
    g.on('console', lambda m: bad.append(f'{m.type}: {m.text[:700]}') if m.type in ('error', 'warning') else None); g.on('pageerror', lambda e: bad.append('ERR ' + str(e)[:700] + ' ' + str(getattr(e, 'stack', ''))[:500]))
    g.goto(f'http://localhost:{port}/'); 
    try: g.wait_for_function('window.app && app.cur && !app.busy', timeout=30000)
    except Exception: print('\n'.join(bad)[:3000]); g.screenshot(path='shots/fail.png'); sys.exit(1)
    g.wait_for_timeout(700)
    for ln in sys.stdin.read().splitlines():
        ln = ln.strip()
        if not ln: continue
        k, _, v = ln.partition(':')
        try:
            if k == 'js': r = g.evaluate(v); print('js', r) if r is not None else None
            elif k == 'wait': g.wait_for_timeout(float(v) * 1000)
            elif k == 'click': g.locator(v).first.click(timeout=5000)
            elif k == 'key': g.keyboard.press(v)
            elif k == 'down': g.keyboard.down(v)
            elif k == 'up': g.keyboard.up(v)
            elif k == 'until': g.wait_for_function(v, timeout=45000)
            elif k == 'files': g.set_input_files('input[type=file]', v.split(';'))
            elif k == 'shot': g.screenshot(path=f'shots/{out}-{v}.png'); print('shot', v)
        except Exception as e: print('FAILED', ln, str(e)[:400]); g.screenshot(path=f'shots/{out}-fail.png')
    print('\n'.join(dict.fromkeys(bad))[:5000] or 'no errors'); b.close()
