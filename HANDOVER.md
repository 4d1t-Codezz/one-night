# One Night hand-over (2026-12-16)
Repo: this folder, branch main, local only (no remote; do not push or publish without a yes). Start with README.md.

## Done and checked in a muted headless browser, finished build, 1440x860
Whole night: title, 569 shows, planner, walk-in, show, result, backstage, drive, party, summary. Four built stages (Saint Pablo, 2026 globe, Yeezus, Watch the Throne) = 166 dates. All 5 walk-ins, all 12 effects, own file plus .lrc, pause, mic with a fake input. About 165 frames a second everywhere on this PC. 30 tests pass.
Phone size 390x844 touch: every screen looked at. (In tools/play.py the YouTube box draws at a quarter size at 2x scale; pass `x1` for true pictures.)
Sound (tools/sound.py): no flat-topped samples, peak 0.95 with everything at once; the bass slider moves the low end of song files by about 4.5 dB.

## Not checked
Real singing into a mic, real speakers, a real phone, a gamepad, real Spotify playback.

## Not built
- 403 dates play on the Saint Pablo stage and say so. Next best stages by number of dates: Glow in the Dark (81), Touch the Sky (57), Vultures (14), Sunday Service (9).
- The bass slider cannot change YouTube or Spotify sound; it only sets the added beat rumble there.
- Genius lyrics box: built (src/data/genius.js, public/lyrics.html), seen working in the in-app browser with Mercy, computer and phone size. Only Mercy has a number; the player pastes the rest. Genius's terms forbid collecting with scripts and its robots file blocks bots, so do not fetch numbers from the site. Its official API with the user's own free key could fill them all in: not built, needs the user. Genius refuses the headless browser, so tools/play.py always shows the no-lyrics case. The box needs the finished build running on 5204, also when developing.
- Songs without "beat":1 in public/songs.json need four taps on B.
