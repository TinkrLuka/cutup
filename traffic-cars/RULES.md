# Building the next traffic cars: rules and plan

Read this, then `README.md` and `DIFFERENCES.md`. The Toyota Crown Comfort taxi here is finished and is the approved detail level for background traffic.

## The 10 rules
1. Real makes and models, really accurate shapes, less detail than a hero car, well under an hour of work per car.
2. Look at every side before showing anything: front, both sides, rear, both rear corners, above, in flat overcast light. Most faults the owner found were at the back.
3. Never use, look for, copy or trace an existing 3D model.
4. Photos are for looking at only. Never use them as textures, never commit them (keep them in `../../traffic-refs`, outside the repo). Log source and licence in `cars/NAME.photos.tsv`.
5. Solve cameras from marked points. Never measure straight off a perspective photo.
6. Big panels are smooth formula surfaces. No warping, spikes, jagged edges, specks, stray lines or mirrored text. Zoom along every seam and trim line.
7. Wear must look natural: from real sources, never in perfect vertical lines. Ordinary cars should be cleaner than the taxis (a guess, so show it).
8. Judge paint on the street scene, not in an empty grey room.
9. Limits: near 16,000 triangles, far 2,000. One seed per car picks its look. Up to 130 cars on screen.
10. Never loosen a check to pass it. Say what is guessed, untested or wrong.

Brand badges stay a separate piece that can be hidden.

## Mistakes already made here
- Drawings that change view in the middle of a triangle gave orange spikes and jagged lamp corners. Put mesh edges exactly there and run `joins`.
- Roof and cabin that did not share edge points left specks and a pale line.
- Roof edge too sharp. The real taxi rolls over about 13 cm. Check each car's own photos.
- Outline ends forced to the centre line left gaps at bumper corners.
- A far wheel with an odd number of sides floated 13 mm. Use an even number.
- Camera solve went wild when guesses were held too tightly. Loosen the pull, limit focal length, drop mirrors.
- Every look showed the same plate and design side by side. Vary by seed.
- Black trim over dark paint showed a thin pale line, because the colour picture is near white under the paint. Give black parts a dark edge.
- Plate numbers ran off the plate with a wider font. Check several plates close up.
- Saying "fixed" before looking at the final near and far files.

## Done means
- Builds with one command, and every check passes unchanged: size within 15 mm, wheelbase within 2 mm, wheels on the ground, triangle limits, part names, paint joins.
- Near and far versions looked at from all sides, plus close-ups of lamps, window corners, bumper joints and wheel arches.
- Day and night street pictures, and a row of about 10 random looks.
- Guesses and differences written in `DIFFERENCES.md`.
- The owner has seen it and said yes before the next new kind of car starts.

## The 16 cars
Years were not chosen for 2 to 16. Pick one exact version with good photos and write it down.

| # | Car | Kind | Status |
|---|---|---|---|
| 1 | Toyota Crown Comfort (2008 on) | Taxi | Built |
| 2 | Honda N-Box, normal version, JF3 (2017 to 2020) | Tall kei car | Built, waiting for the owner's yes |
| 3 | Toyota Corolla | Saloon | Planned |
| 4 | Toyota Prius | Hatchback | Planned |
| 5 | Toyota HiAce | Van | Planned |
| 6 | Isuzu Elf | Larger cab-over box truck, made-up company graphics | Planned |
| 7 | Small Japanese pickup (kei truck, white, open low-sided bed, flat front, yellow plate, amber beacon; probably Daihatsu Hijet Truck, unconfirmed) | Kei truck | Planned |
| 8 | Toyota Yaris | Hatchback | Planned |
| 9 | Honda Fit | Hatchback | Planned |
| 10 | Toyota Alphard | People carrier | Planned |
| 11 | Toyota Sienta | People carrier | Planned |
| 12 | Toyota JPN Taxi | Taxi | Planned |
| 13 | Suzuki Wagon R | Kei car | Planned |
| 14 | Suzuki Spacia | Tall kei car | Planned |
| 15 | Hino Profia | Heavy truck | Planned |
| 16 | Isuzu Erga | City bus | Planned |

`src/car.js` makes saloons. `src/tall.js` makes tall boxy cars and was written so the Spacia and Wagon R can reuse it: only the numbers in the data file change. `close` in a data file gives that car's own close-up camera spots.

## Running without a graphics chip (tried, works)
Tested on a 4-core Linux cloud computer with the finished taxi. Both model files came out byte for byte the same as the Mac ones, every check passed, and all sides and street scenes looked the same. Only the lettering differs a little.
- `apt-get update`, then `apt-get install -y fonts-noto-cjk`; `pip install numpy scipy pillow`; `npm install` in this folder.
- `shoot.mjs` picks the right settings by itself: Mac Chrome on a Mac, software drawing on Linux. `CHROME=path` picks another browser, `START=seconds` changes how long the page may take to open.
- `build.sh` needs zsh. Without it run `CAR=name node shoot.mjs glb info joins && node check.mjs name`.
- Lettering asks for Helvetica Neue and Hiragino Sans. Other fonts change widths, so do not commit rebuilt taxi pictures made here.
- Photos and sizes need commons.wikimedia.org, upload.wikimedia.org, thumb.wikimedia.org, en.wikipedia.org and ja.wikipedia.org. The cloud computer blocks them until the owner allows them.
- `tools/show.py` expects photos that are not in the repo.
- Speed measured there says nothing about a real graphics chip. Do not quote it.
