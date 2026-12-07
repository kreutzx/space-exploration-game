[![bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/kreutzx/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/kreutzx/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starward Atlas — Deep Chart Edition

An original 2D space exploration game with **two modes in one sector**: fly the survey ship
**Wayfinder** across a 3,400 × 2,200 star map, then **land and drive a rover** on the worlds
you find. Sector Kestrel holds **16 procedurally placed worlds in 10 biomes** (verdant, dune,
ocean, ice, ember, gas giant, relic, crystal, storm and spore worlds — banded, ringed and
mooned, each with its own surface palette), **3 scannable anomalies** (a Derelict Ark, an
Ancient Gate, a Signal Rift), the star **Kestrel Prime**, **Comet Vesper** on its long
crossing, drifting asteroid fields, layered nebulae, and one home port, **Port Serein**.

**Mission:** catalogue **10 discoveries** before your fuel or hull runs out.

## What you do

- **Fly** — **W / ↑** thrust (momentum is real), **A / D** turn, **S / ↓ / Space** brake,
  or **click the map** to draw an autopilot route line to a waypoint
- **Scan (E, 3 fuel)** — the scanner sweep paints the nearest world or anomaly inside the
  ring: type, sample and story are revealed, and the **star-chart strip** in the HUD fills in
- **Land (F, 2 fuel)** — every scanned world is walkable: the Wayfinder sets down and a
  six-wheel **rover** deploys. Drive with **A / D**, gather all **3 sample sites** (they are
  the data cores), time your crossings between **vent eruptions** that scorch the rover,
  then **F** to lift off
- **Upgrade at Port Serein (1 / 2 / 3)** — spend data cores on bigger fuel tanks, a deeper
  scanner, a thriftier ion engine
- **Navigate** — a live **sector-chart minimap** (bottom-left) tracks every world, anomaly
  and your camera frame; a generated **synth soundtrack of bleeps** (WebAudio, no audio
  files) scores scans, samples, impacts and victories — **M** mutes it

## Resources & decisions

- **Fuel** is the headline resource figure: thrust, scans and landings all burn it, and route
  choice is the game. Gas giants can be scooped for +26 fuel.
- **Hull** drops 9% per asteroid impact and 4% per vent burst; cores from landings and
  anomalies buy upgrades back at base.
- Relic worlds pay the most cores but sit in rough neighbourhoods; anomalies pay without a
  landing but sit far from the port. Safe nearby worlds pay less.
- The **Captain's Log** records every scan, landing, sample, impact and upgrade — your
  discoveries are the score and the story.

Win by reaching 10 discoveries ("Atlas Complete"); lose by breaching the hull or drifting dry.

## Run it

Static files, no build step, no network requests:

```
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static HTTP server and open `game/index.html` in desktop Chrome.
Screenshot scenes used for `screenshots/` are listed in `shots.json` (`?shot=start|play|land|end`)
and are staged by the game's own rules — real scans, real landings, real rover drives.

## Hand-in

`node main.ts` (Node 22) validates the hand-in, copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` via the vendored `vendor/makefun-game.ts`.
