# The Houston show, 31 October 2026, song by song. Times are seconds into the fan recording named in SRC; looks were read off that recording by eye at sampled moments, so they are close, not exact.
import json
SRC = dict(order='https://www.jambase.com/show/kanye-west-nrg-stadium-20261031', times='https://www.youtube.com/watch?v=fQVQOwarAww', above='https://www.youtube.com/watch?v=ak7Y9bANya0', fabric='https://www.theaureview.com/music/kanye-west-jakarta-2026-concert-review/', guests='https://www.complex.com/music/a/treyalston/ye-playboi-carti-north-west-houston-concert', party='https://events.extrachill.com/events/ye-concert-afterparty')
# globe: earth moon mono night dark | beams: none cone rods cage spokes fan skirt cross bars up | drum: 1 when the round screen hangs above | looks are [share of the song 0..1, globe, beams, tint, smoke 0..1]
R = '''0:00|Dark Fantasy|0|0 dark none white .5;.6 dark none white .8
0:40|Waves|0|0 earth none blue .8;.3 earth cone white .3;.85 earth rods white .2
2:07|Father Stretch My Hands Pt. 1|0|0 earth none blue .6;.45 earth cone warm .4;.9 earth none blue .2
4:28|Can't Tell Me Nothing|0|0 earth up warm 1;.5 earth none warm .8
7:33|Niggas in Paris|0|0 mono none white .3;.10 mono cross white .4;.16 mono none white .3;.5 mono cross white .4;.6 mono none white .3
10:17|Mercy|0|0 mono none white .2;.6 mono skirt white .3
12:08|Praise God|0|0 mono none white .2;.6 mono cage white .2;.8 mono spokes white .2
13:27|Black Skinhead|0|0 mono up white .6;.6 mono none white .3
16:41|On Sight|0|0 dark cross white .9;.3 dark none white .2
19:17|All Day|0|0 dark none white .2;.3 dark spokes white .2
20:16|New Slaves|0|0 dark none white .2;.8 dark cage white .2
21:33|Blood on the Leaves|0|0 dark none red .2;.5 dark up red .7;.85 dark up white .4
24:34|Power|0|0 dark cage white .3;.3 earth rods blue .3;.8 earth rods blue .2
28:06|Bound 2|0|0 earth cage blue .2
31:25|Fade|0|0 earth none blue .2;.4 mono skirt white .3
33:16|Carnival|1|0 dark none white .2;.35 dark up red .8;.8 dark cone red .6
38:39|Off the Grid|1|0 dark none white .2;.4 mono spokes white .4
40:25|Sky|1|0 mono none white .6
43:41|Timeless|1|0 mono none white .3;.6 mono none white .7
45:55|Evil Jordan|1|0 mono none white .3;.6 mono rods white .4
47:55|Fein|1|0 mono none white .4;.5 mono spokes white .3
51:26|Love Lockdown|1|0 mono none white .2;.4 mono up warm .4
54:07|Say You Will|1|0 dark none white .2;.6 dark none blue .4
57:23|Heartless|1|0 dark none white .2;.4 moon up blue .4
1:02:43|All the Love|1|0 dark none white .2;.4 earth none blue .4
1:06:39|I Can't Wait|1|0 earth none blue .2;.6 earth skirt white .6
1:09:03|Highs and Lows|1|0 earth none blue .2
1:09:36|King|1|0 earth none blue .2
1:11:13|Father|1|0 dark up white 1;.4 moon none white .3
1:13:09|Legacy|1|0 dark none white .2;.35 mono rods white .4
1:18:59|Talking|1|0 mono fan white .4
1:20:24|Everybody|1|0 dark none white .2;.4 dark up white 1
1:22:48|Famous|1|0 earth up warm 1;.7 earth up warm .7
1:25:31|Run This Town|1|0 earth none warm .4;.5 earth skirt blue .3
1:27:50|American Boy|1|0 earth none blue .2
1:30:29|Jesus Walks|1|0 dark none white .2;.5 earth rods violet .3
1:32:35|All Falls Down|1|0 dark bars white .2;.5 dark up white 1
1:34:46|Through the Wire|0|0 dark up blue .9;.6 earth up warm .6
1:36:38|Gold Digger|0|0 earth none white .2;.6 earth up white .5
1:39:25|Touch the Sky|0|0 earth up white 1;.5 earth cone white .7
1:41:05|Good Life|0|0 earth none warm .2;.6 earth cone warm .3
1:43:16|Homecoming|0|0 earth none white .1;.6 earth skirt white .3
1:46:08|All of the Lights|0|0 dark none white .2;.4 earth cross violet .5
1:49:36|Flashing Lights|0|0 night none white .1;.3 night cross violet .5
1:53:29|Stronger|0|0 dark none white .2;.2 dark bars warm .3;.45 moon cage warm .2;.65 moon spokes warm .2;.9 moon none white .2
2:00:24|Ghost Town|0|0 dark none white .2;.1 earth cage warm .4;.3 earth cross white .7;.6 earth up warm .9
2:07:03|Come to Life|0|0 earth none blue .1;.3 earth cage blue .2;.7 dark fan white .3
2:12:03|Moon|1|0 dark fan white .3;.5 dark rods white .4
2:14:26|Runaway|1|0 dark none warm .2;.2 earth skirt white .3;.8 earth skirt white .6;.96 dark up white 1'''
sec = lambda s: sum(int(x) * 60 ** i for i, x in enumerate(reversed(s.split(':'))))
out = []
for l in R.split('\n'):
    t, n, d, k = l.split('|'); out.append(dict(at=sec(t), t=n, drum=int(d), looks=[[float(q[0]), *q[1:4], float(q[4])] for q in (x.split() for x in k.split(';'))]))
for i, s in enumerate(out): s['sec'] = (out[i + 1]['at'] if i + 1 < len(out) else 8501) - s['at']
J = dict(id='houston-2026-10-31', src=SRC, songs=out,
  guests={'Carnival': 'Playboi Carti', 'Off the Grid': 'Playboi Carti', 'Sky': 'Playboi Carti', 'Timeless': 'Playboi Carti', 'Evil Jordan': 'Playboi Carti', 'Fein': 'Playboi Carti', 'Legacy': 'North West', 'Talking': 'North West'},
  opening=dict(sink=24, flash=40, earth=43, note='Curtain starts sinking at 24 s, white flashes at about 40 s, Earth appears at about 43 s.'),
  seen=['A round white curtain hides the dome until the opening.', 'He is already on top when it sinks, in white with dark boots.', 'The dome is plain grey cloth with a ring of small dark dots near the top when nothing is projected.', 'A black floor ring with lights circles the dome, then the crowd.', 'A round light rig hangs above.', 'During Runaway he plays a drum machine on a stand.'],
  unsure=['Two songs on the JamBase list, Cold and Main Role, have no clear time in the recording.', 'How he reaches the top is hidden by the curtain.', 'No source says he went to the official after party at NOTO.'])
json.dump(J, open('data/houston.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1); print(len(out), 'songs')
k = {s['t'] for s in json.load(open('public/songs.json', encoding='utf8'))['songs']}; print('not in song list:', [s['t'] for s in out if s['t'] not in k])
