#!/bin/zsh
# How long does the very first start take, on a Mac that has prepared nothing yet? Uses a fresh copy of the engine under a new name, without a window.
cd "${0:A:h}/.."; h=$(mktemp -d); g=$h/Godot.app; ditto /Applications/Godot.app $g
plutil -replace CFBundleIdentifier -string cutup.cold.$RANDOM$RANDOM $g/Contents/Info.plist
codesign -s - -f --deep $g 2>/dev/null
# "prepared": the engine is new to the Mac, but the files Godot itself keeps are already there
newname() { plutil -replace CFBundleIdentifier -string cutup.cold.$RANDOM$RANDOM $g/Contents/Info.plist; codesign -s - -f --deep $g 2>/dev/null; }
for t in ${=TIMES_:-first second}; do [[ $t == prepared ]] && newname; b=$(perl -MTime::HiRes=time -e 'print time'); HOME=$h perl -e 'alarm 110; exec @ARGV' python3 tools/unseen.py --godot $g --limit 100 -- --auto=1 --shot=$PWD/build/pics/cold.png "$@" 2>&1 | grep -E '^start|pictures|SCRIPT ERROR|at:.*gd' ; perl -MTime::HiRes=time -e "printf \"$t start %.1f s\n\", time - $b"; done
