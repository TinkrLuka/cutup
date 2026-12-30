# Car and world contract

**Version 2, 30 December 2026. Approved by the director.** Replaces version 1.
The owner is told before anything here changes. A change means a new version number.

How sure a number is:
- **measured**: read from the model files or tried in Godot 4.8
- **fixed**: a rule chosen here, not a measurement
- **target**: a guess that still has to be measured on the M4. It stays a target until the measurement, with date and picture size, is written next to it.

## 1. Who does what
Two sessions, World and Car. Each folder has one owner, and nobody edits the other's files. Need a change there? Ask in writing.

| Folder or file | Owner |
|---|---|
| `sim/`, `bridge/`, `build.sh`, `mac/`, `browser/` (except `browser/src/export-cars.ts`) | World |
| `game/` with everything not named below: `main.tscn`, `project.godot`, `scripts/`, `roads/`, `shaders/` | World |
| `game/sound/`, `soundsim/`, `tools/sound/` | World |
| `game/screens/` | World |
| `tools/` (except `tools/cars/`), `driving-baseline/` | World |
| `game/cars/` | Car |
| `game/carlook/`, with dents, broken glass, sparks, tyre smoke and tyre marks | Car |
| `tools/cars/`, `browser/src/export-cars.ts` | Car |
| `CAR_WORLD_CONTRACT.md`, `CREDITS.md`, `SPLIT.md`, `README.md`, `docs/` | World writes, both must agree |

- The world decides what happens (speed, hits, which lamp is on). The car decides how it looks.
- `godot` is never merged into `main`.
- Outside material: whoever adds it writes its line in `CREDITS.md` in the same commit.

### Look
- The copied shaders in `game/carlook/shaders/` and `game/roads/shaders/` are **unshaded: they work out light themselves and ignore Godot's lights. They are a reference only.** They keep the present build running until each piece is replaced.
- New cars and roads use **lit** materials that react to Godot's lights, shadows and reflections. No light painted into textures, no light faked in shaders. Glowing lamp glass is allowed.

## 2. File, size and origin
- 1 unit = 1 metre. Up is +Y, the nose points to -Z, the car's right side is +X. (measured)
- **True size, scale 1.0**, on the car and on every parent node. **The browser game draws the RX-7 at 1.04 (`RX7_SCALE` in `src/render/rx7.ts`) so that it fits the box of the driving code. That must not be copied.** If drawn car and collision box differ, tell the World session; never stretch the car.
- `.glb` files. No `KHR_mesh_quantization`: Godot refuses it; `node tools/plain-glb.mjs in.glb out.glb` repairs a file. (measured) No Draco or meshopt until somebody has tried it here.
- Textures as separate PNG or inside the file: colour; normal (OpenGL, green up); one packed image with red = shade, green = roughness, blue = metal.
- Origin: on the ground, in the middle between left and right, at the centre of weight **of the driving code** (`src/sim/params.ts`):

| Car | Front axle | Rear axle | In today's model file | To do |
|---|---|---|---|---|
| RX-7 | z = -1.210 | z = +1.215 | axles at -1.212 and +1.212 (measured) | move back 2 mm |
| Police car | z = -1.170 | z = +1.255 | axles at -1.212 and +1.212 (measured) | **move back 4.2 cm** |

- A car with other numbers in the driving code follows those numbers.

## 3. Parts
Part names. L and R are left and right as seen by somebody sitting in the car.

`body hood trunk bumper_front bumper_rear fender_L fender_R door_L door_R spoiler mirror_L mirror_R underbody interior steering`
`windshield window_door_L window_door_R light_head_L light_head_R light_tail_L light_tail_R`
`wheel_FL wheel_FR wheel_RL wheel_RR caliper_FL caliper_FR caliper_RL caliper_RR`
`needle_tach needle_speed wiper_L wiper_R`

- Rear glass: **either** `window_rear_L` and `window_rear_R` (RX-7) **or** one `window_rear` (police car). Never both.
- Every part that can come off or break is its own node. A part stuck to another one is its child and leaves with it: glass and mirror under the door; rear glass and spoiler under the trunk.

