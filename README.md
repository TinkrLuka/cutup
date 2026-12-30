# Cutup, the native Mac game

A real Mac app: Godot 4.8 with Metal, and the driving in native Rust. No browser inside.

- `sim/` the driving rules, ported line by line from the browser game. Knows nothing about the engine.
- `bridge/` the thin C layer between the two (header file from Godot, MIT licence)
- `game/` the Godot project
- `tools/numbers.mjs` copies every driving number from the browser game
- `tools/record.mjs` + `replay` drive both versions with the same keys and compare every step
- `tools/hidden.sh` test runs with real graphics; a window shows up, so ask first
- `CAR_WORLD_CONTRACT.md` the rules shared with the car session

Build: `./build.sh`, or `./build.sh app` for `build/Cutup.app`.

Check that driving is unchanged:

    node tools/record.mjs ../cutup recordings && sim/target/release/replay recordings

Not in yet: 3D crash physics, other cars, police, sound, the town. A hard hit only bounces for now.

## Two builds
- `mac/build.sh` -> `build/mac/Cutup.app`: the whole game as it is today (code of the browser game in `browser/`, only the yellow tunnel, the highway and the rainbow road without arches) in a Mac window. `Cutup --check picture.png 5` tests it without a window.
- `build.sh app`: the new engine (Godot and Rust). Driving, crashes, traffic and road rage are moved over and checked against the browser game; roads, look and sound are next. It replaces the first one when it can do everything.

## This branch
- **Never merged into `main`.**
- Rules for all work: `CAR_WORLD_CONTRACT.md`. `SPLIT.md` is retired. Sources: `CREDITS.md`.
- A copy of the Godot project for safekeeping, not finished: picture speed, first start and the wet road are still being fixed. Godot 4.8.
- `game/roads/made` holds the finished road meshes. Builds and Godot's `.godot` folder are left out.
- `driving-baseline/` how the browser game drove at commit ef5d842: four setups, eleven tests each, every step, plus the program that recorded it.
