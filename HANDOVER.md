# One Night hand-over (2026-12-17)
Start with README.md. Public repo and play link (https://4d1t-codezz.github.io/one-night/); every push to main redeploys both. Focus since 2026-12-17: one show only, Houston, Halloween 2026, in first person. The old note lanes, scoring, show picker and planner were removed (last in commit 3799676). Their data (data/shows.json, data/stages.json) and the other stages (src/show/sets.js) are still here for later.

## Checked in a muted headless browser, finished build, 1440x860
Front screen, options, opening, ten songs, effects by key, all cameras, ending, backstage, drive, arrival, club. About 165 frames a second on this PC in the show, drive and club. Phone size 390x844: each screen looked at. 35 tests pass.
The real-night recording was seen playing in step with the game in the in-app browser for the first minute only.

## Traps
- YouTube stops or will not skip around in the headless browser (error 5). Use a stand-in clock: replace app.tube before app.perform().
- The lyrics box needs the finished build on 5204. Genius refuses the headless browser.
- In tools/play.py add `x1` for true phone pictures.

## Not checked
A whole show from start to finish in real time, real speakers, a real mic, a real phone, a gamepad, Spotify playback.

## Ideas next
More looks per song (data in tools/build_houston.py), more of his real steps, real Houston roads.
