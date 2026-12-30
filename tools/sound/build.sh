#!/bin/zsh
# Builds the sound code and puts it where the engine finds it.   tools/sound/build.sh
set -e
cd "$(dirname "$0")/../.."
(cd soundsim && cargo build --release --offline --quiet)
clang -O2 -Wall -Wextra -dynamiclib -arch arm64 -mmacosx-version-min=14.0 -fvisibility=hidden soundsim/bridge.c soundsim/target/release/libcutup_sound.a -o game/sound/libcutup_sound.dylib
codesign -s - -f game/sound/libcutup_sound.dylib 2>/dev/null
