# One Night: Houston, Halloween 2026

A fan-made 3D browser game. You are on top of the globe at Reliant Stadium on 31 October 2026, looking out of Ye's own eyes, for the show, the drive and the after.

**[Play it in your browser](https://4d1t-codezz.github.io/one-night/)**. Best on a computer with a good graphics card, in Chrome or Edge, with headphones.

[![The front screen](docs/home.jpg)](https://4d1t-codezz.github.io/one-night/)

Ye and his team did not make it, approve it or take part in it. No songs, lyrics or voices are stored in this project.

## The night

**The show.** You start inside the white curtain, on top of the dome, in the dark. It sinks, white fire goes off, and the Earth lights up under your feet. From there the night follows the real running order, all 49 songs or the best parts.

| | |
|---|---|
| ![The curtain sinking](docs/curtain.jpg) | ![From the upper deck](docs/rods.jpg) |
| The curtain goes down | The same moment from the upper deck |
| ![Crossing lasers](docs/lasers.jpg) | ![Runaway at the drum machine](docs/runaway.jpg) |
| All of the Lights | Runaway, at the drum machine |

Through his eyes you see his own hands and feet: the mic in his right hand, the left one pointing, waving and pumping, the knees giving on the beat. Everything he does sits on the beat of the real recording, in all 49 songs: feet, hands and nods land on it, new moves start with the bar, he dances bigger when the song gets bigger, and before a drop he gets low and then jumps so that he lands on it.

![Looking out over his own hand](docs/eyes.jpg)

**The drive.** Out through backstage, into the car, and up the highway from the driver's seat.

**The after.** A warehouse club in EaDo, on Halloween. Run the decks, run the lights, fire the confetti, dance.

| | |
|---|---|
| ![The drive](docs/drive.jpg) | ![The after party](docs/club.jpg) |

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer and a recent Chrome or Edge.

```
npm install
npm run build
node open.mjs
```

On Windows you can double-click `Ye Live.bat` after the first build. The game opens at http://localhost:5204.

**Warning:** flashing lights, strobes and loud bass. "Fewer flashing lights" is in Options.

## Controls

| Show | |
|---|---|
| Mouse | Look around (click the picture first, Esc gives the mouse back) |
| W A S D | Walk on the dome |
| E, Space, Q, F | Get them singing, jump, dance, phones up |
| 1 to 7 | Flames, fireworks, smoke, strobe, blackout, bass drop, crowd blinders. They fire the moment you press. Hold flames, smoke, strobe or blinders to keep them going |
| C | Camera: your eyes, behind you, in the crowd, upper deck, film |
| Tab | The light desk: beams, two colours, how the lamps move and flash, speed, the globe, lasers, your spotlight, brightness, beam width, haze, light on the crowd |
| B, V, R, X, G | Next beams, colour, movement, flashing, picture on the globe |
| [ ] and - = | Brightness down and up, beams narrower and wider |
| 8, 9, 0 | White flash, spotlight on you, give the lights back to the show |
| L, N | Song list, next song |
| T, M, H | Lyrics box, microphone, hide the buttons |

The show runs its own lights: beams swing and chase with the song, pull down just before a drop and hit on it. Anything you pick on the light desk stays yours until you hand it back. Leave the controls alone and he moves by himself, and the buttons fade out of the way. If the bobbing view bothers you, turn on "Steadier view when he dances" in Options. Touch and gamepad work too.

## Sound

- **The real night** (default): a fan's recording of this show, in YouTube's own visible player. The lights, the curtain and the globe follow its clock.
- **Studio songs**: the official uploads, also in YouTube's player.
- **Your Spotify**: the game opens a search in your own Spotify and you press play there. Spotify's player is not embedded, because its rules do not allow that in games.
- **Your own files**: read in the browser, never uploaded. Add an `.lrc` file for timed lyrics.

When you run it yourself, lyrics can show in Genius's own lyrics box, once you paste in a song's Embed code. The web copy leaves that out. The microphone only starts when you click, and nothing is recorded or sent.

## How true to the night is it?

Taken from sources:
- The running order and song times.
- The curtain, the cloth dome, the projectors in the stands, the light ring, the hanging round screen, his white clothes and dark boots, the drum machine in Runaway. These were read by eye from two fan recordings.
- The official after party was listed at NOTO, a converted warehouse with booths, a large video wall, ceiling smoke jets and confetti cannons.

Estimated or made up:
- Every size. They are worked out from how big he looks next to the dome.
- The lights between the moments that were looked at, and his exact steps. The moves are modelled on ones seen in the recordings, not copied step for step.
- How he got onto the dome, and how he left. The curtain hides it.
- The inside of the club, and that he went there at all. No source says he did.
- The performer has no face and is not a likeness. Party guests are invented. North West's songs are named, but she is not shown.

## How it is built

Three.js and Vite, with no game engine. A few parts worth a look:
- `src/show/houston.js`: the dome. The cloth is lit by four projectors, so he throws a real shadow in the Earth under him.
- `src/core/rig.js`: light beams worked out per pixel through haze.
- `src/show/lights.js` and `src/show/lightdesk.js`: how the lamps move and flash, and the desk the player runs them from. Lamps turn at the speed of real ones, blinders cool to orange, and smoke in the air makes every beam show more. `tools/lights.py` checks that each button shows in the next frame and that the flash lands on the drop.
- `src/show/dancer.js`: the dancing. Feet stay planted, legs and arms follow, and the camera rides on the same head.
- `tools/find_live_beats.py`: finds the beat, the bars, how hard each bar hits and the drops of each song in the recording, and follows songs that change speed. Only these times are kept, in `public/live.json`. `tools/check_beats.py`, `tools/onbeat.py` and `tools/drops.py` check the beats, the moves and the landings.
- `src/core/people.js`: more than 41,000 moving people in the stands.
- `src/show/script.js` and `data/houston.json`: the running order and what every light does when.
- `src/audio/engine.js`: every sound effect, made in code.

```
npm run dev    # port 5203
npm test
```

`tools/play.py` plays the game in a muted hidden browser and takes pictures.

## Credits

- Running order: [JamBase](https://www.jambase.com/show/kanye-west-nrg-stadium-20261031). Song times: the video description of [this recording](https://www.youtube.com/watch?v=fQVQOwarAww). View from above: [this one](https://www.youtube.com/watch?v=ak7Y9bANya0).
- The cloth dome: [The AU Review](https://www.theaureview.com/music/kanye-west-jakarta-2026-concert-review/). Guests: [Complex](https://www.complex.com/music/a/treyalston/ye-playboi-carti-north-west-houston-concert). After party listing: [Extra Chill](https://events.extrachill.com/events/ye-concert-afterparty). The club: [CultureMap Houston](https://houston.culturemap.com/news/entertainment/noto-houston-eado-nightclub).
- Other show facts in `data/`: Wikipedia (CC BY-SA) and the pages linked in each entry.
- Globe: NASA Blue Marble with clouds, NASA and NOAA city lights, NASA CGI Moon Kit (public domain).
- Bodies: [MakeHuman](https://static.makehumancommunity.org/) base mesh and hands (CC0).
- Movement: CMU Graphics Lab Motion Capture Database, created with funding from NSF EIA-0196217, BVH version by Bruce Hahne.
- Song timing: AcousticBrainz and MusicBrainz (CC0).
- three.js, Vite, Archivo.
