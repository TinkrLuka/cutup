# Cutup

Weave through traffic at night in a small Japan: twenty-five real places with their real streets (Shibuya, Shinjuku, Ginza, Akihabara, Tokyo Tower, Asakusa, Yanaka, Den-en-chofu, Yokohama, Daikoku, Fujiyoshida, Magome, Kawagoe with its black warehouses, Matsumoto with its black castle, Kyoto, Osaka, Himeji, Onomichi, Fukuoka, the Kamakura coast, Kanazawa with its samurai quarter, Kakunodate under its cherries, and Shirakawa-go, Ginzan Onsen and Sapporo in deep snow), and highways, tunnels, bridges and a mountain pass between them. Every way out leads somewhere. Press N for the map and pick where to start.

Street plans and house outlines: © OpenStreetMap contributors, Open Database Licence (openstreetmap.org/copyright). The files in `src/areas` are made from it by `tools/area.mjs` and are under the same licence. Everything else that is not ours is listed in `CREDITS.md`.

Start: `npm start`, then open http://127.0.0.1:5290 in desktop Chrome.

| Key | Does |
| --- | --- |
| W A S D or arrows | Drive (hold brake when stopped to reverse) |
| Space | Handbrake |
| Shift | Drift: hold while steering, gas sets the angle |
| E | Nitro: hold with the gas; the bottle lasts 5 s and fills by itself, faster while drifting |
| Two fingers on the trackpad | Look around the car; let go and the view glides back behind it |
| Q | Grip or Drift handling |
| N | Map |
| R | Reset |
| G | Garage |
| Esc | Pause menu |
| M | Sound |
| H | Hide or show the key list |

How full a road is depends on where you are, and on luck (up to 130 cars). Driver types: commuter, truck, speeder, nervous, distracted. Their numbers are the `STYLES` table in `src/sim/traffic.ts`.

Controller: left stick, triggers, A or RB handbrake, X car, B reset, D-pad up traffic, Start panel.

Looking around is `Rig.look` in `src/render/rig.ts`. It notices when only the Mac's own roll-on is left of a swipe and starts the way back. "Trackpad look speed" and "Trackpad glides back" are sliders in the tuning panel. `tests/camera.test.ts` checks it.

## The RX-7

The player's car is the orange RX-7 from `~/Games/rx7-model` (its `rx7-game.glb`, copied to `public/rx7/car.glb`, textures beside it, then `sh tools/pack.sh` makes both small). The model is only the look, the handling is the same as before. The old plain car only appears if the file cannot be loaded. The hood camera is switched off for now; its code is still in `src/render/rig.ts`.

- `src/render/rx7.ts` loads it, scales it by 1.04 so its wheels sit where the driving model has them, and sets up wheels, steering, brake lamps and damage.
- `src/render/rx7Materials.ts` is the paint, glass and metal. All of them share one small sky picture: reflection pictures must all be the same size, or materials rebuild and the game freezes.
- Only the big outside panels cast shadows. Redrawing the whole car into the shadow every frame cost more than half the frame.
- `src/render/rx7Coat.ts` is the clear coat. It mirrors clouds, hills, barriers, posts and lane lines from where the car really is.
- `node tools/car.mjs looks|rear|wheels|glass|crash|drift|repair|webgl` takes pictures of it in a hidden Chrome. `tests/rx7.test.ts` checks size, wheels, damage and repair.

- For speed the car is drawn as one mesh per material (`Joined` in `src/render/rx7.ts`). Dents are copied in; a piece is drawn by itself only once it breaks or falls off.
- `src/render/rx7Glass.ts` breaks its windows. Windshield: laminated, so it cracks in a web around the hit, whitens and sags but stays in. Side and rear windows: tempered, so they burst into cubes and leave crumbs along the frame. Lamp covers crack and lose pieces. The crack pictures come from `node tools/glass-maps.mjs`.
- `src/render/rx7Wheels.ts` blurs the spokes when a wheel turns too fast to see. A locked wheel shows its spokes.

To add another car: same part names, one object per wheel and window, then a loader like `rx7.ts` that returns a `CarModel`, and load it in `src/main.ts`.

## Phone

The same build runs on a phone. `src/device.ts` notices a touch screen and picks smaller budgets (cars, shadow, debris, starting sharpness), `src/touch.ts` is the thumb controls. Add `?phone` to try it on a computer. `node tools/phone.mjs [upright]` plays it as a phone with the processor slowed 4 times. The frame counter at the top left shrinks when tapped. `base: './'` in the Vite config lets the `dist` folder run from any address.

## Crashes

Light touches use the normal driving model. Hits above about 17 mph closing speed hand the cars to a 3D physics engine (Rapier) in `src/sim/crash.ts`: they roll, pile up, and get handed back if they can still drive. The panel's "Forgiving crashes" slider (0 to 1, starts at 1) makes your car shove others aside and stay straight; with it on, only hits above about 47 mph closing speed (26 for trucks) take the wheel from you. At 0 it is raw physics.

`tests/crash.test.ts` compares raw crashes with textbook formulas (momentum, energy, spin, braking, cornering) and checks the forgiving ones stay fair. `node tools/crashlab.ts grip 1` runs 656 crashes and prints the worst of each kind; the last number is the forgiveness.

