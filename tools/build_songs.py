# Makes public/songs.json (titles, official uploads, real setlists) and public/beats.json (beat times). No lyrics and no sound are stored.
import json, re
yt = json.load(open('raw/yt_ok.json', encoding='utf8')); ab = json.load(open('raw/beats2.json', encoding='utf8')); old = json.load(open('raw/beats.json', encoding='utf8'))
A = [('The College Dropout', 2004, "We Don't Care|All Falls Down|Spaceship|Jesus Walks|Get Em High|Through the Wire"), ('Late Registration', 2005, "Heard 'Em Say|Touch the Sky|Gold Digger|Drive Slow|Roses|Diamonds from Sierra Leone|We Major|Hey Mama|Late"), ('Graduation', 2007, "Good Morning|Champion|Stronger|I Wonder|Good Life|Can't Tell Me Nothing|Flashing Lights|Homecoming"), ('808s & Heartbreak', 2008, "Say You Will|Heartless|Amazing|Love Lockdown|Paranoid|RoboCop|Street Lights|Coldest Winter"), ('My Beautiful Dark Twisted Fantasy', 2010, "Dark Fantasy|Gorgeous|Power|All of the Lights|Monster|So Appalled|Devil in a New Dress|Runaway|Hell of a Life|Lost in the World"), ('Watch the Throne', 2011, "No Church in the Wild|Lift Off|Niggas in Paris|Otis|Gotta Have It|New Day|Welcome to the Jungle|Who Gon Stop Me|H•A•M"), ('Cruel Summer', 2012, "Clique|Mercy|Cold|Don't Like.1"), ('Yeezus', 2013, "On Sight|Black Skinhead|I Am a God|New Slaves|Hold My Liquor|I'm in It|Blood on the Leaves|Guilt Trip|Send It Up|Bound 2"), ('The Life of Pablo', 2016, "Ultralight Beam|Father Stretch My Hands Pt. 1|Pt. 2|Famous|Feedback|Highlights|Freestyle 4|I Love Kanye|Waves|FML|Wolves|30 Hours|No More Parties in LA|Facts (Charlie Heat Version)|Fade|Saint Pablo"), ('ye', 2018, "I Thought About Killing You|Yikes|Ghost Town"), ('Kids See Ghosts', 2018, "Feel the Love|Reborn"), ('Jesus Is King', 2019, "Every Hour|Selah|Follow God|Closed on Sunday|Use This Gospel"), ('Donda', 2021, "Jail|Off the Grid|Hurricane|Praise God|Believe What I Say|Moon|Come to Life"), ('Vultures 1', 2024, "Carnival|Burn|Back to Me|Talking|Everybody"), ('Bully', 2026, "King|This a Must|Father|All the Love|Highs and Lows|Beauty and the Beast|I Can't Wait|Punch Drunk|White Lines|Bully|Last Breath"), ('Singles and features', None, "Run This Town|American Boy|All Day|Only One|FourFiveSeconds")]
album = {t: (a, y) for a, y, l in A for t in l.split('|')}
FEEL = {'Only One', 'Hey Mama', 'Street Lights', 'Coldest Winter', 'Say You Will', 'I Love Kanye'}
songs, beats = [], {}
for t, y in yt.items():
    o = dict(t=t, show=t.replace('Niggas', 'N****s')); a = album.get(t); o['album'], o['year'] = a or (None, None); b = ab.get(t); L = (y or {}).get('real') or (y or {}).get('len')
    if y: o['yt'] = y['yt']; o['len'] = round(L, 1)
    if b and L:
        v = b['beats']; n = [v[i + 1] - v[i] for i in range(len(v) - 1)]; med = sorted(n)[len(n) // 2]; bpm = 60 / med;
        if bpm > 134: v = v[::2]; bpm /= 2
        err = abs(b['len'] - L); o['bpm'] = round(bpm, 1)
        if err < 2.6: beats[t] = [round(x * 100) for x in v]; o['beat'] = 1 if err < 1.05 else 2
    elif old.get(t) and abs((old[t].get('len') or 0) - (L or 0)) < 8 and old[t].get('bpm'):
        q = old[t]['bpm']; o['bpm'] = round(q / 2 if q > 134 else q, 1)
    songs.append(o)
K = {s['t'] for s in songs}
SETS = [('saint-pablo', 'Saint Pablo Tour', "Father Stretch My Hands Pt. 1|Pt. 2|Famous|Facts (Charlie Heat Version)|Mercy|Don't Like.1|All Day|Black Skinhead|Niggas in Paris|Can't Tell Me Nothing|Power|Blood on the Leaves|Freestyle 4|Jesus Walks|Flashing Lights|Highlights|Feedback|Wolves|Heartless|Runaway|Only One|I Love Kanye|Waves|All of the Lights|Good Life|Stronger|Touch the Sky|Fade|Ultralight Beam"),
 ('yeezus', 'The Yeezus Tour', "On Sight|New Slaves|Send It Up|Mercy|Power|Cold|Don't Like.1|Clique|Black Skinhead|I Am a God|Can't Tell Me Nothing|Coldest Winter|Hold My Liquor|I'm in It|Guilt Trip|Heartless|Blood on the Leaves|Lost in the World|Runaway|Stronger|Through the Wire|Jesus Walks|Diamonds from Sierra Leone|Flashing Lights|All of the Lights|Good Life|Bound 2"),
 ('watch-the-throne', 'Watch the Throne Tour', "H•A•M|Who Gon Stop Me|Otis|Welcome to the Jungle|Gotta Have It|Can't Tell Me Nothing|All Falls Down|Flashing Lights|Jesus Walks|Diamonds from Sierra Leone|Run This Town|Monster|Power|New Day|Runaway|Heartless|Stronger|Good Life|Touch the Sky|All of the Lights|Gold Digger|No Church in the Wild|Lift Off|Niggas in Paris"),
 ('glow-in-the-dark', 'Glow in the Dark Tour', "Good Morning|I Wonder|Heard 'Em Say|Through the Wire|Champion|Get Em High|Diamonds from Sierra Leone|Can't Tell Me Nothing|Flashing Lights|Spaceship|All Falls Down|Gold Digger|Good Life|Jesus Walks|Hey Mama|Stronger|Homecoming|Touch the Sky"),
 ('touch-the-sky', 'Touch the Sky Tour', "Touch the Sky|Late|Drive Slow|Spaceship|Get Em High|All Falls Down|Through the Wire|Gold Digger|Jesus Walks|We Major"),
 ('globe-2026', 'Ye Live Concert Tour', "King|Father Stretch My Hands Pt. 1|Can't Tell Me Nothing|Niggas in Paris|Mercy|Praise God|Black Skinhead|On Sight|Blood on the Leaves|Carnival|Power|Bound 2|Fade|Say You Will|Heartless|All the Love|Highs and Lows|Beauty and the Beast|I Can't Wait|Father|Everybody|Famous|American Boy|Jesus Walks|All Falls Down|Through the Wire|Gold Digger|Touch the Sky|Good Life|Homecoming|All of the Lights|Flashing Lights|Stronger|Ghost Town|Moon|Runaway|Hey Mama")]
sets = []
for i, n, l in SETS:
    l = l.split('|'); bad = [x for x in l if x not in K]; assert not bad, (n, bad); sets.append(dict(stage=i, name=n, songs=l))
order = {t: i for i, t in enumerate(x for _, _, l in A for x in l.split('|'))}; songs.sort(key=lambda s: order.get(s['t'], 999)); print('no album:', [s['t'] for s in songs if not s['album']])
json.dump(dict(songs=songs, sets=sets), open('public/songs.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); json.dump(beats, open('public/beats.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(songs), 'songs', sum('yt' in s for s in songs), 'with official uploads', sum(s.get('beat') == 1 for s in songs), 'with matched beats', sum(s.get('beat') == 2 for s in songs), 'loosely', sum('bpm' in s for s in songs), 'with a tempo')
