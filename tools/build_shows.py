# Merges the tour tables from Wikipedia with the researched one-off shows into data/shows.json and data/stages.json. Every row keeps its source link.
# usage: build_shows.py tables.json research.json
import json, sys, re, datetime as dt, unicodedata, pathlib
T = json.load(open(sys.argv[1], encoding='utf8')); R = json.load(open(sys.argv[2], encoding='utf8')); W = 'https://en.wikipedia.org/wiki/'; TODAY = '2026-12-16'; rows = []; ROOT = pathlib.Path(__file__).resolve().parents[1]
MON = {m: i + 1 for i, m in enumerate('January February March April May June July August September October November December'.split())}
def date(s, y=None):
    m = re.search(r'([A-Z][a-z]+) (\d+)(?:.*?(\d{4}))?', s)
    if not m or m[1] not in MON: return None
    yy = m[3] or y
    return f'{int(yy):04d}-{MON[m[1]]:02d}-{int(m[2]):02d}' if yy else None
def clean(s): return re.sub(r'\s+', ' ', re.sub(r'\[[^\]]*\]', '', s)).strip(' ;')
FIX = {'arena': 'ahoy|superdome|alamodome|hallenstadion|indoor stadium|hp pavilion|hampton col|greensboro|nassau|copps|mid-south|memorial coliseum$|bercy|assembly hall|cox arena|festhalle|lakewood church|american airlines arena|gelredome|barclays|boardwalk hall', 'stadium': 'algarve|footbal|caesars superdome|gelredome|alamodome|rogers centre|belluna|eagle stadium|los angeles memorial|raymond james|state farm stadium|at&t stadium', 'theater': 'hammersmith|koko|bouffes|abbey road|fondation|warfield|blitz|odyssey|nokia live|weplay', 'festival': 'parkway|bonnaroo|lollapalooza|circus maximus|global gathering|pimlico|marina da|swan lake|street parade|marlay|times square|tivoli|caja|gateway|essence'}
def building(v, kind):
    l = v.lower()
    for b in ('stadium', 'arena', 'theater', 'festival'):
        if re.search(FIX[b], l) and not (b == 'arena' and kind == 'tv'): return b
    if kind in ('tv', 'award'): return 'theater'
    if re.search(r'amphithea|bowl\b|pavilion|shoreline|walnut creek|red rocks|jiffy|lawn|ampitheat|klipsch|wellmont|jones beach|usana|greek', l): return 'amphitheater'
    if kind == 'festival': return 'festival'
    if re.search(r'stadium|stadio|estadio|plaza de toros|soldier field|ballpark|coliseum$|memorial coliseum|\bpark\b|loandepot|gelora', l) and 'arena' not in l: return 'stadium'
    if re.search(r'theat|blitz|coast|ballroom|hall|club|opera|church|palais|house of blues|auditorium|studio|academy', l): return 'theater'
    if re.search(r'field$|beach|grounds|campground|ranch', l): return 'festival'
    return 'arena'
def add(**k):
    if k.get('stageNote') and re.search('flags|emblem', k['stageNote']): k['stageNote'] = None
    if k['venue'].startswith('unconfirmed'): k['venue'] = ''
    k['venue'] = clean(k['venue']) or 'unconfirmed'; k['city'] = clean(k['city']) or 'unconfirmed'; k['building'] = building(k['venue'], k['kind']); rows.append({a: b for a, b in k.items() if b not in (None, '')})
TOURS = {'Touch_the_Sky_Tour': ('Touch the Sky Tour', 'touch-the-sky', [0, 1, 2]), 'Glow_in_the_Dark_Tour': ('Glow in the Dark Tour', 'glow-in-the-dark', [0, 1]), 'Watch_the_Throne_Tour': ('Watch the Throne Tour, with Jay-Z', 'watch-the-throne', [0]), 'The_Yeezus_Tour': ('The Yeezus Tour', 'yeezus', [0, 1]), 'Saint_Pablo_Tour': ('Saint Pablo Tour', 'saint-pablo', [0]), 'Ye_Live_Concert_Tour': ('Ye Live Concert Tour', 'globe-2026', [0])}
for page, (tour, stage, ix) in TOURS.items():
    for i in ix:
        t = T[page][i]['rows']; hd = [clean(c['t']) for c in t[0]]; y = re.search(r'\((\d{4})\)', hd[0]); last = None
        for r in t[1:]:
            c = [clean(x['t']) for x in r]
            if len(set(c)) <= 1: continue
            d = date(c[0], y and y[1]); ven = c[3] if len(c) > 3 else ''
            if not d: print('no date', page, c); continue
            add(date=d, tour=tour, venue=ven, city=c[1], country=c[2], kind='tour', stage=stage, source=W + page, upcoming=True if d > TODAY else None)
