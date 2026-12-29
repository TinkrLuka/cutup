# Next job: Honda N-Box, built on a cloud computer

Work on your own branch cut from `origin/traffic-cars`, and only inside `traffic-cars/`. Read `RULES.md`, `README.md` and `DIFFERENCES.md` first. The game has up to 130 traffic cars on screen. The owner notices warped panels, jagged edges, stray lines and unnatural wear, especially at the back of a car.

## Part 1: test this computer with the finished taxi
1. Install what the folder needs, including a Japanese font. Make `shoot.mjs` work here: puppeteer from this folder, browser path from an environment variable, software drawing, longer waits. Keep the Mac settings as the default on a Mac.
2. Run the taxi build and checks, and render a few views. Compare them with the pictures in `show/` and the numbers in `check.mjs`. Small differences from software drawing and fonts are expected. Missing parts, wrong colours, broken shapes or failed checks are not: fix the cause first.
3. Do not commit rebuilt taxi files from `out/`.

If the taxi cannot be rendered properly after a fair try, commit what you learned, report it and stop. Do not build the N-Box blind.

## Part 2: the Honda N-Box
1. Choose one exact version with good free photos from all sides. Suggested: second generation (JF3/JF4, 2017 to 2023). Confirm length, width, height, wheelbase and tyre size from a source you can cite.
2. Get photos slowly with `tools/photos.py` and keep them outside the repo. Log sources and licences in `cars/n-box.photos.tsv`.
3. Mark points, solve cameras, then write `cars/n-box.js`, `cars/n-box.paint.js` and `cars/n-box.variety.js`. Add a body function for tall boxy cars that the Spacia and Wagon R can reuse. The taxi must still pass its checks unchanged.
4. Real factory colours with sources where possible. Random looks from one seed: colours, light to moderate wear, a few small ordinary stickers, no taxi liveries. Check plate colour against photos (private kei cars normally have yellow plates). Keep Honda badges separate so they can be hidden.
5. Near and far versions within the limits. Look at every side of both final files and fix faults before showing anything.

## Finish
Push your branch and open a draft pull request into `traffic-cars`, not `main`. Do not merge. Add pictures to `show/` with no photos in them: street by day and night, a row of about 10 random N-Boxes, and all sides. Show them to the owner, ask whether the car looks right, and stop. Do not start another car.

Report in short, plain words, no emojis: did the taxi match, how long the N-Box took, triangle counts, which checks pass, what is guessed or does not match.

## Limits
- This repository is public. Never commit photos, images containing photos, personal details or keys.
- No existing 3D models. Photos are never textures.
- Change nothing outside `traffic-cars/` and nothing on `main`.
- No paid services, sign-ups or getting past site blocks. Free packages needed for this work are fine.
- Never loosen a check to pass it. Do not report frame times from a computer without a graphics chip as game speed.
