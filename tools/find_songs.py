# Looks up the official YouTube upload for each song title (link, channel and length only, no audio). usage: find_songs.py out.json
import json, re, sys, time, urllib.parse, urllib.request
S = '''Touch the Sky|Late|Drive Slow|Spaceship|Get Em High|All Falls Down|Through the Wire|Gold Digger|Jesus Walks|We Major|Roses|Diamonds from Sierra Leone|Good Morning|I Wonder|Heard 'Em Say|Champion|Can't Tell Me Nothing|Flashing Lights|Good Life|Hey Mama|Stronger|Homecoming|Love Lockdown|Heartless|Amazing|Say You Will|Street Lights|Coldest Winter|Paranoid|RoboCop|H•A•M|Who Gon Stop Me|Otis|Welcome to the Jungle|Gotta Have It|New Day|Niggas in Paris|No Church in the Wild|Lift Off|Power|Monster|Runaway|All of the Lights|Devil in a New Dress|Dark Fantasy|Gorgeous|So Appalled|Hell of a Life|Lost in the World|Run This Town|On Sight|New Slaves|Send It Up|Black Skinhead|I Am a God|Hold My Liquor|I'm in It|Guilt Trip|Blood on the Leaves|Bound 2|Mercy|Clique|Cold|Don't Like.1|All Day|Only One|FourFiveSeconds|Father Stretch My Hands Pt. 1|Pt. 2|Famous|Feedback|Highlights|Freestyle 4|Waves|FML|Wolves|30 Hours|Facts (Charlie Heat Version)|Fade|Ultralight Beam|I Love Kanye|No More Parties in LA|Saint Pablo|Ghost Town|Yikes|I Thought About Killing You|Feel the Love|Reborn|Follow God|Closed on Sunday|Selah|Use This Gospel|Every Hour|Hurricane|Praise God|Off the Grid|Moon|Jail|Believe What I Say|Come to Life|Carnival|Burn|Back to Me|Talking|Everybody|American Boy|King|This a Must|Father|All the Love|Highs and Lows|Beauty and the Beast|I Can't Wait|Punch Drunk|White Lines|Bully|Last Breath'''.split('|')
WHO = {'American Boy': 'Estelle', 'Run This Town': 'JAY-Z', 'Feel the Love': 'KIDS SEE GHOSTS', 'Reborn': 'KIDS SEE GHOSTS', 'FourFiveSeconds': 'Rihanna Kanye West'}
for x in ('Carnival', 'Burn', 'Back to Me', 'Talking', 'Everybody'): WHO[x] = '¥$ Ye Ty Dolla Sign'
for x in ('King', 'This a Must', 'Father', 'All the Love', 'Highs and Lows', 'Beauty and the Beast', "I Can't Wait", 'Punch Drunk', 'White Lines', 'Bully', 'Last Breath'): WHO[x] = 'Ye BULLY'
for x in ('H•A•M', 'Who Gon Stop Me', 'Otis', 'Welcome to the Jungle', 'Gotta Have It', 'New Day', 'Niggas in Paris', 'No Church in the Wild', 'Lift Off'): WHO[x] = 'JAY-Z Kanye West Watch the Throne'
def vids(o, out):
    if isinstance(o, dict):
        if 'videoRenderer' in o: v = o['videoRenderer']; out.append(dict(id=v['videoId'], title=''.join(r['text'] for r in v['title'].get('runs', [])), by=''.join(r['text'] for r in v.get('ownerText', {}).get('runs', [])), len=v.get('lengthText', {}).get('simpleText', ''), badge=any('OFFICIAL_ARTIST' in json.dumps(b) or 'VERIFIED_ARTIST' in json.dumps(b) for b in v.get('ownerBadges', [])))); return
        for x in o.values(): vids(x, out)
    elif isinstance(o, list):
        for x in o: vids(x, out)
res = {}
for s in S:
    q = f"{WHO.get(s, 'Kanye West')} {s} audio"; r = urllib.request.Request('https://www.youtube.com/results?hl=en&gl=US&search_query=' + urllib.parse.quote(q), headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140', 'Accept-Language': 'en-US', 'Cookie': 'SOCS=CAI'})
    out = []
    try: m = re.search(r'var ytInitialData = (\{.*?\});</script>', urllib.request.urlopen(r, timeout=20).read().decode('utf8'), re.S); vids(json.loads(m.group(1)), out)
    except Exception as e: print('!', s, e)
    res[s] = out[:14]; time.sleep(.6)
json.dump(res, open(sys.argv[1], 'w', encoding='utf8'), ensure_ascii=False, indent=0); print(len(res), sum(1 for v in res.values() if v))
