# kestrel-ridge-flight

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Capybaraooz/kestrel-ridge-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Capybaraooz/kestrel-ridge-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Kestrel Ridge — Canyon Flight.** An original browser flight game: thread gold rings down a procedural river valley in a cream-and-crimson taildragger, drop a cargo crate on a meadow target, manage fuel and stall speed, then grease the landing on runway 36. Three sorties (dawn ring run, noon canyon courier, dusk approach), chase and cockpit cameras, a full instrument panel with compass, airspeed and altitude tapes, attitude indicator, throttle and fuel gauges, and synthesised engine, wind and chime audio. No libraries, no network requests — plain canvas and ES modules under `game/`.

Controls: arrow keys or WASD pitch and bank (stick-style: up pushes the nose down), Shift/Ctrl throttle, mouse drag to steer, F flaps, G gear, X drop crate, C camera, 1/2/3 choose sortie, R restart, P pause, M mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=n97w7v5p&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
