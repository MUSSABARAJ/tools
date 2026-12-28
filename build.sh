#!/bin/sh
# Puts the public files in _site, with a service worker that knows this version and its files.
set -e
cd "$(dirname "$0")"; rm -rf _site; mkdir _site
cp -r index.html og.png sw.js speak circle toolbox paid-twice digits baytna waqqef _site/
sh waqqef/tools/build-extension.sh _site/waqqef-extension; (cd _site && zip -qr waqqef/waqqef-extension.zip waqqef-extension && rm -r waqqef-extension waqqef/extension waqqef/tools)
cd _site
base=https://mussabaraj.github.io/tools
{ echo '<?xml version="1.0" encoding="UTF-8"?>'; echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  for d in "" baytna/ speak/ circle/ toolbox/ paid-twice/ digits/ waqqef/; do echo "  <url><loc>$base/$d</loc></url>"; done; echo '</urlset>'; } > sitemap.xml
# waqqef's list of reported sites changes daily, so sw.js keeps it apart and it does not count as a new version
# Not needed offline: sharing pictures, licences, the toolbox's own offline copy, and baytna, which keeps its own
files=$(find . -type f ! -path './baytna/*' ! -path './waqqef/data/*' ! -name '*.zip' ! -name og.png ! -name LICENSE.txt ! -name offline.html ! -name sw.js ! -name sitemap.xml | sort | sed "s#index\.html\$##; s#.*#'&',#" | tr -d '\n')
version=$(find . -type f ! -path './waqqef/data/*' ! -name '*.zip' | sort | xargs cat | sha256sum | cut -c1-12)
sed "s#/\*FILES\*/#$files#; s#VERSION#$version#" sw.js > sw.tmp && mv sw.tmp sw.js
