#!/bin/zsh
# Runs the game with real graphics in a window meant to sit outside the screen.
# IT STILL SHOWS UP on the owner's screen. Only run it after the owner said yes to that very run: OK_TO_SHOW=yes tools/hidden.sh ...
#   tools/hidden.sh <log file> <seconds to wait at most> [engine options --] game options      e.g. tools/hidden.sh /tmp/a.txt 40 --auto=20
[[ $OK_TO_SHOW == yes ]] || { echo "This opens a window on the screen. Ask the owner first."; exit 1; }
cd "$(dirname "$0")/.."
LOG=$1; MOST=$2; shift 2; rm -f "$LOG"
printf '[display]\nwindow/size/no_focus=true\nwindow/size/borderless=true\nwindow/size/initial_position_type=0\nwindow/size/initial_position=Vector2i(-6000, 200)\n[debug]\nfile_logging/enable_file_logging=false\n' > game/override.cfg
open -g -n -a /Applications/Godot.app --stdout "$LOG" --stderr "$LOG" --args --path "$PWD/game" ${=ENGINE} -- "$@"
for i in {1..$MOST}; do sleep 1; grep -qE "^LATE|handle_crash" "$LOG" 2>/dev/null && break; done
for i in {1..8}; do pgrep -f "Godot --path $PWD/game" >/dev/null || break; sleep 1; done; rm -f game/override.cfg
P=$(pgrep -f "Godot --path $PWD/game" | head -1); [[ -n $P ]] && { echo "did not quit by itself, stopped"; kill $P; }
grep -vE "^\s*$" "$LOG" | tail -${LINES_SHOWN:-12}
