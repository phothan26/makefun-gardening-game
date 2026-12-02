# THISTLEDOWN — A Year in the Walled Garden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/phothan26/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/phothan26/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A 2D top-down gardening game for the [make.fun gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). You are Ilsa, keeper of a small walled garden at the foot of the Thistledown hills. Tend it through one full year — four seasons, five days each, twenty days — and finish with the richest harvest and the prettiest garden.

Everything is drawn with canvas vector shapes and soft gradients (no image assets, no network, no libraries): rounded soil mounds, soft leaf shapes, gentle shadows, warm light. All sounds are tiny WebAudio synth blips written in code.

## How to play

- **Till** soil with the trowel, **sow** seeds, **water** every day — a plot only grows overnight if its soil was moist that day.
- **Pull weeds**, **shoo aphids and slugs**, and let the **bees** and **ladybirds** help you.
- **Harvest** ripe crops with the shears and **sell** the basket at the market stall.
- Six heirloom crops on different schedules: Blush radish, Golden chard, Midnight runner beans, Copper kuri squash, Ember tomato, Starlight corn. Only chard and radish grow in winter — plan your seasons.
- Rain waters the beds for free. Compost makes a crop grow a stage faster. Press **N** to sleep and see the night summary.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Walk Ilsa around the garden |
| Mouse | Point and click plots, tools, the well and the stall |
| 1 | Trowel |
| 2–4 | Cycle seed packets (or click a packet) |
| 5 | Watering can (refill at the well) |
| 6 | Shears (harvest ripe crops) |
| 7 | Compost |
| E | Interact — well, market stall, beehive |
| N | Sleep until morning |
| P | Pause |
| M | Mute |
| R | Restart after the harvest festival |
| Enter | Start |

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/` — the playable game (static files, no build step)
- `game/src/` — one module per job: `state.js` (crops, seasons, days), `render.js` (all drawing), `input.js` (controls and garden actions), `audio.js` (WebAudio synth), `shots.js` (screenshot staging), `rng.js` (seeded random)
- `screenshots/` — four real renders of the game (spring start, summer growth, autumn harvest, winter calendar)
- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to the output dir and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged

MIT licensed. Original game, art, names and sounds.
