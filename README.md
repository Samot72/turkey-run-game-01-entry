[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Samot72/turkey-run-game-01-entry/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Samot72/turkey-run-game-01-entry/reward.svg)](https://make.fun/c/turkey-run-game-01)

# Gobble Dash — The Great Turkey Run

Thanksgiving is coming. Farmer Barnaby has the oven on and the carving
knife out, and Gus the turkey is NOT going to be dinner. Run **1,500
metres** from the farmyard, through the barn, across the kitchen, and burst
through the forest gate — while the farmer chases you every step of the way.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) or open `game/index.html` in desktop Chrome. No
network requests, no libraries — plain Canvas 2D and WebAudio, all in code.

| Input | Action |
| --- | --- |
| Space / ↑ / W / click | Jump (twice in the air) |
| ↓ / S | Slide — duck under beams, dive into haystacks to hide |
| ← / → | Ease off / push the pace |
| P / Esc | Pause |
| M | Sound on / off |
| Space / click on a menu | Start / run again |

## Features

- **A chase, not a stroll** — the farmer closes in every second. Corn
  stretches your lead, hits and knives cost it, and at zero lead you are
  caught. The gap bar in the HUD is the whole game.
- **Three stages that get meaner** — Farmyard fences and hay bales, barn
  beams you must slide under, then the kitchen: glowing ovens to clear and
  carving knives that drop from the sky with a shadow warning.
- **Hide and shield** — slide into a haystack to vanish for a few seconds
  while the farmer loses you; golden feathers give a 5-second shield.
- **Full game loop** — title screen with a ghost turkey playing behind it,
  a live HUD (score, distance, lives, stage, farmer gap, progress to the
  forest), caught and escaped end screens, best score kept between visits.
- **Synthesised sound** — gobbles, coin chimes, knife whistles, thuds and
  an escape fanfare (WebAudio, no audio files).
- **Deterministic screenshots** — `?shot=title|run|danger|end&seed=N` stages
  each scene from the real rules (see `shots.json`); the same seed always
  gives the same frame.

## Layout

- `game/index.html` — the page; `game/src/` — the game, one job per file:
  `config.js` (tuning + palette), `random.js` (seeded RNG), `world.js`
  (turkey physics, farmer chase, obstacles, pickups, stages), `render.js`
  (farm, kitchen, turkey, farmer, HUD, menus), `input.js` (keyboard +
  mouse), `audio.js` (WebAudio synth), `shots.js` (screenshot staging),
  `main.js` (boot + loop).
- `main.ts` — hands the game in (copies `game/` + `screenshots/` and
  writes `dossier.json` with the vendored make.fun library).
- `screenshots/` — four real renders of the game's own code: title, run,
  near-miss in the kitchen, caught end screen.
- `vendor/makefun-game.ts` — copied from the competition kit, unchanged.

## License

MIT — see `LICENSE`.
