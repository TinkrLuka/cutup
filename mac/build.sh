#!/bin/sh
# The whole game as a Mac app: ./mac/build.sh  ->  build/mac/Cutup.app
set -e
cd "$(dirname "$0")/.."
(cd browser && npx tsc --noEmit && npx vite build --outDir ../build/web --emptyOutDir --logLevel error)
A=build/mac/Cutup.app/Contents
mkdir -p "$A/MacOS" "$A/Resources"
rsync -a --delete build/web/ "$A/Resources/web/"
xcrun swiftc -O -swift-version 5 mac/main.swift -o "$A/MacOS/Cutup"
cp mac/Info.plist "$A/Info.plist"
[ -f mac/Cutup.icns ] && cp mac/Cutup.icns "$A/Resources/"
codesign --force --sign - build/mac/Cutup.app
echo built build/mac/Cutup.app
