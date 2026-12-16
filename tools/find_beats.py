# Real beat times for the real recordings: MusicBrainz (which recording) -> AcousticBrainz (measured beats, CC0). Deezer's listed tempo is the fallback. usage: find_beats.py yt_ok.json out.json
import json, sys, time, urllib.parse, urllib.request, re
d = json.load(open(sys.argv[1], encoding='utf8')); out = {}
def get(u):
    for k in range(3):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'concert-fan-project/0.1'}), timeout=25).read())
        except Exception as e: time.sleep(1.5 + k)
    return None
AL = {'Pt. 2': 'Pt. 2', 'H•A•M': 'H•A•M', 'Power': 'POWER'}
WHO = {'American Boy': 'Estelle', 'Run This Town': 'JAY', 'Feel the Love': 'Kids See Ghosts', 'Reborn': 'Kids See Ghosts', 'FourFiveSeconds': 'Rihanna', 'Carnival': '¥$', 'Talking': '¥$'}
for s, y in d.items():
    L = (y or {}).get('len') or 0; who = WHO.get(s, 'Kanye West'); t = AL.get(s, re.sub(r' \(.*', '', s)); q = f'recording:"{t}" AND artist:"{who}"'; r = get('https://musicbrainz.org/ws/2/recording/?fmt=json&limit=60&query=' + urllib.parse.quote(q)) or {}; time.sleep(1.05)
    ids = [(x['id'], (x.get('length') or 0) / 1000) for x in r.get('recordings', []) if 'live' not in (x.get('disambiguation') or '').lower() and 'instrumental' not in (x.get('disambiguation', '') + x['title']).lower()]; ids = [i for i in ids if not L or not i[1] or abs(i[1] - L) < 9][:24]; best = None
    if ids:
        a = get('https://acousticbrainz.org/api/v1/low-level?recording_ids=' + ';'.join(i for i, _ in ids) + '&features=rhythm.bpm;rhythm.beats_position;metadata.audio_properties.length;tonal.key_key;tonal.key_scale') or {}
        for i, v in a.items():
            if not isinstance(v, dict) or i == 'mbid_mapping': continue
            for w in v.values():
                if 'rhythm' not in w: continue
                ln = w['metadata']['audio_properties']['length']; b = w['rhythm'].get('beats_position') or []; e = abs(ln - L) if L else 5
                if len(b) > 20 and (best is None or e < best['err']): best = dict(mbid=i, err=round(e, 2), bpm=round(w['rhythm']['bpm'], 2), len=round(ln, 2), key=w.get('tonal', {}).get('key_key', '') + ' ' + w.get('tonal', {}).get('key_scale', ''), beats=[round(x, 3) for x in b])
    if not best:
        z = get('https://api.deezer.com/search?limit=8&q=' + urllib.parse.quote(f'artist:"{"Ye" if who == "¥$" else who}" track:"{t}"')) or {}
        for x in z.get('data', [])[:4]:
            if not L or abs(x['duration'] - L) < 12:
                k = get(f"https://api.deezer.com/track/{x['id']}") or {}
                if k.get('bpm'): best = dict(deezer=x['id'], bpm=k['bpm'], len=x['duration']); break
    out[s] = best; print(s, L, best and {k: v if k != 'beats' else len(v) for k, v in best.items() if k not in ('mbid',)}, flush=True)
json.dump(out, open(sys.argv[2], 'w', encoding='utf8'), ensure_ascii=False)
