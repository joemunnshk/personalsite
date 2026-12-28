# Joe Munns — personal site

Plain HTML/CSS/JS, no build step. Hosted on GitHub Pages at https://joemunns.co.uk/

- `index.html` home · `work.html` career and Packs API contact (`about.html` and `career.html` redirect here) · `collectibles.html` · `pets.html` · `404.html`
- `assets/style.css` colours (warm charcoal and presidential red) and layout; dark/light tokens at the top
- `assets/site.js` shared nav, footer, theme toggle, tabs, carousels, card-grid "Show all", photo filters and lightbox
- `assets/img/` photos. Pet photos live in `thumbs/` (640px) with the full-size copy one level up; the lightbox swaps between them
- `favicon.ico`, `assets/img/favicon-32.png`, `apple-touch-icon.png`, `icon-192/512.png` and four 1200×630 share cards in `assets/img/og*.jpg`. To regenerate these assets, run `node scripts/render-brand.cjs` with Playwright and its Firefox binary installed.

Articles: `articles/NAME.md` becomes `/writing/NAME.html` (format at the top of `scripts/articles.mjs`). Unfinished ones go in `drafts/`, which git ignores because this repo is public; `node scripts/articles.mjs --preview` shows them at /preview/writing.html.

Preview locally: `python3 -m http.server 4321` then open http://localhost:4321

Run `./bump.sh` before every push: it refreshes the cache-busting versions and then runs `scripts/check.mjs`, which fails if a photo still carries EXIF/GPS data, a link or image is missing, or a pet thumbnail has no full-size copy. It also warns about unused images, text that still describes a removed photo, and placeholder wording.
