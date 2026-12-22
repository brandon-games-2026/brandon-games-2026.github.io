#!/bin/sh
set -eu
cd "$(dirname "$0")"
for file in game.js render.js ui.js audio.js; do node --check "$file"; done
mkdir -p dist/scrap-ascension
cp -R NOTICES.md index.html style.css game.js render.js ui.js audio.js assets dist/scrap-ascension/
