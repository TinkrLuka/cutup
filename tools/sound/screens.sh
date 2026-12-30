#!/bin/zsh
# Draws all screens in both games and compares them: every word, every box, and the pictures side by side.
# tools/sound/screens.sh <folder> [sharpness 1 or 2] [width x height of the page]
set -e
cd "$(dirname "$0")/../.."
out=$1 k=${2:-2} page=${3:-1470x870}
mkdir -p $out
[[ -e $out/web/loading.json ]] || node tools/sound/screens.mjs $out/web $k $page > $out/web.txt & # the browser's side does not change: made once
python3 tools/sound/unseen.py res://screens/check/screens.gd --limit 45 --size $((${page%x*} * k))x$((${page#*x} * k)) -- --ui=$k --out=$out/own
wait
python3 tools/sound/compare.py $out $k
/Applications/Godot.app/Contents/MacOS/Godot --headless --path game -s res://screens/check/pictures.gd -- $out | grep -v Godot