Gaps: lanes are 4.4 m and drivers leave at least about 2.2 m beside and 7 m behind each other (`SLOT` and `NOSE` in `src/sim/traffic.ts`), so the 1.9 m wide player car fits between. `src/sim/sim.ts` adds up damage.

`src/damage/damage.ts` is the damage kit. It works on any three.js car model:

```ts
const damage = new DamageModel(carObject); // +x right, +y up, -z forward, metres
damage.hit(x, y, z, dx, dy, dz, strength); // strength = change of speed in m/s
damage.update(2);                          // every frame, 2 ms of work at most
damage.repair();
```

Name parts so it can find them: bumper, hood, trunk, door, mirror, spoiler, wheel, and glass or window or windshield. Keep each wheel and each window its own object. A one-piece body gets bumpers, hood and windows cut out automatically.

## Flips, skids and sliders

The hardest off-centre hits throw a car over, once or several times; `flip()` and the trip code in `src/sim/crash.ts` do it and pay for it with the car's speed. If your car can still drive it hops back onto its wheels. `node tools/fliplab.ts` shows how often each kind of crash flips.

With `?tune` in the address, P opens the panel: every number the game uses is a slider, in sections, with search. Click a value to put it back. Shared numbers live in `src/sim/knobs.ts` (`K`), car numbers in `src/sim/params.ts`, bending in `BEND` in `src/damage/damage.ts`, driver types in `STYLES` in `src/sim/traffic.ts`. A new entry in `knobs.ts` becomes a slider by itself. "Copy changes" copies only what was moved.

`node tools/panel.mjs` checks the panel, flips and a drift in a hidden Chrome.

## Files

- `src/sim` is the driving, road and traffic, with no graphics. Starting numbers for both cars are in `src/sim/params.ts`.
- `npm test` runs the driving tests. `npm run build` type checks and builds.
- `node tools/lag.mjs cost|cpu|spikes|slow [phone]` measures speed: what each part of the picture costs, script time per frame, the worst frame around crashes and resets, and whether sharpness drops under load. `phone` slows the processor 4 times.
- `node tools/drive.mjs shots|perf|gl|near|soak|extras|alive|crash|hits|profile` drives the built game in a hidden Chrome.
- Add `?webgl` to the address to force the fallback renderer.

## Tokyo night map

Press N in the game, or open `?map=tokyo`. An endless road (`src/sim/endless.ts`) made of finished parts that all start and end the same way (straight, level, 12 m up, lengths in whole lamp gaps), so any part fits any other. Places (`yellow tunnel`, `rainbow bridge`) take turns with short joiners of plain highway. Every part is built once while loading and only moved while driving. A new part needs a line in `PLANS` and, if it looks different, a builder such as `src/world/tunnel.ts` or `bridge.ts`. `?part=rainbow%20bridge` starts on one. `?map=loop` opens the older fixed 2.7 km road (`src/sim/route.ts`). Driving and crashes are still worked out flat; `Tokyo.frame` tilts everything that drives onto the slope for drawing.

- `src/world/night.ts`: light of street lamps, headlamps and tail lamps, worked out per pixel in road coordinates.
- `src/world/surface.ts`: wet asphalt, concrete, metal. `mirror.ts`: the upside-down picture the road reflects.
- `src/world/city.ts`: buildings, windows with rooms, balconies, signs (`signs.ts`, all names made up).
- `src/world/fleet.ts`: everyday cars, shape and drawn doors, lamps, plates.
- `tools/tokyo/maps.py` makes the surface pictures. Nothing is downloaded or taken from photos.
- `node tools/tokyo.mjs shot|cost|drive|crash` takes pictures and measures. Only the highway part has final looks so far.

## Money and garage

Driving fast, near misses, overtakes and drifts pay; near misses and drifts in a row raise a multiplier up to x4. A crash ends the combo. Repairs cost at most $60 and never more than 8% of what you have. All rates are in `PAY` in `src/garage/earn.ts`; `node tools/earn.ts 3` lets a simple driver play and prints dollars a minute.

- `src/garage/stock.ts`: the car before upgrades, the real RX-7 FD from `params.ts`, 1270 kg and 276 hp, with slightly weaker brakes.
- `src/garage/parts.ts`: every part, its price, weight and what it changes. A new entry shows up in the shop by itself.
- `src/garage/build.ts`: puts parts on top of the stock car. Nothing is written back, so taking a part off is exact. `measure` works out the bars.
- `src/garage/bank.ts`: money and what you own, saved as `cutup.garage.v1`. `looks.ts`: paint, finish, wheel colour, brake colour, tint.
- `src/garage/garage.ts`: pause menu and garage screen. `studio.ts`: the dark room on the highway map.
- `src/garage/BODY-KITS.md`: the 3D parts the locked body kits still need.

The slider panel is no longer part of the game. Open the game with `?tune` and press P to get it back for testing; those changes are saved apart and never reach the normal game. Slider changes from before the garage are kept in `cutup.settings.backup`; "Load old sliders" in that panel brings them back.

`node tools/garage.mjs shop|paint|drive [tokyo]` takes pictures and checks it in a hidden Chrome. `tests/garage.test.ts` checks earning, buying, saving and stacking.
