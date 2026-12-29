# Traffic cars for Cutup

One shared builder, one data file and one paint file per car. No photo or downloaded model is used in any output.

- `./build.sh crown-comfort` builds near and far models plus pictures into `out/`, then checks them.
- `node shoot.mjs f34:yellow:0 left:checker:1 @checker:checker` renders headless into `work/s` (view : look : 0 near, 1 far). `@name` stands where that photo was taken. `perf` measures a crowd of 130.
- `src/kit.js` surfaces, cutting, atlas. `src/car.js` turns numbers into a saloon, `src/tall.js` into a tall boxy car (`tall: true` in the data file). `src/assemble.js` textures and paint shader.
- `cars/NAME.js` shape. `cars/NAME.paint.js` lamps, seams, colours. `cars/NAME.marks.json` points marked in photos. `tools/solve.py` turns them into cameras and real sizes.

## Next car
1. `python3 tools/photos.py "Commons category" outdir 1600 'name filter'` for photos.
2. Mark 20 to 30 points in 5 or 6 photos, first guesses in `NAME.size.json`, run `tools/solve.py`. Use good guesses for wheel and window positions.
3. Copy the taxi's two car files and change the numbers. Overlay with `@photo` and `tools/over.py`, fix, check all sides.
4. `src/car.js` is written for saloons and `src/tall.js` for tall boxy cars (N-Box, later Spacia and Wagon R). Trucks and the bus need another body function; the kit, wheels, lamps, plates and viewer carry over.

## Random looks
- `src/variety.js` `pickLook(V, seed)` gives one car's look: three colours, pattern, sticker sheet, wear 0 to 1, wheel cover, roof sign. The seed also picks one of 72 plates. Same seed, same car. It has no three.js in it, so the game can import it as is.
- `cars/NAME.variety.js` holds sets that belong together, so a pattern never lands on the wrong company.
- Layers, bottom to top: body colour, pattern (two mask channels), stickers, then wear worked out in the shader. The picture layout is the same for every car: both sides, front, rear, top.
- `node shoot.mjs row:0:10` shows seeds 0 to 9 together. `f34:s12` shows one seed, `f34:s12@0.9` the same car with more wear.
- `joins` checks that drawings match wherever two views meet on the body, in every picture and livery. It found the ragged lamp edges.

## Real or made-up company names
- `cars/crown-comfort.real.variety.js` has real companies (the owner said real taxi names are fine): Nihon Kotsu, Teito, Fuji Kotsu, Tokyo Musen, Hinomaru / Daiei Kotsu, Condor, Hinode Daiichi Kotsu, Seibu, Maihama Resort Cab.
- `cars/crown-comfort.variety.js` has invented ones. Both files export the same things, so a game picks one by importing it.
- Real is the default here. `NAMES=made-up ./build.sh` builds the other. Never load both: that doubles sticker memory.
- Adverts are invented in both. The owner has not answered about real ones.

## For the game
- `body`, `taxi` (roof sign, amber lights), `badges`, `glass` and four wheels are separate. Hide `badges` for no brand marks; hide `taxi` for ordinary colours.
- Colour picture times the layered paint where the mask is red. Mask green is shine, blue is metal. Glow picture is for night lamps.
- The shader in `src/assemble.js` is written for the WebGL renderer. The game uses WebGPU nodes, so the paint and wear steps must be rewritten there; the numbers carry over.
- Patterns and sticker sheets together take roughly 91 MB of graphics memory uncompressed for this one car, plus about 45 MB for its own colour and mask pictures. Compress them (KTX2) or lower their size before adding many cars.
- On a private car `taxi` holds roof extras instead: the N-Box keeps its aerial there, because the checks ask for that part name.
- The N-Box puts its own shape numbers in, but uses the same parts, layers and shader. Its random looks are in `cars/n-box.variety.js`: factory colours, two-colour cars, light to moderate wear, a few small stickers. All its plates are yellow.
- Nose at z = 0, tail at z = 4.695 (N-Box 3.395), metres, wheels on y = 0. The game's own traffic uses a 1 x 1 x 1 box with the nose at z = -0.5.

## Speed
130 random taxis, 1920x1080, headless Chrome WebGL on an Apple M4, no shadows, other programs running:
- 25 near and 105 far, 597,770 triangles, 11 draws: median 6.4 ms, slow frames 13.6 ms (empty road 2.8 ms)
- all near: median 5.7 ms, slow frames 6.6 ms (empty road 1.4 ms)
- all far: median 2.2 ms, slow frames 2.9 ms (empty road 1.4 ms)

Not measured inside the game or on its WebGPU renderer.

## Pictures
`tools/show.py` puts finished renders together in `show/`. The street in `src/scene.js` is made up for judging the cars and is not the game's street.

## Checks
`joins` leaves out two places on purpose: 35 mm either side of the lamp edges, and window trim above 1.38 m, where a line is meant to be.

## The 16 cars
The owner approved the detail for background cars. See RULES.md.
1. Crown Comfort taxi (built), Honda N-Box (built, waiting for the owner's yes)
2. Corolla, Prius, HiAce
3. Isuzu Elf: the bigger moving truck the owner asked for. Cab-over box truck, made-up company graphics.
4. Kei pickup truck, like the owner's reference photo (not in the repo). Takes the Tanto's place, which looks much like the N-Box and Spacia.
5. Yaris, Fit, Alphard, Sienta, JPN Taxi, Wagon R, Spacia, Profia, Erga
