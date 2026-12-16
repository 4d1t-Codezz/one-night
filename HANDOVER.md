# Ye Live hand-over (2026-12-16, stopped by usage limit)
Repo: this folder, branch main, local only. On-screen name is "One Night" because a real "Ye Live Concert Tour" exists.

## Works (seen in a muted headless browser at 1440x860)
Title -> 569-show list with sources -> planner -> walk-in -> first song with the official YouTube video, notes, effect buttons. 17 logic tests passed (beats, lyrics files, pitch, notes, scoring).

## Not built
- Backstage walk, highway drive, after party: src/after/*.js and src/drive/drive.js are empty placeholders. main.js leave() goes to the title until app.after is set.
- Only the Saint Pablo stage exists. Other dates play on it, and the list says so.
- open.mjs (port 5204), Ye Live.bat, README with credits, tests for show sources and for the drive.

## Built but not checked
Anything after the first seconds of song 1: breaks, finale, results, pause, mic, own files, each effect from its button, other walk-ins, phone size, sound chain (bass level and clipping not measured).

## Next steps
1. Beat lookup finished and public/*.json rebuilt from it. Songs without "beat":1 in public/songs.json still need tapping (B) or another source; pick default songs that have one.
2. Play a full show with tools/play.py (steps on stdin), then phone size 390x844 touch.
3. Offline sound render, then backstage, drive, party, launcher.
Dev server: npm run dev (5203). Use localhost, not 127.0.0.1.
