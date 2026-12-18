# One Night hand-over (2026-12-17)
Start with README.md. Public repo and play link (https://4d1t-codezz.github.io/one-night/); every push to main redeploys both. Focus since 2026-12-17: one show only, Houston, Halloween 2026, in first person. The old note lanes, scoring, show picker and planner were removed (last in commit 3799676). Their data (data/shows.json, data/stages.json) and the other stages (src/show/sets.js) are still here for later.

## Checked in a muted headless browser, finished build, 1440x860
Front screen, options, opening, ten songs, effects by key, all cameras, ending, backstage, drive, arrival, club. About 165 frames a second on this PC in the show, drive and club. Phone size 390x844: each screen looked at. 43 tests pass.
The real-night recording was seen playing in step with the game in the in-app browser for the first minute only.

## Dancing and the view through his eyes (rebuilt 2026-12-17)
- `src/show/dancer.js` makes every move from the beat: planted feet, springs for hands and body, six hand shapes (`public/hands.bin`, from `tools/people/hands.py`). Moves are in LEFT, RIGHT, BODY, PHRASES; SEEN and SEENR shift the hands so they show in first person.
- Beats of the live recording: `public/live.json`, made by `tools/load_four.py raw/live/four/*.txt` then `tools/find_live_beats.py`, from the strength of four ranges of sound noted while the recording played at 4x (no sound kept; readings are only on this PC). Per song: `bpm`, `a` = [second, beat] marks, `f` = first bar, `l` = how hard each bar hits (0 to 9), `x` = beats where a drop lands. Multiples of 4 are the first beat of a bar (kick on 1, snare on 2 and 4).
- All 49 songs have beats. The earlier map (two ranges, one fixed tempo per song) had 10 tempos wrong and Blood on the Leaves half a beat off. Legacy and Good Life change speed inside the song. Which beat starts the bar is least certain in Ghost Town, Fein, I Can't Wait, American Boy and Runaway.
- Timing checks: `check_beats.py` (map against the recording), `onbeat.py` (each body part against the beat), `drops.py` (landing on every drop), `clock.py` (game clock against YouTube's player). In dancer.js, LEAD is how early each part starts so that it arrives on the beat; `drop()` in night.js starts the jump 0.73 s before a drop.
- Check movement with `python tools/smooth.py` (foot slide, knee bend, turning and hand speed) and `tools/strip.py` (picture strips).
- Bad cloth shading near the camera came from mixing world-space and camera-space normals: keep `-vViewPosition` in the bump code.

## Effects and lights (2026-12-17)
- No button waits. `act()` in night.js fires on every press; `wait` in ACTS now only limits how often a press lifts the crowd, and `hold` marks the ones that keep going while held (flames, smoke, strobe, blinders). The old lock on effects during the opening is gone, except for sing, jump and dance.
- Made to start at once: smoke jets leave fast and fade in within 0.05 s, half the fireworks are air bursts with no climb, the strobe starts on a flash, blackout is quicker. Smoke also thickens the haze for about 20 s (`puff` in world.js), so beams show more.
- Lamps in houston.js: each has a target, turns toward it, and has its own dimmer. `MOVE`, `FLASH` and `autoFx` in lights.js say how they swing and flash; left alone the show picks by how hard the bar hits. `S.ctl`, `S.blind`, `S.bump`, `S.duck`, `S.crowd` are what night.js sets. `S.spill` is the beam colour that world.js adds to the crowd and the air.
- Drops: beams duck for the last second, then the flash, the blinders and (on the biggest) the jets land on the drop. Before this the flash came 0.73 s early, at take-off.
- The light desk is `lightdesk.js` (Tab). The player's picks live in `night.man` and `night.lev` until `back()`. Do not name its open state `.desk` in CSS: that class belongs to the after party.
- `python tools/lights.py` checks all of it on the test clock. Run it after touching effects or lights.

## Traps
- YouTube stops or will not skip far in the headless browser (error 5, or it loads forever). Far jumps were checked to work in the in-app browser. Use a stand-in clock: replace app.tube before app.perform().
- The lyrics box needs the finished build on 5204. Genius refuses the headless browser.
- In tools/play.py add `x1` for true phone pictures.

## Not checked
A whole show from start to finish in real time, real speakers, a real mic, a real phone, a gamepad, Spotify playback.

## Ideas next
More looks per song (data in tools/build_houston.py), more of his real steps, real Houston roads.
