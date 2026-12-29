#!/bin/sh
# Makes the car models and the car and road pictures smaller without changing a single dot (alpha holds data there, so also under see-through dots).
# Run after a tool or an editor wrote a new .png or car.glb into one of these folders: the game loads only the packed ones. Needs cwebp.
cd "$(dirname "$0")/../public" || exit 1
for f in rx7/tex/*.png cop/tex/*.png tokyo/*.png; do
  [ -f "$f" ] || continue
  cwebp -quiet -lossless -exact -z 9 "$f" -o "${f%.png}.webp" && rm "$f"
done
for f in rx7/car.glb cop/car.glb; do
  [ -f "$f" ] && gzip -9 -n -c "$f" > "$f.packed" && rm "$f"
done
exit 0
