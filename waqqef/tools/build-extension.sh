#!/bin/sh
# Puts the browser extension together from the shared engine, words and list
set -e; mkdir -p "${1:-/tmp/waqqef-extension}"; out=$(cd "${1:-/tmp/waqqef-extension}" && pwd); cd "$(dirname "$0")/.."; rm -rf "$out"; mkdir -p "$out/data" "$out/fonts"
cp extension/* core.js text.js "$out/"; cp data/reported.bin "$out/data/"; cp fonts/kufi-arabic.woff2 fonts/LICENSE.txt "$out/fonts/"; echo "$out"
