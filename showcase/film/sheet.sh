#!/usr/bin/env bash
# Draws stills at the given seconds and tiles them four to a sheet, for review.
#   bash sheet.sh 1.5 4.4 6.2 7.3 8.9    -> out/sheet-1.jpg, out/sheet-2.jpg, ...
set -e
cd "$(dirname "$0")"
rm -f out/still-*.png out/sheet-*.jpg
times=$(IFS=,; echo "$*")
node render.mjs --stills "$times" ${PAGE:+--page "$PAGE"} 2>&1 | grep -v 404 | grep -v '^still' || true
cd out
files=(still-*.png)
n=1; i=0
while [ $i -lt ${#files[@]} ]; do
  a=${files[$i]}; b=${files[$((i+1))]:-$a}; c=${files[$((i+2))]:-$a}; d=${files[$((i+3))]:-$a}
  ffmpeg -y -loglevel error -i "$a" -i "$b" -i "$c" -i "$d" -filter_complex "[0:v][1:v]hstack[x];[2:v][3:v]hstack[y];[x][y]vstack,scale=1920:-1" -frames:v 1 -q:v 3 "sheet-$n.jpg"
  n=$((n+1)); i=$((i+4))
done
ls sheet-*.jpg
