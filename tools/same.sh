#!/bin/zsh
# Is it still the same picture as in the browser game? Pictures of six spots without a window, then how alike they are in decibel (above 36: only the grain differs).
cd "${0:A:h}/.."; mkdir -p build/pics; l=()
for a in "0 300" "1 30" "2 900" "3 1500" "4 300" "6 700"; do set -- ${=a}; n=$PWD/build/pics/r$1; l+=$n
  perl -e 'alarm 40; exec @ARGV' python3 tools/unseen.py --limit 35 -- --sharp --bare --piece=$1 --at=$2 --no-traffic --shot=$n.png 2>&1 | grep -i error | head -2; done
perl -e 'alarm 100; exec @ARGV' node tools/twin.mjs $l >/dev/null 2>&1; bad=0
for n in $l; do v=$(ffmpeg -i $n-browser.png -i $n.png -lavfi "[0]format=gbrp[a];[1]format=gbrp[b];[a][b]psnr" -f null - 2>&1 | grep -o "average:[0-9.]*" | cut -d: -f2); echo ${n:t} $v; (( v < 36 )) && bad=1; done
exit $bad