Police cars also have, under `body`:
- `lightbar`: housing and foot
- `lightbar_lens_L lightbar_lens_C lightbar_lens_R`: the coloured covers, can break one by one
- `lightbar_lamp_1` to `lightbar_lamp_6`: **counted from left to right**. In today's model lamps 2 and 3 are swapped (measured); the Car session renames them.
- Materials `lamp_siren_red`, `lamp_siren_blue`, `lamp_siren_white`; the clear or red covers are `lens_siren_red`, `lens_siren_clear`. Today they are called `flash_red flash_blue lampwhite lens_red`.

### Pivots
- Wheels: hub centre. They roll around their own X axis; the front ones steer around Y. (measured)
- Calipers: own node, steer with the wheel, do not roll. (measured)
- Doors, hood, trunk: on the hinge line.
- `steering`: centre of the steering wheel, turns around its local Z. Its place is x 0.37, y 0.69, z 0.04, right-hand drive (measured, both cars).
- Needles and wipers: on their axle, turn around their local Z.

### Things the world turns
**The World session turns the nodes. The Car session supplies the numbers**, in `game/cars/<car>/<car>.json`, one entry per node:

| Field | Meaning |
|---|---|
| `rest` | angle in degrees when nothing happens (engine off, wipers parked, wheels straight) |
| `angle_min`, `angle_max` | the end stops in degrees |
| `value_min`, `value_max` | the value shown at those two angles |
| `unit` | `rpm`, `mph` or `km/h` as printed on the dial, `road_wheel_deg` for `steering`, `sweep_0_1` for wipers |

In between, the angle grows evenly. A dial with uneven marks gets a list `points: [[value, angle], ...]` instead. Positive is anticlockwise seen from the local +Z side. No car has these numbers yet: they are read off the finished dial faces, not guessed.

## 4. Detail levels
**The limits on lights, triangles, pieces and detail levels are for play mode. Photo, replay and cutscene mode may use more lights and full-detail cars.**

| Level | Used for | Triangles, target | Materials, target | **Drawn pieces, target** |
|---|---|---|---|---|
| 0 | the car the player drives, **police car included**; photo mode, cutscenes | 150,000 (photo and cutscenes: the full model) | 25 | 80; police car 92; driver 4 more |
| 1 | **all other police cars** at up to 25 m, other cars up to 25 m | 40,000 | 8 | 14; police car 18; damaged 30 |
| 2 | 25 to 80 m | 8,000 | 3 | 4 |
| 3 | beyond 80 m | 800 | 1 | 1 |

- A **drawn piece** is one mesh surface: one mesh with three materials is three pieces. The engine draws pieces, so they count more than materials.
- Today, both at level 0 (measured in the files):

| | Triangles | Materials | Pieces |
|---|---|---|---|
| RX-7 game version | 151,402 | 54 | **141** |
| Police car game version | 149,528 | 64 | **155** |

- Every piece is drawn again for each mirror picture and each shadow it appears in. Limits are for one view.
- All cars in one view together: 240 pieces (target). Example: 1 player at 84, 2 police at 18, 4 cars at 14, 8 at 4, 8 at 1 = 216.
- **Police at level 1 is a target. It is judged up close in the highway chase scene. If it looks worse than the RX-7 there, close police get a finer version.**
- All other police cars start at level 1 and use levels 2 and 3 farther away like any car. They never use level 0 while driving.

### What may be joined
| Level | Must stay separate | May be joined |
|---|---|---|
| 0 | every part named in section 3 | inside one part: everything with the same material. Small trim shares one material and one texture sheet. The interior is at most 8 pieces |
| 1, undamaged | 4 wheels, all glass as one piece, all lamps as one piece, `lightbar` with its lenses and lamps as at most 4 pieces, names (section 9) | body, hood, doors, fenders, bumpers, trunk, spoiler, mirrors into one painted piece and one dark piece; calipers into the body; interior is one simple dark shape |
| 1, damaged | as above, and also hood, trunk, both bumpers, both doors, each window | the rest |
| 2 | wheels as one piece, glass and lamps as one piece | everything else |
| 3 | nothing | all in one |

- A hit car within 25 m changes from "1" to "1, damaged" in the moment of the hit. At most 6 damaged level 1 cars at a time (target); the farthest one freezes its shape first.
- Dents change the mesh, so only level 0 and "1, damaged" have them. Levels 2 and 3 show damage with a darker, scratched paint number (`car_damage`), missing parts are not needed there.

