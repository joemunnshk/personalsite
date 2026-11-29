#!/bin/sh
# Bump the cache-busting version on CSS/JS links so visitors get fresh files after a push.
cd "$(dirname "$0")" || exit 1
V=$(date +%Y%m%d%H%M)
for f in *.html; do
  sed -i '' -E "s#assets/style\.css(\?v=[0-9]+)?\"#assets/style.css?v=$V\"#; s#assets/site\.js(\?v=[0-9]+)?\"#assets/site.js?v=$V\"#" "$f"
done
echo "bumped to $V"
