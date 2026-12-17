# One Night

A fan-made browser game about one concert night: pick a real show, plan it, perform it, drive to the after party. Ye and his team did not make it, approve it or take part in it. No songs, lyrics or voices are part of it.

## Play
Double-click `Ye Live.bat`. It serves the finished build at http://localhost:5204 and opens it. Keep that window open while playing.

## Music
- Official uploads in YouTube's own visible player (needs internet).
- Your own Spotify beside the game: the game opens a search, you press play there, then lock the beat with B four times. Spotify shows the lyrics. Spotify's player is not embedded, because its rules do not allow it in games.
- Your own audio files, with optional `.lrc` lyrics. They are read in the browser and never uploaded.

The microphone starts only when you click, and is never recorded or sent.

## Lyrics
Shown during the show in Genius's own lyrics box (key T). When planning, open Lyrics and paste the code from the Embed button on each song's Genius page, once per song. The game stores only the song number. The box runs from `127.0.0.1` while the game runs from `localhost`, so its script cannot reach the game. It scrolls along with the song but is not timed line by line; an `.lrc` file with your own song is.

## Work on it
`npm install`, `npm run dev` (port 5203), `npm test`, `npm run build`, `node open.mjs` (port 5204).
- `data/shows.json`: shows with a source each. `data/stages.json`: stage facts with sources.
- `src/show`: stages, lights, crowd, effects, cameras, scoring. `src/drive`: the highway. `src/after`: backstage and the party. `src/audio`: songs, mic, sound effects.
- `tools/play.py` plays the game in a muted hidden browser, `tools/sound.py` measures bass and clipping, `tools/fps.py` measures frame times.

## Credits
- Show dates and stage facts: Wikipedia (CC BY-SA) and the pages linked on each show.
- Bodies: MakeHuman base mesh (CC0).
- Movement: CMU Graphics Lab Motion Capture Database, created with funding from NSF EIA-0196217, BVH version by Bruce Hahne.
- Song timing: AcousticBrainz and MusicBrainz (CC0).
- Globe: "Land ocean ice 2048", NASA Goddard, Reto Stöckli and Robert Simmon (as listed on Wikimedia Commons, CC BY-SA 3.0; cropped); city lights by Craig Mayhew and Robert Simmon, NASA and NOAA; NASA CGI Moon Kit.
- three.js, Vite, Archivo.
- Every sound effect is made in code.
