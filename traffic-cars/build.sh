#!/bin/zsh
# ./build.sh [car] : builds near and far models and pictures into out/, then checks them. Headless.
cd "$(dirname "$0")"; CAR=${1:-crown-comfort} WAIT=${WAIT:-300} node shoot.mjs glb info joins && node check.mjs ${1:-crown-comfort}
