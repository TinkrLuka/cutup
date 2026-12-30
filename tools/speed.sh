#!/bin/zsh
# How long one picture takes, without a window: tools/speed.sh <piece> <size> [more arguments for the game]
cd "${0:A:h}/.."; p=$1; s=$2; shift 2
perl -e 'alarm 40; exec @ARGV' python3 tools/unseen.py --size $s --limit 35 -- --piece=$p --at=300 --auto=3 --seed=4 "$@" 2>&1 | grep -iE "error|pictures"
