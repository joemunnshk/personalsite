#!/usr/bin/env node
// Pre-publish check for the site. Run by ./bump.sh; stops the bump if anything is an error.
//   node scripts/check.mjs
// Errors (block publishing):
//   - a published image still carries EXIF/GPS (originals from the phone include map locations)
//   - a page links to a local file or image that doesn't exist
//   - a pet thumbnail has no full-size copy (thumbs/NAME.jpg needs NAME.jpg)
//   - pages load different CSS/JS versions (stale styles for some visitors)
// Warnings (worth a look):
//   - an image file no page uses
//   - page text mentions a photo that is no longer on the page (e.g. "Doctor Doom" after minton-doom.jpg came off)
//   - placeholder wording ("goes here", "TODO", "lorem")
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES = ['', 'writing/'].flatMap((d) => (existsSync(join(ROOT, d)) ? readdirSync(join(ROOT, d)).filter((f) => f.endsWith('.html')).map((f) => d + f) : []));
const errors = [], warnings = [];
const err = (m) => errors.push(m), warn = (m) => warnings.push(m);

// Placeholders the owner has chosen to keep on the live site.
const ALLOWED_PLACEHOLDERS = ['Shelf photo goes here'];
// Words that describe a photo, for each image name part, when the name alone isn't the word people write.
const PHOTO_WORDS = { doom: ['Doctor Doom'], 'birthday-hat': ['party hat'], bowtie: ['bow tie'] };

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

// 1. No EXIF / GPS in any published image
function hasExif(buf, ext) {
  if (ext === '.jpg' || ext === '.jpeg') {
    let i = 2;
    while (i < buf.length - 4 && buf[i] === 0xff) {
      const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
      if (marker === 0xe1 && buf.toString('latin1', i + 4, i + 8) === 'Exif') return true;
      if (marker === 0xda) break; // start of image data
      i += 2 + len;
    }
    return false;
  }
  if (ext === '.png') return buf.includes(Buffer.from('eXIf'));
  if (ext === '.webp') return buf.includes(Buffer.from('EXIF'));
  return false;
}
const images = walk(join(ROOT, 'assets/img')).filter((p) => /\.(jpe?g|png|webp)$/i.test(p));
for (const p of images) if (hasExif(readFileSync(p), extname(p).toLowerCase())) err(`${relative(ROOT, p)} still has EXIF data (may include GPS location). Re-save it without metadata.`);

// 2. Local links and images exist; collect what pages use
const used = new Set(), versions = new Map();
const pageText = {};
for (const page of PAGES) {
  const html = readFileSync(join(ROOT, page), 'utf8');
  const visible = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  pageText[page] = visible.replace(/<[^>]+>/g, ' ');
  for (const [, url] of visible.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)) {
    if (/^(https?:|mailto:|data:|\/\/)/.test(url) || url === '') continue;
    const file = url.replace(/^\//, '');
    used.add(file);
    if (!existsSync(join(ROOT, file))) err(`${page} links to ${url}, which doesn't exist.`);
  }
  for (const [, asset, v] of html.matchAll(/assets\/(style\.css|site\.js|filters\.js|fonts\.css)\?v=(\d+)/g)) {
    versions.set(asset, (versions.get(asset) || new Set()).add(v));
  }
}
for (const [asset, vs] of versions) if (vs.size > 1) err(`Pages load ${vs.size} different versions of ${asset}. Run ./bump.sh.`);

// 3. Pet thumbnails need their full-size copy
for (const p of images.filter((p) => p.includes('/thumbs/'))) {
  const full = p.replace('/thumbs/', '/');
  if (!existsSync(full)) err(`${relative(ROOT, p)} has no full-size copy at ${relative(ROOT, full)}.`);
}

// 4. Unused images, and text that still describes a photo that is gone
const scriptRefs = readFileSync(join(ROOT, 'assets/site.js'), 'utf8') + readFileSync(join(ROOT, 'site.webmanifest'), 'utf8');
const allText = Object.values(pageText).join(' ');
for (const p of images) {
  const rel = relative(ROOT, p);
  const isThumbOrFull = used.has(rel) || used.has(rel.replace('assets/img/', 'assets/img/thumbs/'));
  const referenced = isThumbOrFull || scriptRefs.includes(rel) || PAGES.some((pg) => readFileSync(join(ROOT, pg), 'utf8').includes(rel));
  if (referenced || /\/(logos|wants)\//.test(rel) || /(og|icon-|favicon|apple-touch|joe)\b/.test(rel)) continue;
  if (rel.includes('/thumbs/')) continue; // reported once, via the full-size file
  warn(`${rel} isn't shown on any page.`);
  const part = rel.split('/').pop().replace(/\.\w+$/, '').replace(/^(special|minton)-/, '');
  const words = PHOTO_WORDS[part] || [part.replace(/-/g, ' ')];
  for (const w of words) if (w.length > 3 && new RegExp(`\\b${w}\\b`, 'i').test(allText)) warn(`  ...but the text still mentions "${w}". Check the copy doesn't describe a photo that's gone.`);
}

// 5. Placeholder wording
for (const [page, text] of Object.entries(pageText)) {
  for (const m of text.matchAll(/[^.]*\b(goes here|TODO|lorem ipsum|placeholder)\b[^.]*/gi)) {
    const line = m[0].trim();
    if (!ALLOWED_PLACEHOLDERS.some((a) => line.includes(a))) warn(`${page}: placeholder text "${line.slice(0, 80)}"`);
  }
}

for (const w of warnings) console.log(`warning  ${w}`);
for (const e of errors) console.log(`ERROR    ${e}`);
console.log(`\n${errors.length} error(s), ${warnings.length} warning(s) across ${PAGES.length} pages and ${images.length} images.`);
process.exit(errors.length ? 1 : 0);
