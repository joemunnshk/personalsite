#!/bin/sh
# Bump the cache-busting version on CSS/JS links so visitors get fresh files after a push.
cd "$(dirname "$0")" || exit 1
V=$(date +%Y%m%d%H%M)
for f in *.html; do
  sed -i '' -E "s#assets/style\.css(\?v=[0-9]+)?\"#assets/style.css?v=$V\"#; s#assets/site\.js(\?v=[0-9]+)?\"#assets/site.js?v=$V\"#; s#assets/filters\.js(\?v=[0-9]+)?\"#assets/filters.js?v=$V\"#; s#assets/fonts\.css(\?v=[0-9]+)?\"#assets/fonts.css?v=$V\"#" "$f"
done
echo "bumped to $V"
# Articles: rebuild the Writing pages from articles/*.md
node scripts/articles.mjs || { echo "Fix the article above before pushing."; exit 1; }
# Safety check: fails if a photo still carries location data, a link is broken, etc. Don't push until it passes.
node scripts/check.mjs || { echo "Fix the errors above before pushing."; exit 1; }
