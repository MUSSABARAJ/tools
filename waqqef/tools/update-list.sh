#!/bin/sh
# Downloads today's reported phishing hosts and the most visited sites, then rebuilds data/reported.bin
set -e; cd "$(dirname "$0")/.."; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
base=https://raw.githubusercontent.com/Phishing-Database/Phishing.Database/master/phishing-domains-ACTIVE
for f in $(curl -fsSL "$base/phishing-domains-ACTIVE.manifest.txt" | grep -Eo '^phishing-domains-ACTIVE[0-9]+\.txt' | sort -u); do curl -fsSL --retry 3 -o "$tmp/$f" "$base/$f"; done
curl -fsSL --retry 3 -o "$tmp/top.zip" https://s3-us-west-1.amazonaws.com/umbrella-static/top-1m.csv.zip; unzip -oq "$tmp/top.zip" -d "$tmp/top"
node tools/build-list.js "$tmp" "$(ls "$tmp"/top/*.csv)"
