#!/usr/bin/env bash
# Fetch background sound libraries (Mixkit free sound effects, Mixkit License: free for commercial video, no attribution).
# Animal calls, sea/water and environment beds. Run once per fresh container. Files go to assets/sfx/<category>/ (not in git).
set -e
cd "$(dirname "$0")/.."
UA="Mozilla/5.0"
fetch_cat() { # category, max files
  local cat=$1 max=$2; local dir="assets/sfx/$cat"; mkdir -p "$dir"
  curl -s -m 30 -A "$UA" "https://mixkit.co/free-sound-effects/$cat/" \
    | grep -o 'sfx/[0-9]*/[0-9]*-preview\.mp3' | sort -u | head -n "$max" \
    | while read -r p; do id=$(basename "$p" -preview.mp3); f="$dir/$id.mp3"
        [ -s "$f" ] || curl -s -m 60 -A "$UA" -o "$f" "https://assets.mixkit.co/active_storage/$p" || rm -f "$f"; done
  echo "$cat: $(ls "$dir" | wc -l) files"
}
fetch_cat cow 12
fetch_cat chicken 4
fetch_cat horse 8
fetch_cat dog 6
fetch_cat sea 10
fetch_cat waves 8
fetch_cat water 10
fetch_cat ambience 10
fetch_cat wind 8
fetch_cat forest 8
fetch_cat bird 8
fetch_cat rain 8
fetch_cat bubbles 8   # aquarium beds (goldfish video): idx 2 = 1321 "Deep water bubbles"
fetch_cat sheep 4   # sheep bleats (sheep_thorns line 4); the plan skips the call if the category is empty
# street bed (gas station video): Mixkit 2465 "Urban ambient sound"
mkdir -p assets/sfx/street; [ -s assets/sfx/street/2465.mp3 ] || curl -s -m 60 -A "$UA" -o assets/sfx/street/2465.mp3 "https://assets.mixkit.co/active_storage/sfx/2465/2465-preview.mp3" || true
# cane juice shop (2026-12-06): Mixkit 2745 "Low drone engine hum" (press motor), 41 "Large fly buzzing", 2834 "Dropping ice into a glass",
# 2826 "Pouring water in a glass", 3207 "Soft slurp". idx = position in the sorted folder.
for p in motor/2745 fly/41 drink/2826 drink/2834 drink/3207; do c=${p%/*}; id=${p#*/}; mkdir -p assets/sfx/$c
  [ -s assets/sfx/$c/$id.mp3 ] || curl -s -m 60 -A "$UA" -o assets/sfx/$c/$id.mp3 "https://assets.mixkit.co/active_storage/sfx/$id/$id-preview.mp3" || true; done
# ostrich farm (2026-12-06): Mixkit 2980 metal hit (fence knock-down, bucket kick). idx = position in the sorted folder.
mkdir -p assets/sfx/hit; [ -s assets/sfx/hit/2980.mp3 ] || curl -s -m 60 -A "$UA" -o assets/sfx/hit/2980.mp3 "https://assets.mixkit.co/active_storage/sfx/2980/2980-preview.mp3" || true