by = {r['date'] for r in rows}; notes = {}
norm = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower())
for s in R['shows']:
    if s['stageId'] == 'globe-2026':
        for r in rows:
            if r['date'] == s['date'] and r['stage'] == 'globe-2026': r['stageNote'] = s.get('stageNote'); r['source2'] = s['source'] if s['source'] != r['source'] else None
        continue
    k = {'tv': 'tv', 'award': 'award', 'arena': 'concert', 'stadium': 'concert', 'outdoor': 'concert', 'theater': 'concert', 'other': 'concert', 'special': 'tv'}.get(s['kind'], s['kind']); add(date=s['date'], event=clean(s['event']), venue='' if s['venue'] == 'unconfirmed' else s['venue'], city='' if s['city'] == 'unconfirmed' else s['city'], country=s['country'], kind=k, stage=s['stageId'], stageNote=s.get('stageNote'), source=s['source'], source2=s.get('venueSource'), upcoming=True if s['date'] > TODAY else None)
# rows on the Wikipedia list that the research pass did not already cover
have = [(dt.date.fromisoformat(r['date'][:10]), norm(r.get('event', r.get('tour', '')))) for r in rows if len(r['date']) == 10]; extra = 0
for i, kind in ((4, 'festival'), (5, 'award'), (6, 'tv'), (7, 'tv'), (8, 'concert')):
    for r in T['List_of_Kanye_West_live_performances'][i]['rows'][1:]:
        c = [clean(x['t']) for x in r]; d = date(c[0]) if c else None
        if not d or len(set(c)) <= 1: continue
        D = dt.date.fromisoformat(d); n = norm(c[1])
        if any(abs((D - a).days) <= 1 or (abs((D - a).days) < 40 and (n[:9] in b or b[:9] in n)) for a, b in have): continue
        refs = [u for x in r for u in x['r']]; add(date=d, event=c[1], venue='', city='', country=c[2], kind=kind, source=W + 'List_of_Kanye_West_live_performances', source2=refs[0] if refs else None, stage=None); extra += 1
rows.sort(key=lambda r: (r['date'], r.get('event', ''))); seen = {}; out = []
for r in rows:
    r = {a: b for a, b in r.items() if b is not None}; b = r['date'] + '-' + norm(r.get('tour') or r.get('event') or r['city'])[:14]; seen[b] = seen.get(b, 0) + 1; r['id'] = b + (f'-{seen[b]}' if seen[b] > 1 else ''); out.append(r)
(ROOT / 'data').mkdir(exist_ok=True); (ROOT / 'data/shows.json').write_text('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in out) + '\n]\n', encoding='utf8')
DROP = re.compile(r'flags|emblem|country name', re.I); st = []
for s in R['stages']: st.append({'id': s['id'], 'name': s['name'], 'facts': [{'text': f.get('text') or f.get('fact'), 'source': f['source']} for f in s['facts'] if not DROP.search(f.get('text') or f.get('fact'))], 'look': [f for f in s['performerLook'] if not DROP.search(f['text'])], 'credit': s['designers'], 'unknown': s['unconfirmed']})
(ROOT / 'data/stages.json').write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding='utf8')
from collections import Counter; print(len(out), 'rows', extra, 'from the list only'); print(Counter(r['kind'] for r in out)); print(Counter(r['building'] for r in out)); print(Counter(r.get('stage') for r in out)); print(sum(r['venue'] == 'unconfirmed' for r in out), 'no venue'); print([r['date'] for r in out if r.get('upcoming')])
