# Beat times for each song from AcousticBrainz (CC0), matched through MusicBrainz by artist and by length. Slow on purpose: one request a second.
import json, re, time, urllib.parse, urllib.request
UA = {'User-Agent': 'SongTimingLookup/0.1 (hobby project)'}; KW = '164f0d73-1234-4e2c-8743-d77bf2191051'; ALSO = {'KIDS SEE GHOSTS', '¥$', 'Estelle', 'JAY‐Z', 'JAY-Z', 'Jay-Z', 'Sunday Service Choir', "Ty Dolla $ign", 'Pusha T', 'Rihanna'}
FULL = {'Pt. 2': 'Pt. 2', 'H•A•M': 'H.A.M', 'Facts (Charlie Heat Version)': 'Facts', "Don't Like.1": "Don't Like"}
def get(u):
    for k in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40))
        except Exception as e:
            if getattr(e, 'code', 0) == 404: return None
            time.sleep(2 + 3 * k)
    return None
yt = json.load(open('raw/yt_ok.json', encoding='utf8')); out = {}
try: out = json.load(open('raw/beats2.json', encoding='utf8'))
except Exception: pass
for title, y in yt.items():
    if title in out: continue
    q = re.sub(r'["\\]', '', FULL.get(title, title)); r = get('https://musicbrainz.org/ws/2/recording/?fmt=json&limit=100&query=' + urllib.parse.quote(f'recording:"{q}" AND (arid:{KW} OR artist:"KIDS SEE GHOSTS" OR artist:"Estelle")')); time.sleep(1.1)
    if r is None: print(title, 'no answer', flush=True); time.sleep(4); continue
    c = []
    for x in (r or {}).get('recordings', []):
        a = x.get('artist-credit', []); ok = any(p['artist']['id'] == KW or p['artist']['name'] in ALSO for p in a)
        if ok and x.get('length') and not re.search(r'live|instrumental|remix|a cappella|acappella|karaoke', (x['title'] + x.get('disambiguation', '')).lower()) : c.append((abs(x['length'] / 1000 - (y or {}).get('len', 0)), x['id'], x['length'] / 1000, x['title']))
    c.sort(); near = [k for k in c if k[0] < 9][:25]; best = None
    if near:
        d = get('https://acousticbrainz.org/api/v1/low-level?recording_ids=' + ';'.join(k[1] for k in near)) or {}; time.sleep(.6)
        for k in near:
            for doc in (d.get(k[1]) or {}).values():
                if not isinstance(doc, dict) or 'rhythm.beats_position' not in json.dumps(doc) and 'rhythm' not in doc: continue
                rh = doc.get('rhythm') or {a.split('.')[-1]: v for a, v in doc.items() if a.startswith('rhythm')}; L = (doc.get('metadata') or {}).get('audio_properties', {}).get('length') or doc.get('metadata.audio_properties.length'); b = rh.get('beats_position') or []
                if len(b) < 30: continue
                e = abs((L or k[2]) - (y or {}).get('len', 0))
                if best is None or e < best['err']: best = dict(mbid=k[1], title=k[3], bpm=rh.get('bpm'), len=L or k[2], err=e, beats=[round(v, 3) for v in b])
    out[title] = best; print(title, '|', (y or {}).get('len'), '|', len(c), len(near), '|', best and (round(best['bpm'], 1), round(best['len'], 1), round(best['err'], 2), len(best['beats'])), flush=True); json.dump(out, open('raw/beats2.json', 'w', encoding='utf8'), ensure_ascii=False)
