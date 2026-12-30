# Car and world contract

Rules both sessions follow. **World session** owns this repo's `sim/`, `bridge/`, `game/` (except `game/cars/`), and this file.
**Car session** owns `game/cars/` and works on its own branch, `cars`. Neither edits the other's files.
The owner is told before anything here changes.

Version 1, 2026-12-29. "Checked" means tried in Godot 4.8 on the M4. "Target" means chosen now, to be measured in the test scenes.

## File and scale
- One `.glb` per car. 1 unit = 1 metre. Up is +Y, the nose points to -Z, the car's right side is +X. (checked)
- Origin: on the ground, in the middle between left and right, at the centre of weight. For the RX-7 that is 1.21 m behind the front axle and 1.215 m ahead of the rear axle.
- **No `KHR_mesh_quantization`.** Godot refuses such a file. Export ordinary 32-bit numbers, or run `node tools/plain-glb.mjs in.glb out.glb`. (checked)
- No Draco or meshopt squeezing either, until somebody has tried it here.
- Textures as separate PNG or inside the file. Colour, normal (OpenGL, green up), and one packed image: red = shade, green = roughness, blue = metal.

## Part names (the RX-7's names, kept)
`body hood trunk bumper_front bumper_rear fender_L fender_R door_L door_R spoiler mirror_L mirror_R underbody interior steering`
`windshield window_door_L window_door_R window_rear_L window_rear_R light_head_L light_head_R light_tail_L light_tail_R`
`wheel_FL wheel_FR wheel_RL wheel_RR caliper_FL caliper_FR caliper_RL caliper_RR`
- L and R are the driver's left and right, sitting in the car.
- Every part that can come off or break is its own node.

## Pivots
- Wheels: the hub centre. They roll around their X axis and front ones steer around Y. (checked)
- Calipers: own node, same steering, no rolling. (checked)
- `steering`: centre of the steering wheel, turning axis along its local Z.
- Doors, hood, trunk: on the hinge line.
- Gauge needles, wipers: own nodes, pivot on their axle, resting at zero. Names `needle_tach needle_speed wiper_L wiper_R`.

## Lights
- Lamp glass has its own materials: `lamp_head lamp_tail lamp_brake lamp_reverse lamp_signal_L lamp_signal_R lamp_plate`. The world switches their glow.
- Real light sources are made by the world at these empty nodes: `at_head_L at_head_R at_tail_L at_tail_R at_plate`, and `at_siren_L at_siren_R` on police cars. Their -Z points where the light goes.

## Attachment points (empty nodes)
- `at_eyes`: between the driver's eyes, -Z forward.
- `at_rig`: where the camera pole's base stands on the trunk or rear window, +Y straight out of the surface. Leave 12 cm of free, smooth surface around it.
- `at_exhaust_1`, `at_exhaust_2`: -Z the way the smoke goes.

## Detail levels
| Level | Used | Triangles, target | Separate materials, target |
|---|---|---|---|
| 0 | your car, photo mode, cutscenes | 150,000 while driving; the full model only in photo and cutscenes | 25 |
| 1 | other cars within 25 m, police | 40,000 | 8 |
| 2 | 25 to 80 m | 8,000 | 3 |
| 3 | beyond | 800 | 1 |

The present stand-in is the RX-7 game version: 151,402 triangles and 54 materials. Fewer materials matter more than fewer triangles.

## Limits, target
- All cars together: 4 ms of the 16.7 ms of a picture, at 2 police cars and 20 others in sight.
- Texture memory: 250 MB for your car, 250 MB for all others together.

## What the world tells a car, each picture
Shader numbers with these names on every car material that uses them:

| Name | Range | Meaning |
|---|---|---|
| `wet` | 0 to 1 | water film; drops and runs on paint and glass |
| `rain` | 0 to 1 | falling now |
| `snow` | 0 to 1 | lying on faces that look up |
| `dirt` | 0 to 1 | road film: low, behind the wheels and on the tail first |
| `wind` | m/s, three numbers | air over the car in the car's own axes, driving included |
| `speed` | m/s | for drops, needles and wheel blur |
| `steer`, `spin` | radians | front wheels, each wheel's roll |
| `rpm`, `gear`, `boost`, `nitro` | as in `game/scripts/driving.gd` | gauges |
| `brake`, `reverse`, `lights`, `signal` | 0 or 1; signal -1, 0, 1 | lamps |

Nearby light and reflections come from the engine's own lights, light probes and reflection probes. Cars must not carry baked light or fake reflections.

## What the car may not do
- No scripts that move the car, change grip, or add lights or cameras. Driving numbers live only in `sim/`.
