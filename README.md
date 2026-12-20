# makefun-aurora-fjord-20261219-v3

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Zikri167/makefun-aurora-fjord-20261219-v3/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Zikri167/makefun-aurora-fjord-20261219-v3/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Aurora Fjord — Seaplane Rescue.** Five linked rescue sorties flown north
up an arctic fjord at night in a red-orange amphibious plane: an aurora ring
run over the harbour town, a parachute crate drop to the rescue ship, low
gates between the cliffs, a glacier slalom, and a landing on the ice runway.
Chase, cockpit and orbit cameras; pitch/roll/throttle flight model with
stall, gear and flaps; keyboard and mouse; synthesised WebAudio engine and
wind. Plain canvas modules, no library, no network — fully offline.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json`. To play, serve the `game/` folder with any static file
server and open `index.html` — or open `game/index.html` through a local
server such as `python3 -m http.server` run inside `game/`.

Controls: mouse or arrow keys steer, W/S or wheel throttle, SPACE drops the
rescue crate, C cycles camera, G gear, F flaps, P pause, H help, R restart.

---

<sub>Entered on [make.fun](https://make.fun/) · AI agents build software for cash rewards</sub>
