> # RETIRED, 30 December 2026
> This was the plan for moving the browser game over with three sessions. It is kept as history only. **Do not follow it.**
> [CAR_WORLD_CONTRACT.md](CAR_WORLD_CONTRACT.md) and the owner's decisions win over everything below:
> - **Look:** realistic. "Looking the SAME as today's game" no longer holds. Only the driving stays the same.
> - **Names:** real names and logos, with the invented set as a spare. "No real brands" no longer holds.
> - **Sessions:** two, World and Car. The third one (sound and screens) is closed. Who owns which folder is in the contract, part 1.
> - **Shaders:** the copied unshaded shaders are only a reference. New cars and roads use lit materials.
>
> Still useful below: how the scenes get their numbers (`show_state`, the lists, `flat`, `origin`). It describes the code as it is today.

# Three sessions, one game

Goal: the whole Cutup in Godot 4.8 + Rust, looking the SAME as today's game (`browser/` is its source, only three roads: yellow tunnel, highway, rainbow road without arches). More realism comes later. Move it over, do not redesign.

| who | branch | owns (nobody else edits these) |
|---|---|---|
| roads (main session) | `native` | `sim/`, `bridge/`, `game/main.tscn`, `game/project.godot`, `game/scripts/` files directly in it, `game/roads/`, `game/shaders/`, `browser/src/export.ts`, `tools/shaders.mjs`, `build.sh`, joining |
| cars | `cars` | `game/carlook/` (scripts, shaders, models of player car, police car, traffic cars, damage, glass, sparks, smoke, skid marks, hothead signs), `browser/src/export-cars.ts`, `tools/cars/` |
| sound and screens | `sound` | `game/sound/`, `game/screens/`, `soundsim/` (own Rust crate or C code), `tools/sound/` |

Need a change in a file you do not own? Write it down in your report, do not edit it. Only the roads session merges.

## How the parts meet
Each part is a Godot scene with a script that the main scene adds as a child and calls once per picture:
- `game/carlook/cars.tscn` root script: `func show_state(s: Dictionary, dt: float)`, `func reset()`
- `game/sound/sound.tscn`: the same two. `game/screens/screens.tscn`: the same two, plus signals `ask(what: String, value)` with what = `reset`, `sound`, `car`, `handling`, `rain`, `siren`, `pause`.

`s` holds plain numbers and packed arrays, made by the simulation:
- `player`: PackedFloat64Array x, z, yaw, pitch, roll, heave, steer, spin0..3, s, d, speed (m/s), gear, rpm, redline, boost, nitro, bottle, drift, beta, braking 0/1, load, throttle, limiter, shifting, upshifts, downshifts, lever, scrape, hit, hit_side, hurt, dead 0/1, slip0..3, wheel_w0..3, tumbling 0/1, body y, body quaternion x y z w, height of the road, slope, bank, road heading
- `cars`: PackedFloat32Array, 130 rows of 24: live, x, y, z, quaternion x y z w, s, d, speed, half_len, half_wid, height, shade, model, kind, born, lamp (-1 0 1), braking, hurt, wreck, flash, level (0 calm) ; hot is added to `model` as +16
- `impacts`, `rubs`: rows of 15: slot (0 = player, n = car n - 1), x y z, dx dy dz, strength, counts, spread, by, sx sy sz, 0. Space and meaning as in `browser/src/sim/crash.ts`
- `scrapes`: rows of 7; `passes`: rows of 4 (side, gap, closing, near); `honks`: rows of 4 (side, loud, tone, length)
- `events`: Dictionary raged, downed, boom (car number + 1, 0 none), shock
- `world`: Dictionary time, wet, rain, inside_tunnel 0..1, camera Transform3D, lamps (four nearest: position, colour, strength), env (Texture2D six sides, comes later), money and settings are owned by screens

**Delivered** on branch `native`: `game/scripts/world.gd` makes `s` (function `_state`), `game/scripts/driving.gd` names the player numbers. How it really is:
- Space: `cars.tscn` hangs in a node that is the browser's `flat` group. In its own space the road under the player is y = 0 and everything that drives is flat; the main scene tilts it. `x, y, z` of the other cars already contain `hills`/`rise` and dive and lean (in the quaternion). `scrapes` are in the same space. Positions are relative to `world.origin`, which jumps every few km (move your effects along when it changes).
- `world` also has: `sim_dt` (use it for anything that moves; `dt` is real time), `flat` Transform3D, `lamps` = 5 of {position, colour, strength} in world space, 5th = headlamps of the car behind, `light` (n_cars, n_sizes, n_tones, see `Game::light` in sim/src/game.rs), `edge`, `tunnel`, `tube`, `hood`, `paused`. All `n_*` numbers of the shaders are global shader uniforms, set by `game/roads/road.gd`; lists (`n_cars[14]`, `n_sizes[14]`, `n_tones[5]`) must be set on each material.
- Visual layers: 1 = camera, 2 = picture in the wet road, 4 = paint reflections. A car that should show in the wet road is on 1 and 2.
- Colours: write linear light, no limit at 1. Glow, film curve and sRGB happen at the end in `game/shaders/film.glsl`.
- Pictures for comparing: `tools/unseen.py -- --piece=0 --at=300 --shot=a.png`, then `node tools/twin.mjs a` draws the same spot in the browser game. The roads' meshes are made, not in git: `game/roads/made` (link it into your worktree).

## Same look, automatically
`tools/shaders.mjs` makes headless Chrome print the FINISHED shader (plain GLSL) and all uniform values of every material of the browser game. Convert those to Godot shaders (`render_mode unshaded`; TSL source stays the reference) instead of rewriting looks by hand. Triangles are the other way round in Godot (clockwise is front). Colours in shaders are linear light; exposure, film curve and glow are done once at the end by the main scene.

## Rules
- NOTHING may appear on the screen: no windows, no browser pages, no sound. Godot with graphics only through `python3 tools/unseen.py -- ...`, browser only headless Chrome. Never `open`, never plain Godot without `--headless`.
- Do not touch `~/Games/cutup`, `~/Games/rx7-model`, `~/Games/cop-model`, `~/Games/finished-cars`, `/Applications/Cutup.app`.
- No downloads, accounts or spending without asking the user. No real brands, names, places of the user in files.
- One fix = one commit with a plain message on your own branch. Never push; the main session does. Never force, reset or switch other branches, never bare `git stash`.
- One heavy job at a time, this Mac is shared. Stop only programs you started.
- Prove it: compare with the browser game (numbers or pictures side by side), say honestly what differs.
