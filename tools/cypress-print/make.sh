#!/bin/bash
# Makes the cypress grove theme's pictures from the sweater's own print:
#   public/assets/cypress-print.png   the background tile (white ink, alpha)
#   public/assets/cypress-dagger.png  the menu's dagger
#   public/assets/cypress-dots.png    the speckled divider
#
#   tools/cypress-print/make.sh                  lay out the tile from motifs/
#   tools/cypress-print/make.sh cut FRONT BACK   first lift motifs/ out of two
#       photos of the sweater (FRONT: flat on a hanger, BACK: worn, from behind)
#
# How: `ink` separates the black print from the unevenly lit fabric (the
# fabric's brightness is estimated with a wide max filter; ink is whatever is
# much darker than that), keeping its soft edges. `cut` lifts one motif out of
# that: a crop, neighbours blanked out, nearby strokes grouped, optionally
# turned. `tile` scatters the motifs over a seamless tile (print.json: place,
# turn, size), sets the words in Helvetica like the sweater's, sprays specks
# and wears the ink as if washed many times. Swift, so macOS only.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE"
# (on a Mac where Xcode's licence hasn't been accepted, the command line tools still work)
if [ -z "${DEVELOPER_DIR:-}" ] && [ -d /Library/Developer/CommandLineTools ]; then
  export DEVELOPER_DIR=/Library/Developer/CommandLineTools
fi
BIN="$(mktemp -d)"
trap 'rm -rf "$BIN"' EXIT
for t in ink cut tile; do swiftc -O -o "$BIN/$t" src/img.swift "src/$t/main.swift"; done

if [ "${1:-}" = cut ]; then
  sips -s format png "$2" --out "$BIN/front.png" >/dev/null
  sips -s format png "$3" --out "$BIN/back.png" >/dev/null
  "$BIN/ink" "$BIN/front.png" "$BIN/f" 28 .30 .60 7 150 >/dev/null
  "$BIN/ink" "$BIN/back.png" "$BIN/b" 30 .30 .60 8 200 >/dev/null
  F="$BIN/f-alpha.png" B="$BIN/b-alpha.png"
  # source x y w h, how near strokes group, seeds (or the biggest group), rects to blank, turn
  "$BIN/cut" "$B" motifs/b-dagger 450 425 155 310 3 big
  "$BIN/cut" "$B" motifs/b-rosaryhand 572 478 195 180 4 big
  "$BIN/cut" "$B" motifs/b-smalldagger 400 595 82 180 3 big "0,0,14,180"
  "$BIN/cut" "$B" motifs/b-hand1 528 628 80 82 3 big "62,0,18,82"
  "$BIN/cut" "$B" motifs/b-smallclaw 385 855 70 100 3 big "45,0,25,25"
  "$BIN/cut" "$B" motifs/b-hand4 248 608 80 78 3 big "0,66,80,12"
  "$BIN/cut" "$B" motifs/navdagger 450 500 155 240 3 big "" -90 3
  "$BIN/cut" "$F" motifs/f-rosaryhand 362 312 170 135 4 big
  "$BIN/cut" "$F" motifs/f-brachand 96 345 140 185 4 big
  "$BIN/cut" "$F" motifs/f-smalldagger 220 478 108 142 3 big
  "$BIN/cut" "$F" motifs/f-claw 296 556 142 198 4 "40,150;90,40" "100,60,42,140"
  "$BIN/cut" "$F" motifs/f-is 420 474 88 66 10 big
  "$BIN/cut" "$F" motifs/f-hand3 230 790 76 78 3 big
  "$BIN/cut" "$F" motifs/f-hand4 366 722 72 76 3 big
  "$BIN/cut" "$F" motifs/f-smallclaw 288 738 64 74 3 big
  rm -f motifs/*-view.png
fi

"$BIN/tile" print.json
"$BIN/tile" dots.json
cp motifs/navdagger.png ../../public/assets/cypress-dagger.png
