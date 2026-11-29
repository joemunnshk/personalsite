# Joe Munns — personal site

Plain HTML/CSS/JS, no build step. Hosted on GitHub Pages at https://joemunnshk.github.io/personalsite/

- `index.html` home · `work.html` career and Packs API contact (`about.html` and `career.html` redirect here) · `collectibles.html` · `pets.html` · `404.html`
- `assets/style.css` colours (Collector Crypt palette) and layout; dark/light tokens at the top
- `assets/site.js` shared nav, footer, theme toggle, tabs, carousels, card-grid "Show all", photo filters and lightbox
- `assets/img/` photos. Pet photos live in `thumbs/` (640px) with the full-size copy one level up; the lightbox swaps between them
- `favicon.ico`, `assets/img/favicon-32.png`, `apple-touch-icon.png`, `icon-192/512.png` and the 1200×630 share card `og.jpg`

Preview locally: `python3 -m http.server 4321` then open http://localhost:4321

Run `./bump.sh` before pushing CSS or JS changes so visitors don't get stale cached files.