### Names and storage
- One folder per car: `game/cars/<car>/`. Files: `<car>_0.glb`, `<car>_1.glb`, `<car>_1_damaged.glb`, `<car>_2.glb`, `<car>_3.glb`, `<car>_full.glb` (photo and cutscenes, only where it exists), `<car>.json`, and shared materials in `materials/`.
- The root node is called like the file, for example `rx7_1`. All levels have the same origin, size, wheel places and colours.
- Level 0 is loaded only for the player's car, the full model only for photo mode and cutscenes. Levels 1 to 3 of every car in the area stay in memory. Nothing is loaded from disk at the moment of a change.

### Changing without a visible pop
1. **Same outline:** at the change distance the outlines of the two levels differ by less than one dot. At 1740 dots picture height and a 70 degree view that is 2 cm at 25 m and 6.4 cm at 80 m (calculated).
2. **Same look:** colour, lamp brightness and window darkness of the two levels match side by side at that distance. The Car session delivers that picture with every new level.
3. **Fade:** both levels are drawn for 0.25 s while one dissolves dot by dot into the other (`car_fade`). At most 3 cars fade at once (target). Godot's own distance fade is not used, because it draws the car as see-through during the change.
4. **No flicker:** back to the finer level at 25 and 80 m, to the coarser one only at 29 and 92 m (target).
5. **Zoom counts:** the distance is multiplied by tan(view angle / 2) / tan(35 degrees), so a zoomed-in camera gets finer cars.
6. **Never** change the player's car while driving.

To be tested by the World session with a slow drive past a standing car. If the dots of the fade can be seen, the fade is replaced, not accepted.

## 5. Numbers the world gives to cars
**Godot allows 16 per-car numbers in one shader. Measured in Godot 4.8: 16 work, 17 are refused. Each may hold up to four values. Pictures and lists are not allowed.** We use 10 and keep 6 free. Taking a free one needs a new contract version.

Same for the whole world (`global uniform`, set once per picture):

| Name | Values | Meaning |
|---|---|---|
| `world_rain` | 0 to 1 | rain falling now |
| `world_wet` | 0 to 1 | how wet the open road is, for spray |
| `world_snow` | 0 to 1 | snow falling now |
| `world_wind` | 3 values, m/s | wind over the ground |
| `world_time` | s | for drops and flicker |

Per car (`instance uniform vec4`, with the fixed place given as `instance_index`):

| Place | Name | x | y | z | w |
|---|---|---|---|---|---|
| 0 | `car_film` | **wet** 0 to 1: water on this car | **snow** 0 to 1: lying on it | **dirt** 0 to 1: road film, low and at the tail first | shelter 0 to 1: tunnel, bridge, roof. Falling rain on this car = `world_rain` x (1 - shelter) |
| 1 | `car_air` | air over the car | in the car's own axes, | m/s, driving included | speed, m/s |
| 2 | `car_lamps` | head: 0 off, 1 low, 2 high | tail 0 to 1 | brake 0 to 1 | reverse 0 to 1 |
| 3 | `car_signals` | left 0 to 1 | right 0 to 1 | plate lamp 0 to 1 | dials and cabin 0 to 1 |
| 4 | `car_paint` | red | green | blue (linear light) | paint type: 0 plain, 1 metallic, 2 pearl, 3 matt |
| 5 | `car_damage` | front 0 to 1 | right side | rear | left side |
| 6 | `car_look` | row in the name sheet | row in the plate sheet | random number 0 to 1 | nitro flame 0 to 1 |
| 7 | `car_fade` | 1 = there, 0 = gone | 1 = fades in, -1 = fades out | free | free |
| 8 | `car_siren` | red 0 to 1 | blue 0 to 1 | white 0 to 1 | free |
| 9 | `car_part` | glow of this one node 0 to 1 (`lightbar_lamp_1` to `_6`) | cracks in this glass 0 to 1 | heat of this caliper or exhaust 0 to 1 | roll speed of this wheel, turns per second, for blur |
| 10 to 15 | free | | | | |

- So wet, snow and dirt are **per car**: a car in the tunnel dries while another gets rained on. Rain, snowfall and wind are **global**.
- **A material is never copied for one car.** All cars of a type share the same materials; the differences are these numbers. Only level 0 and damaged meshes may be a car's own.
- Godot keeps these numbers per mesh node, not per car. The World session writes places 0 to 8 to every mesh node of the car, only when a value changes. Place 9 differs from node to node.
- All car shaders use the same names, types and places, also for numbers they ignore, because one mesh can carry several materials.
- Room for these numbers: 65,536 places in the project settings (measured), 16 per mesh node, so about 4,000 mesh nodes (calculated). Enough.
- `steer`, `spin`, `rpm`, `gear` and `boost` from version 1 are no shader numbers any more: the world turns the nodes (section 3).

