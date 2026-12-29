// Run with Playwright and its Firefox binary installed. No server or remote assets.
const { firefox } = require('playwright');
const { writeFileSync } = require('node:fs');
const path = require('node:path');

async function render(browser) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://site.test') return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname) });
  });
  const save = (name, bytes) => writeFileSync(path.join(__dirname, '..', name), bytes);
  for (const name of ['', 'work', 'collectibles', 'vibe-coding', 'pets']) {
    const template = name === 'pets' ? 'og-pets.html' : 'og.html?page=' + name;
    await page.goto('http://site.test/scripts/' + template);
    await page.evaluate(() => document.fonts.ready);
    if (await page.evaluate(() => [...document.images].some(img => !img.naturalWidth))) throw Error('Missing photo');
    save('assets/img/og' + (name ? '-' + name : '') + '.jpg', await page.screenshot({ type: 'jpeg', quality: 92 }));
  }

  await page.setContent(`<link rel="stylesheet" href="/assets/fonts.css">
    <style>body{margin:0;display:grid;place-items:center;background:#a51920;color:white;
    font:700 54vw/1 Inter,sans-serif;letter-spacing:-.07em;padding-right:3vw;height:100vw}</style>JM`);
  const icons = [];
  for (const size of [16, 32, 48, 180, 192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot();
    if (size <= 48) icons.push({ size, png });
    if (size >= 180 || size === 32) {
      const name = size === 180 ? 'apple-touch-icon' : size === 32 ? 'favicon-32' : 'icon-' + size;
      save('assets/img/' + name + '.png', png);
    }
  }
  // ICO directory followed by the original PNG data at each tab size.
  const header = Buffer.alloc(6 + 16 * icons.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(icons.length, 4);
  let offset = header.length;
  icons.forEach(({ size, png }, i) => {
    const start = 6 + i * 16;
    header[start] = header[start + 1] = size;
    header.writeUInt16LE(1, start + 4);
    header.writeUInt16LE(32, start + 6);
    header.writeUInt32LE(png.length, start + 8);
    header.writeUInt32LE(offset, start + 12);
    offset += png.length;
  });
  save('favicon.ico', Buffer.concat([header, ...icons.map(icon => icon.png)]));
}

firefox.launch().then(browser => render(browser).finally(() => browser.close()));
