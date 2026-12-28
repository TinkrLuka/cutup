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

Traffic is on from the start. Driver types: commuter, truck, speeder, nervous, distracted. Their numbers are the `STYLES` table in `src/sim/traffic.ts`.

Controller: left stick, triggers, A or RB handbrake, Y camera, X car, B reset, D-pad up traffic, Start panel.

- `src/sim` is the driving, road and traffic, with no graphics. Starting numbers for both cars are in `src/sim/params.ts`.
- `npm test` runs the driving tests. `npm run build` type checks and builds.
- `node tools/drive.mjs shots|perf|gl|near|soak|extras|alive` drives the built game in a hidden Chrome.
- Add `?webgl` to the address to force the fallback renderer.
