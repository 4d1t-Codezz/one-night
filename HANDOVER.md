# One Night hand-over (2026-12-17)
Start with README.md. Public repo and play link (https://4d1t-codezz.github.io/one-night/); every push to main redeploys both. Focus since 2026-12-17: one show only, Houston, Halloween 2026, in first person. The old note lanes, scoring, show picker and planner were removed (last in commit 3799676). Their data (data/shows.json, data/stages.json) and the other stages (src/show/sets.js) are still here for later.

## Checked in a muted headless browser, finished build, 1440x860
Front screen, options, opening, ten songs, effects by key, all cameras, ending, backstage, drive, arrival, club. About 165 frames a second on this PC in the show, drive and club. Phone size 390x844: each screen looked at. 36 tests pass.
The real-night recording was seen playing in step with the game in the in-app browser for the first minute only.

## Dancing and the view through his eyes (rebuilt 2026-12-17)
- `src/show/dancer.js` makes every move from the beat: planted feet, springs for hands and body, six hand shapes (`public/hands.bin`, from `tools/people/hands.py`). Moves are in LEFT, RIGHT, BODY, PHRASES; SEEN and SEENR shift the hands so they show in first person.
- Beats of the live recording: `public/live.json`, made by `tools/find_live_beats.py` from bass and treble strength noted while the recording played (no sound kept). Songs it was not sure about are left out and use the known or a guessed tempo.
- 41 of 49 songs have real beats. Doubtful ones (Carnival, Father, Come to Life, Runaway, Ghost Town, Bound 2, Legacy, Moon) are left out. `python tools/check_beats.py raw/live/r*.txt` shows how well the marks sit on the recording; the raw readings are only on this PC.
- Check movement with `python tools/smooth.py` (foot slide, knee bend, turning and hand speed) and `tools/strip.py` (picture strips).
- Bad cloth shading near the camera came from mixing world-space and camera-space normals: keep `-vViewPosition` in the bump code.

## Traps
- YouTube stops or will not skip far in the headless browser (error 5, or it loads forever). Far jumps were checked to work in the in-app browser. Use a stand-in clock: replace app.tube before app.perform().
- The lyrics box needs the finished build on 5204. Genius refuses the headless browser.
- In tools/play.py add `x1` for true phone pictures.

## Not checked
A whole show from start to finish in real time, real speakers, a real mic, a real phone, a gamepad, Spotify playback.

## Ideas next
More looks per song (data in tools/build_houston.py), more of his real steps, real Houston roads.
