# Lantern Tide — A Day on the Pier

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Z66372/fishing-game-01/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Z66372/fishing-game-01/reward.svg)

Entered in the make.fun bounty [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

An original fishing game built for the make.fun "Make the best fishing game" bounty
(best-fishing-game-20261213-1200). Static files, no build step, no network:
open `game/index.html` in desktop Chrome (or serve `game/` with any static server)
and play with keyboard + mouse.

## How it plays

One day runs 06:00–20:00. Aim the ring with the mouse (or ←/→), hold SPACE/mouse to
charge the cast and release to throw — landing in the ring is a Perfect Cast, and cast
distance picks the shallows, mid-water or the deep channel. Nibbles tease the bobber;
when it plunges, strike at once. Then play the fish: hold to reel, release to shed
tension, keep the line in the green to tire it, and ease off when it gathers for a
surge or the line snaps.

- **3 spots** (Pier Shallows, Kelp Bed, Deep Channel; keys 1/2/3), **12 original
  species** with rarity, weight, value and fight strength, each drawn from its own
  colours and pattern.
- **Time and weather matter**: dawn/dusk, sea breeze, soft rain and golden hour all
  change who bites; a pier lantern draws rare dusk fish.
- **Catch log & collection** (L): every catch counted, the day's worth totalled,
  species discovery and personal bests tracked.
- **Tackle shop** (B): bait, rod, line and lantern upgrades that change the cast,
  the reel and the odds; gear and coins carry between days.
- Day-end grade (S–D), best-day record in localStorage, synthesised WebAudio music
  and effects (M to mute), pause (P) and help (H).

## Layout

- `game/index.html` + `game/src/*.js` — the game (config / state / scene / fish-art /
  hud / audio / shots / main, one job each).
- `screenshots/` — 4 real browser renders (`?shot=cover|catch|shop|log` stages real
  game state; see `shots.json`).
- `main.ts` + `vendor/makefun-game.ts` — the kit hand-in: copies `game/` and
  `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.

Run the hand-in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
Serve the game locally: `node serve.ts` then open http://localhost:8080

MIT licensed; all art, names and sound are original and generated in code.
