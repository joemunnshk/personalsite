#!/usr/bin/env node
// Turns articles/*.md into web pages. Run by ./bump.sh, so publishing = put the file in articles/, then bump and push.
//   node scripts/articles.mjs            articles/ -> writing.html, writing/NAME.html, writing/feed.xml, sitemap, menu
//   node scripts/articles.mjs --preview  drafts/ + articles/ -> preview/ (git-ignored; open /preview/writing.html)
// The repo is public: unfinished writing stays in drafts/, which git ignores.
//
// Each file starts with:
//   ---
//   title: The title
//   date: 2026-12-21
//   updated: 2027-01-04     (optional)
//   summary: One sentence for the list, search results and link previews.
//   image: assets/img/writing/photo.jpg   (optional, used in link previews)
//   ---
// Then plain paragraphs, with ## headings, **bold**, *italic*, [links](https://...), > quotes, - lists, 1. lists,
// --- breaks, and ![description](assets/img/writing/photo.jpg "Optional caption").
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://joemunns.co.uk';
const preview = process.argv.includes('--preview');
const OUT = preview ? join(ROOT, 'preview') : ROOT, BASE = preview ? '/preview' : '';
const INTRO = 'Thoughts on collecting, work and whatever else I\'m into.';
const version = (readFileSync(join(ROOT, 'index.html'), 'utf8').match(/style\.css\?v=(\d+)/) || [])[1] || '1';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const local = (u) => (/^(https?:|mailto:|#|\/)/.test(u) ? u : '/' + u);
const safe = (u) => /^(https?:|mailto:|#|\/|[\w.-]+(\/|\.|$))/.test(u) && !/^(javascript|data):/i.test(u);
const day = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const inline = (text) => esc(text)
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => (safe(u) ? `<a href="${local(u)}">${t}</a>` : t))
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');

function size(src) { // width/height from the JPEG or PNG, so the page doesn't jump while photos load
  const p = join(ROOT, src.replace(/^\//, ''));
  if (!existsSync(p)) return '';
  const b = readFileSync(p);
  if (b.readUInt32BE(0) === 0x89504e47) return ` width="${b.readUInt32BE(16)}" height="${b.readUInt32BE(20)}"`;
  for (let i = 2; i < b.length - 9 && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) {
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return ` width="${b.readUInt16BE(i + 7)}" height="${b.readUInt16BE(i + 5)}"`;
  }
  return '';
}

function toHtml(md) {
  return md.trim().split(/\n\s*\n/).map((block) => {
    const b = block.trim(), lines = b.split('\n');
    const img = b.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (img) return `<figure><img src="${local(img[2])}" alt="${esc(img[1])}"${size(img[2])} loading="lazy">${img[3] ? `<figcaption>${inline(img[3])}</figcaption>` : ''}</figure>`;
    const h = b.match(/^(#{2,3})\s+(.+)$/);
    if (h) return `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`;
    if (/^---+$/.test(b)) return '<hr>';
    if (lines.every((l) => /^>/.test(l))) return `<blockquote><p>${inline(lines.map((l) => l.replace(/^>\s?/, '')).join(' '))}</p></blockquote>`;
    if (lines.every((l) => /^[-*]\s/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2).trim())}</li>`).join('')}</ul>`;
    if (lines.every((l) => /^\d+\.\s/.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\.\s+/, ''))}</li>`).join('')}</ol>`;
    return `<p>${inline(lines.join(' '))}</p>`;
  }).join('\n    ');
}

function load(dir, draft) {
  const full = join(ROOT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full).filter((f) => f.endsWith('.md')).map((f) => {
    const m = readFileSync(join(full, f), 'utf8').replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) throw new Error(`${dir}/${f}: needs the title/date/summary block at the top.`);
    const a = Object.fromEntries(m[1].split('\n').filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim().replace(/^"(.*)"$/, '$1')]));
    for (const k of ['title', 'date', 'summary']) if (!a[k]) throw new Error(`${dir}/${f}: "${k}" is missing.`);
    for (const k of ['date', 'updated']) if (a[k] && !(/^\d{4}-\d\d-\d\d$/.test(a[k]) && !isNaN(Date.parse(a[k])))) throw new Error(`${dir}/${f}: ${k} should look like 2026-12-21.`);
    const slug = f.slice(0, -3);
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`${dir}/${f}: use lowercase letters, numbers and hyphens in the file name; it becomes the address.`);
    const words = m[2].split(/\s+/).filter(Boolean).length;
    return { ...a, slug, draft, html: toHtml(m[2]), minutes: Math.max(1, Math.round(words / 220)) };
  });
}

const articles = [...load('articles', false), ...(preview ? load('drafts', true) : [])]
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

