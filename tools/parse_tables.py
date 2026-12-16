# Reads saved Wikipedia pages (rendered HTML) and turns their tables into rows, keeping a link for each row. usage: parse_tables.py htmldir out.json
import sys, json, pathlib
from playwright.sync_api import sync_playwright
src, out = sys.argv[1:3]
JS = r'''() => { const txt = c => { const k = c.cloneNode(true); k.querySelectorAll('sup,style,.reference,.mw-editsection,.sortkey').forEach(e => e.remove()); k.querySelectorAll('br').forEach(b => b.replaceWith(' / ')); return k.textContent.replace(/\s+/g, ' ').trim(); };
 const refs = c => [...c.querySelectorAll('sup.reference a')].flatMap(a => { const li = document.getElementById(decodeURIComponent((a.getAttribute('href') || '').split('#')[1] || '')); if (!li) return []; const l = [...li.querySelectorAll('a.external')].map(x => x.href).filter(h => /^https?:/.test(h)); return l.slice(0, 1); });
 return [...document.querySelectorAll('table.wikitable')].map(t => { let h = '', p = t; while (p && !h) { let q = p.previousElementSibling; while (q) { const x = q.matches('.mw-heading,h2,h3') ? q : null; if (x) { h = x.textContent.replace(/\[.*/, '').trim(); break; } q = q.previousElementSibling; } p = p.parentElement; }
  const rows = [], span = []; for (const tr of t.rows) { const r = []; let i = 0; const put = () => { while (span[i] && span[i].n > 0) { r[i] = span[i].v; span[i].n--; i++; } }; for (const c of tr.cells) { put(); const v = { t: txt(c), r: refs(c), th: c.tagName === 'TH', col: c.getAttribute('scope') === 'col' }; for (let k = 0; k < Math.min(c.colSpan, 13); k++) { r[i] = v; if (c.rowSpan > 1) span[i] = { n: c.rowSpan - 1, v }; i++; } } put(); rows.push(r.filter(Boolean)); }
  return { heading: h, caption: t.caption ? txt(t.caption) : '', rows }; }); }'''
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--mute-audio']); c = b.new_context(java_script_enabled=True, offline=True); g = c.new_page()
    for f in sorted(pathlib.Path(src).glob('*.html')):
        g.goto(f.resolve().as_uri(), wait_until='domcontentloaded'); res[f.stem] = g.evaluate(JS)
    b.close()
json.dump(res, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
for k, v in res.items():
    for t in v: print(k, '|', t['heading'], '|', t['caption'][:50], '|', len(t['rows']), '|', [c['t'][:22] for c in (t['rows'][2] if len(t['rows']) > 2 else t['rows'][0])])
