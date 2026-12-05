[![bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/kreutzx/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/kreutzx/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starward Atlas

An original 2D space exploration game. You pilot the survey ship **Wayfinder** across
Sector Kestrel — a 3,400 × 2,200 star map with **16 procedurally placed worlds** (verdant,
desert, ocean, ice, ember, gas giant, relic and crystal worlds), drifting asteroid fields,
nebulae, and one home port, **Port Serein**.

**Mission:** catalogue **10 discoveries** before your fuel or hull runs out.

## How to play

- **W / ↑** thrust (you drift — momentum is real), **A / D** turn, **S / ↓ / Space** brake
- **Click the map** to set an autopilot waypoint
- **E** — scan the nearest world inside the scanner ring (3 fuel): reveals its type, sample and story
- **F** — land on a scanned world inside the gold ring (2 fuel): collect its sample and data cores
- **1 / 2 / 3** at Port Serein — spend data cores on upgrades: bigger fuel tanks, a deeper
  scanner, a thriftier ion engine

## Resources & decisions

- **Fuel** is the headline resource figure: thrust, scans and landings all burn it, and route
  choice is the game. Gas giants can be scooped for +26 fuel.
- **Hull** drops 9% per asteroid impact; **data cores** from landings buy upgrades back at base.
- Relic worlds pay the most cores but sit in rough neighbourhoods; safe nearby worlds pay less.
- The **Captain's Log** panel records every scan, landing, impact and upgrade — your discoveries
  are the score and the story.

Win by reaching 10 discoveries ("Atlas Complete"); lose by breaching the hull or drifting dry.

## Run it

Static files, no build step, no network requests:

```
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static HTTP server and open `game/index.html` in desktop Chrome.
Screenshot scenes used for `screenshots/` are listed in `shots.json` (`?shot=start|play|land|end`).

## Hand-in

`node main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` via the vendored `vendor/makefun-game.ts`.