## 6. Lamps and lights
Lamp materials: `lamp_head lamp_tail lamp_brake lamp_reverse lamp_signal_L lamp_signal_R lamp_plate`, and the siren ones in section 3. The numbers in `car_lamps`, `car_signals` and `car_siren` switch their glow.

### Brake and tail lamp behind one glass
Allowed, and it stays one piece with one material, `lamp_tail`. The glass has a mask picture that says what each spot does: red = tail, green = brake, blue = reverse, alpha = signal. One spot can have several. The shader adds them:

`glow = tail x mask.red x 0.15 + brake x mask.green x 1.0 + reverse x mask.blue + signal x mask.alpha`

The 0.15 (tail light next to brake light) is a target. Left and right signal: the shader takes `car_signals.x` for x below 0 in the car's space, `.y` for x above 0. A car with separate glasses uses `lamp_tail` and `lamp_brake` and needs no mask.

### Real light sources
The World session makes them at empty nodes supplied by the Car session: `at_head_L at_head_R at_tail_L at_tail_R at_plate`, police cars also `at_siren_L at_siren_R`. Their -Z points where the light goes. Cars bring no lights of their own.

**At most 32 real lights are on in one view, 4 of them with shadows (target).** Cars get at most 14 of the 32:

| Which car | Real lights | With shadow | Together |
|---|---|---|---|
| Player's car | 2 head, 1 for both tail and brake lamps, 1 plate | the 2 head lights | 4 |
| The 2 nearest police cars with siren on | 1 siren (red and blue in turn), 1 for both head lamps | none | 4 |
| The 6 nearest other cars within 40 m | 1 for both head lamps | none | 6 |
| All others, and everything beyond 40 m | **none: they only glow** | none | 0 |

- The other 18 belong to the road: street lamps, signs, tunnel lamps. If the player drives the police car, its siren takes the place of one police car.
- A real light fades in and out over 0.5 s when a car enters or leaves the list, never on or off at once (target).
- Godot's own limit is 512 lights, decals and probes in view (project setting, measured). Our limit is about speed, not that number.

Reflections and nearby light on cars come from Godot's reflection probes and lights, made by the World session. Cars carry no baked light and no fake reflections.

## 7. Driver and first person
Only level 0 has a full driver. Level 1 has a simple dark figure as part of the interior. Levels 2 and 3 have none.

Supplied by the Car session, as empty nodes:

| Node | Where | Place |
|---|---|---|
| `at_driver_seat` | hip point, middle of the driver's seat, -Z forward | x 0.37 like the steering wheel (measured), height and depth from the seat: target y 0.40, z 0.55 |
| `at_eyes` | between the driver's eyes, -Z forward | target x 0.37, y 1.02, z 0.42. Roof lining above is at 1.16 (measured), so about 14 cm of headroom |
| `at_hand_L`, `at_hand_R` | **children of `steering`**, on the rim at 9 and 3 o'clock, -Z along the fingers, +Y away from the rim | they turn with the wheel |
| `at_foot_gas`, `at_foot_brake` | on the pedals | from the finished cabin |

- Parts: `driver_body`, `driver_head` (with neck, hair, helmet), `driver_arm_L`, `driver_arm_R` (with hands): 4 pieces. The arms follow the hand nodes. For big steering angles the hands let go and grip again; the Car session makes that movement, the world only says the steering angle.
- **Hidden in first person: `driver_head` only.** Body, arms and hands stay visible. Hidden means visual layer 4 (value 8), which the first-person camera leaves out. The head still throws its shadow and still shows in the mirrors.
- The seat behind the eyes and the roof lining stay. Nothing may be closer than 10 cm to `at_eyes`, apart from the hidden head.
- Eye movement, view angle and glass effects on the camera: World session.

Visual layers: 1 everything normal, 2 seen in the wet road, 3 seen in paint reflections, 4 hidden in first person, 5 hidden in the rig camera. Layers 1 to 3 are already used like this (values 1, 2, 4).

## 8. Camera rig
**The World session builds the whole rig:** suction cups, base, pole, camera, and the camera view. The Car session supplies one empty node, `at_rig`: +Y straight out of the surface, -Z towards the nose.