const head = ({ title, desc, path, image, article }) => `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Joe Munns</title>${preview ? '\n<meta name="robots" content="noindex">' : ''}
<meta name="author" content="Joe Munns">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<link rel="alternate" type="application/rss+xml" title="Joe Munns: Writing" href="${SITE}/writing/feed.xml">
<meta property="og:type" content="${article ? 'article' : 'website'}">
<meta property="og:site_name" content="Joe Munns">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}/${(image || 'assets/img/og.jpg?v=20261228-red').replace(/^\//, '')}">${article ? `
<meta property="article:published_time" content="${article.date}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@joemunnshk">
<meta name="theme-color" content="#151413" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#fafaf8" media="(prefers-color-scheme: light)">
<script>(function(){try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')}catch(e){document.documentElement.dataset.theme='dark'}})();</script>
<link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/fonts.css?v=${version}">
<link rel="stylesheet" href="/assets/style.css?v=${version}">
<link rel="icon" href="/favicon.ico?v=20261228-red" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32.png?v=20261228-red">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png?v=20261228-red">
<link rel="manifest" href="/site.webmanifest?v=20261228-red">${article ? `
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: article.title, description: article.summary, datePublished: article.date, dateModified: article.updated || article.date, url: SITE + path, author: { '@type': 'Person', '@id': SITE + '/#joe', name: 'Joe Munns', url: SITE + '/' } }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body data-page="writing">
<a class="skip" href="#main">Skip to content</a>
<!-- Made by scripts/articles.mjs. Edit the .md file in articles/, not this page. -->
`;
const foot = `<script src="/assets/site.js?v=${version}"></script>
</body>
</html>
`;

const listPage = () => head({ title: 'Writing', desc: INTRO, path: '/writing.html' }) + `<main id="main">
  <header class="hello">
    <h1>Writing</h1>
    <p>${esc(INTRO)}</p>
  </header>
  <ul class="rows posts">
${articles.map((a) => `    <li><a class="row" href="${BASE}/writing/${a.slug}.html">
      <div><h2>${esc(a.title)}</h2><p>${esc(a.summary)}</p></div>
      <span class="meta">${a.draft ? 'Draft' : `<time datetime="${a.date}">${day(a.date)}</time>`}</span></a></li>`).join('\n')}
  </ul>
</main>
` + foot;

const articlePage = (a, i) => {
  const older = articles[i + 1];
  return head({ title: a.title, desc: a.summary, path: `/writing/${a.slug}.html`, image: a.image, article: a }) + `<main id="main">
  <article class="post">
    <p class="post-back"><a href="${BASE}/writing.html">Writing</a></p>
    <h1>${esc(a.title)}</h1>
    <p class="post-meta">${a.draft ? 'Draft · ' : ''}<time datetime="${a.date}">${day(a.date)}</time> · ${a.minutes} min read${a.updated ? ` · Updated <time datetime="${a.updated}">${day(a.updated)}</time>` : ''}</p>
    <div class="post-body">
    ${a.html}
    </div>
  </article>
  <p class="post-end">Thoughts? Tell me on <a href="https://x.com/joemunnshk">X</a> or <a href="https://www.linkedin.com/in/joe-munns/">LinkedIn</a>.</p>${older ? `
  <ul class="rows posts"><li><a class="row" href="${BASE}/writing/${older.slug}.html"><div><h2>${esc(older.title)}</h2><p>${esc(older.summary)}</p></div><span class="meta">Read next</span></a></li></ul>` : ''}
</main>
` + foot;
};

const feed = () => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Joe Munns: Writing</title><link>${SITE}/writing.html</link><description>${esc(INTRO)}</description><language>en-gb</language>
${articles.map((a) => `<item><title>${esc(a.title)}</title><link>${SITE}/writing/${a.slug}.html</link><guid>${SITE}/writing/${a.slug}.html</guid><pubDate>${new Date(a.date + 'T00:00:00Z').toUTCString()}</pubDate><description>${esc(a.summary)}</description></item>`).join('\n')}
</channel></rss>
`;

rmSync(join(OUT, 'writing'), { recursive: true, force: true });
rmSync(join(OUT, 'writing.html'), { force: true });
if (articles.length) {
  mkdirSync(join(OUT, 'writing'), { recursive: true });
  writeFileSync(join(OUT, 'writing.html'), listPage());
  articles.forEach((a, i) => writeFileSync(join(OUT, 'writing', a.slug + '.html'), articlePage(a, i)));
  if (!preview) writeFileSync(join(OUT, 'writing', 'feed.xml'), feed());
}
if (!preview) {
  // Menu: Writing appears once there is something to read.
  const js = join(ROOT, 'assets/site.js'), src = readFileSync(js, 'utf8');
  const next = src.replace(/const HAS_WRITING = (true|false);/, `const HAS_WRITING = ${articles.length > 0};`);
  if (next !== src) writeFileSync(js, next);
  // Sitemap: replace the writing entries, leave the rest alone.
  const sm = join(ROOT, 'sitemap.xml'), xml = readFileSync(sm, 'utf8').replace(/ *<url><loc>[^<]*\/writing[^\n]*\n/g, '');
  const urls = articles.length ? [['/writing.html', articles.map((a) => a.updated || a.date).sort().pop()], ...articles.map((a) => [`/writing/${a.slug}.html`, a.updated || a.date])] : [];
  const out = xml.replace('</urlset>', urls.map(([p, d]) => `  <url><loc>${SITE}${p}</loc><lastmod>${d}</lastmod></url>\n`).join('') + '</urlset>');
  if (out !== readFileSync(sm, 'utf8')) writeFileSync(sm, out);
}
console.log(`${articles.length} article(s)${preview ? ' in preview: /preview/writing.html' : ''}`);
