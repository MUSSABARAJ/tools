#!/bin/sh
# Puts the public files in _site, with a service worker that knows this version and its files.
set -e
cd "$(dirname "$0")"; rm -rf _site; mkdir _site
cp -r index.html og.png sw.js speak circle toolbox paid-twice digits baytna _site/
cd _site
base=https://mussabaraj.github.io/tools
{ echo '<?xml version="1.0" encoding="UTF-8"?>'; echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  for d in "" baytna/ speak/ circle/ toolbox/ paid-twice/ digits/; do echo "  <url><loc>$base/$d</loc></url>"; done; echo '</urlset>'; } > sitemap.xml
# Not needed offline: sharing pictures, licences, the toolbox's own offline copy, and baytna, which keeps its own
files=$(find . -type f ! -path './baytna/*' ! -name og.png ! -name LICENSE.txt ! -name offline.html ! -name sw.js ! -name sitemap.xml | sort | sed "s#index\.html\$##; s#.*#'&',#" | tr -d '\n')
version=$(find . -type f | sort | xargs cat | sha256sum | cut -c1-12)
sed "s#/\*FILES\*/#$files#; s#VERSION#$version#" sw.js > sw.tmp && mv sw.tmp sw.js