Seen through the rig camera, base and cups are visible, pole and camera are not (layer 5). From every other camera the whole rig is there. Only the player's car has it, and it can be switched off.

### Test: does the RX-7's wing block the view?
Done on 29 December 2026 in Godot 4.8 with the RX-7 game version and a stand-in mount (18 cm wide, 15 cm high). Upper row: high camera, 2.45 m up and 1.6 m behind the tail. Lower row: close camera, 1.65 m up and 1.3 m behind it. Ordinary 90 degree lens. From left to right: spots A, B, C, D.

![Mount on four spots, seen from the high and the close camera](docs/rig-mount-test.jpg)

| Spot on the middle line | Mount seen, high | Mount seen, close | Straight pole to the camera |
|---|---|---|---|
| **A: strip between the rear windows, z 1.32** | **100%** | **100%** | **free, passes about 20 cm above the wing** |
| B: same strip, lower, z 1.52 | 100% | 98% | free, but closer to the wing |
| C: trunk in front of the wing, z 1.74 | 15% | 51% | hits the wing |
| D: trunk under the wing, z 1.97 | 90% | 99% | runs into the wing |

- The wing does **not** block the road: it covers 0.9% (high) and 0.8% (close) of the picture, mostly the car's own trunk.
- The wing **does** rule out the trunk as the place for the mount.
- **`at_rig` on the RX-7: x 0, y 1.00, z 1.32, tilted back 21 degrees, child of `trunk`.** The cups stand partly on the strip (12 cm wide) and partly on the glass beside it; the height differs by about 3 mm.
- Keep 12 cm around `at_rig` free and smooth.
- Not tested yet: the very wide 360-degree look with its bent edges, the final camera places, and the police car. Its `at_rig` stays open until the same test is done with `window_rear` and its own wing and light bar.

## 9. Real names and logos
- **Real names are the normal set. The invented set is the spare.** One switch for the whole game, `real_names` in the project settings, set by the World session and read when a car is loaded.
- They sit on **separate pieces**, never in the paint picture: on every part that has any, a child node `names_real` and a child node `names_spare`, so a bumper that falls off takes its badge along. Only the chosen one is loaded; the other costs nothing.
- All names of a car use one material and one sheet picture per set: `names_real.png` and `names_spare.png`, with the same rows. `car_look.x` picks the row, for example the taxi company.
- That covers badges, stickers, banners, writing on tyres, brakes, seats and dials, number plates, and the police lettering.
- Level 0: at most 8 of the pieces are names (target). Level 1: one piece. Levels 2 and 3: no separate piece; there are two colour pictures, `<car>_2_real.png` and `<car>_2_spare.png`, and so on, and the same switch picks one.
- Both sets must be complete at every level before a car counts as finished. The game must look right with either one.
- Number plates never show the plate of a real car in both sets.

## 10. Speed and memory
All targets, not measured with lit materials yet:

| What | Target |
|---|---|
| All cars together, 2 police and 20 others in view | 4 ms of the 16.7 ms of a picture |
| Real lights of cars, with shadows | 1.5 ms, inside those 4 ms |
| Texture memory, player's car | 250 MB |
| Texture memory, all other cars together | 250 MB |
| Names sheet | 1024 x 1024 dots per set and car |

Measured means: on the M4, full Retina window, 60 seconds of driving, middle and worst picture time written down, nothing else heavy running.

## 11. What a car may not do
- Move itself, change grip, or bring lights, cameras or collision shapes of its own. Driving numbers live only in `sim/`.
- Copy a material for one car, or use more per-car numbers than the list in section 5.
- Be scaled.

## 12. When a new car counts as delivered
1. All files from section 4 are there and load in Godot without errors.
2. Triangles, materials and pieces per level are counted and written down.
3. Axles stand where section 2 says, checked with numbers.
4. Pictures: each level beside the next finer one at its change distance; lamps one by one; both name sets.
5. `<car>.json` is complete, and every `at_...` node is there.
6. `CREDITS.md` is up to date.

## What changed since version 1
Owners for every folder; lit materials only; true size and the 1.04 warning; police car origin and parts; police level; limits for drawn pieces; joining rules; file names; changes without a pop; global and per-car numbers within Godot's limit; numbers for needles, wipers and steering wheel; shared brake and tail glass; limit for real lights; driver; rig test and its place on the RX-7; real and spare names; delivery list.
