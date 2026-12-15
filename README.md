# MIRRORFALL: 12 Paintings, 180 Differences, 36 Secrets

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/sunnywren57/mirrorfall/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/sunnywren57/mirrorfall/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

A spot-the-difference gallery game for the desktop browser. Twelve painterly
twin paintings hang side by side; fifteen things quietly changed in each twin,
three of them golden secrets. Ring every difference on either panel before the
clock runs out.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080/
```

- Click or tap either painting to ring a difference.
- Arrow keys move a crosshair, Enter marks the spot.
- `H` hint lens, `Z` magnifier, `P` pause, `R` restart, `M` mute.

Modes: the 12-painting gallery campaign with star ratings, a daily painting
seeded by the date, and an endless remix that tightens the clock each round.
Wrong taps cost a heart and five seconds; streaks multiply the score, and the
found counter, the centre medallion and the fifteen pips always agree on how
many differences remain. Every difference is a real, measured change — a moon
that thins to a crescent, a roof cat that slips away, a clock that tells a
different hour — and its ring lands centred on both twins.

## Source layout

- `game/src/paintings.js` — the 12 paintings and their 15 measured differences each.
- `game/src/painter.js` — the twin-painting renderer; only the measured variants differ.
- `game/src/characters.js` — the monster cast (Kipra, Brumbok, Seluna, Pipit, Nokta, Tumbara), original 3D-animated plates mid-action in every scene.
- `game/src/objects.js` — living floating monster creatures: door-beast, key-fish, moon-teacup monster, stair-beast, crystal golem, jellyfish carrier.
- `game/assets/` — generated original monster plates (local PNGs, magenta-keyed).
- `game/src/main.js` — game state, HUD, counter, hint lens, magnifier, map.
- `game/src/audio.js` — tiny WebAudio synth, no audio files.
- `main.ts` — hand-in program: copies `game/` and `screenshots/` out and writes the dossier.
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged.

No network requests, no build step, no dependencies. MIT licensed.
