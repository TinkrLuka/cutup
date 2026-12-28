# Cutup: driving test

A plain gray highway for testing how driving feels. No art, no cops, no cities yet.

Start: `npm start`, then open http://127.0.0.1:5290 in desktop Chrome.

| Key | Does |
| --- | --- |
| W A S D or arrows | Drive (hold brake when stopped to reverse) |
| Space | Handbrake |
| C | Chase or hood camera |
| Q | Grip car or Drift car |
| T, [ and ] | Traffic on/off, less, more |
| R | Reset |
| P | Tuning panel |
| M | Sound |
| H | Hide or show the key list |

Traffic is on from the start (up to 130 cars). Driver types: commuter, truck, speeder, nervous, distracted. Their numbers are the `STYLES` table in `src/sim/traffic.ts`.

Controller: left stick, triggers, A or RB handbrake, Y camera, X car, B reset, D-pad up traffic, Start panel.

## Crashes

Light touches use the normal driving model. Hits above about 17 mph closing speed hand the cars to a 3D physics engine (Rapier) in `src/sim/crash.ts`: they roll, pile up, and get handed back if they can still drive. `src/sim/sim.ts` adds up damage.

`src/damage/damage.ts` is the damage kit. It works on any three.js car model:

```ts
const damage = new DamageModel(carObject); // +x right, +y up, -z forward, metres
damage.hit(x, y, z, dx, dy, dz, strength); // strength = change of speed in m/s
damage.update(2);                          // every frame, 2 ms of work at most
damage.repair();
```

Name parts so it can find them: bumper, hood, trunk, door, mirror, spoiler, wheel, and glass or window or windshield. Keep each wheel and each window its own object. A one-piece body gets bumpers, hood and windows cut out automatically.

## Files

- `src/sim` is the driving, road and traffic, with no graphics. Starting numbers for both cars are in `src/sim/params.ts`.
- `npm test` runs the driving tests. `npm run build` type checks and builds.
- `node tools/drive.mjs shots|perf|gl|near|soak|extras|alive|crash|hits|profile` drives the built game in a hidden Chrome.
- Add `?webgl` to the address to force the fallback renderer.
