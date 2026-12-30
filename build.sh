#!/bin/zsh
# Builds the driving code and puts it where the engine finds it.   ./build.sh        then ./build.sh app for the finished Mac app
set -e
cd "$(dirname "$0")"
GODOT=/Applications/Godot.app/Contents/MacOS/Godot
mkdir -p game/addons/cutup
(cd sim && cargo build --release --offline --quiet)
clang -O2 -Wall -Wextra -dynamiclib -arch arm64 -mmacosx-version-min=14.0 -fvisibility=hidden bridge/bridge.c sim/target/release/libcutup_sim.a -o game/addons/cutup/libcutup.dylib
codesign -s - -f game/addons/cutup/libcutup.dylib 2>/dev/null
tools/sound/build.sh
[[ $1 == app ]] || exit 0
mkdir -p build
$GODOT --headless --path game --import >/dev/null 2>&1 || true
$GODOT --headless --path game --export-release Mac "$PWD/build/Cutup New.app"
