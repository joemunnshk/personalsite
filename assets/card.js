// Rookie card maker. Everything is drawn on one canvas in the visitor's browser: nothing is uploaded.
// The preview and the saved picture are the same canvas, so what you see is what you share.
(function () {
  const W = 1080, H = 1350;
  const SERIF = '"Instrument Serif", "Instrument Serif Fallback", Georgia, serif';
  const SANS = 'Inter, "Inter Fallback", ui-sans-serif, system-ui, sans-serif';
  const STOPS = [[0, '#0a5bd0'], [0.3, '#8fbff0'], [0.5, '#e6d6a8'], [0.65, '#f1b862'], [0.82, '#ff7c01'], [1, '#d01a0e']];
  const PHOTO = { x: 206, y: 270, w: 668, h: 884 };
  const work = document.createElement('canvas');

  const grad = (c, x0, y0, x1, y1) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    STOPS.forEach(([t, col]) => g.addColorStop(t, col));
    return g;
  };
  const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  // Biggest size that fits the width, down to a minimum; anything still too long is cut with an ellipsis.
  const fit = (c, text, font, size, min, max) => {
    do { c.font = font(size); } while (c.measureText(text).width > max && --size > min);
    let t = text;
    while (t.length > 1 && c.measureText(t).width > max) t = t.slice(0, -2).trimEnd() + '…';
    return t;
  };
  const initials = (name) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const first = (s) => [...s][0] || '';
    return ((parts.length > 1 ? first(parts[0]) + first(parts[parts.length - 1]) : first(parts[0] || '')) || '?').toUpperCase();
  };

  // The picture area: the photo (or big initials when there isn't one), with the chosen filter applied.
  function picture(o, quick) {
    const n = o.filter.size || (quick ? 300 : PHOTO.w), h = Math.round(n * PHOTO.h / PHOTO.w);
    work.width = n; work.height = h;
    const c = work.getContext('2d', { willReadFrequently: true });
    if (o.img) {
      const iw = o.img.naturalWidth, ih = o.img.naturalHeight;
      const k = Math.max(n / iw, h / ih) * o.zoom;
      c.imageSmoothingQuality = 'high';
      c.drawImage(o.img, (n - iw * k) * o.x, (h - ih * k) * o.y, iw * k, ih * k);
    } else {
      c.fillStyle = grad(c, 0, 0, n, h); c.fillRect(0, 0, n, h);
      const g = c.createRadialGradient(n * 0.3, h * 0.2, 0, n * 0.3, h * 0.2, h * 0.8);
      g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
      c.fillStyle = g; c.fillRect(0, 0, n, h);
      c.fillStyle = '#0e0e0f'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const t = initials(o.name);
      c.font = `400 ${n * (t.length > 1 ? 0.72 : 0.95)}px ${SERIF}`;
      c.fillText(t, n / 2, h * 0.44);
    }
    if (o.filter.px) {
      const data = c.getImageData(0, 0, n, h), d = data.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4, p = o.filter.px(d, i, x, y);
        d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
      }
      c.putImageData(data, 0, 0);
    }
    return work;
  }

  function draw(canvas, o, quick) {
    const c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    c.textBaseline = 'alphabetic';
    if (!o.bare) {
      c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      for (const [x, col] of [[160, 'rgba(10,91,208,.42)'], [920, 'rgba(255,124,1,.32)']]) {
        const g = c.createRadialGradient(x, 120, 0, x, 120, 760);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
      }
    }
    // Slab
    box(c, 150, 44, 780, 1168, 44);
    let g = c.createLinearGradient(150, 44, 930, 1212);
    g.addColorStop(0, '#3a3a40'); g.addColorStop(0.45, '#1d1d20'); g.addColorStop(1, '#2c2c31');
    c.fillStyle = g; c.fill();
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke();
    box(c, 162, 56, 756, 1144, 34); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.08)'; c.stroke();
    // Label
    c.save();
    box(c, 182, 76, 716, 150, 18); c.fillStyle = '#0e0e0f'; c.fill(); c.clip();
    c.fillStyle = grad(c, 182, 0, 898, 0); c.fillRect(182, 218, 716, 8);
    c.restore();
    c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = `400 76px ${SERIF}`; c.fillText('1/1', 872, 150);
    c.font = `500 23px ${SANS}`; c.fillStyle = '#e6d6a8'; c.fillText('Pop 1, none higher', 872, 192);
    c.textAlign = 'left'; c.fillStyle = '#fff';
    const label = fit(c, o.name, (s) => `600 ${s}px ${SANS}`, 38, 24, 440);
    c.fillText(label, 208, 143);
    c.font = `500 23px ${SANS}`; c.fillStyle = '#b8b8bd';
    c.fillText(`${o.year} rookie` + (o.filter.px ? ` · ${o.filter.name}` : ''), 208, 192);
    // Card
    box(c, 192, 256, 696, 912, 26); c.fillStyle = grad(c, 192, 256, 888, 1168); c.fill();
    c.save();
    box(c, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h, 16); c.clip();
    const pic = picture(o, quick);
    c.imageSmoothingEnabled = !o.filter.size; c.imageSmoothingQuality = 'high';
    c.drawImage(pic, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
    c.imageSmoothingEnabled = true;
    g = c.createLinearGradient(0, 800, 0, 1154);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.6, 'rgba(0,0,0,.72)'); g.addColorStop(1, 'rgba(0,0,0,.9)');
    c.fillStyle = g; c.fillRect(PHOTO.x, 800, PHOTO.w, 354);
    // A soft band of light across the plastic
    g = c.createLinearGradient(260, 270, 760, 900);
    g.addColorStop(0.2, 'rgba(255,255,255,0)'); g.addColorStop(0.36, 'rgba(255,255,255,.13)');
    g.addColorStop(0.4, 'rgba(255,255,255,.04)'); g.addColorStop(0.52, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
    c.restore();
    box(c, 230, 294, 78, 46, 12); c.fillStyle = '#fff'; c.fill();
    c.fillStyle = '#0e0e0f'; c.textAlign = 'center'; c.font = `700 27px ${SANS}`; c.fillText('RC', 269, 327);
    c.textAlign = 'left'; c.fillStyle = '#fff';
    const baseline = o.line ? 1068 : 1112;
    c.fillText(fit(c, o.name, (s) => `400 ${s}px ${SERIF}`, 104, 52, 604), 238, baseline);
    if (o.line) { c.fillStyle = '#e6d6a8'; c.fillText(fit(c, o.line, (s) => `500 ${s}px ${SANS}`, 30, 22, 604), 240, 1118); }
    if (o.bare) return;
    // The way back here, for whoever is sent the picture
    c.textAlign = 'center'; c.font = `500 30px ${SANS}`; c.fillStyle = '#fff';
    c.fillText('Make yours at joemunns.co.uk/card', W / 2, 1290);
  }
  const fonts = () => Promise.all([`400 80px "Instrument Serif"`, `500 24px Inter`, `600 24px Inter`].map((f) => document.fonts.load(f))).catch(() => {});
  window.rookieCard = { draw, fonts };

  // ---------- The page ----------
  const form = document.getElementById('card-form');
  if (!form) return;
  const $ = (id) => document.getElementById(id);
  const canvas = $('card'), status = $('card-status');
  const FILTERS = window.photoFilters('linear-gradient(135deg,#fff,#b8b8bd)');
  const mine = new Image();
  const state = { img: null, filter: FILTERS[0], started: false };
  const name = () => $('f-name').value.trim();
  const year = new Date().getFullYear();
  const card = () => state.started
    ? { name: name() || 'Your name', line: $('f-line').value.trim(), year, img: state.img, zoom: +$('f-zoom').value, x: +$('f-x').value, y: +$('f-y').value, filter: state.filter }
    : { name: 'Joe Munns', line: 'Collecting The Last of Us and Uncharted', year: 1998, img: mine.naturalWidth ? mine : null, zoom: 1, x: 0.5, y: 0.5, filter: state.filter };

  let frame = 0, settle = 0;
  const render = (quick) => {
    cancelAnimationFrame(frame); clearTimeout(settle);
    frame = requestAnimationFrame(() => {
      const o = card();
      draw(canvas, o, quick);
      canvas.setAttribute('aria-label', `${o.name}${/s$/i.test(o.name) ? "'" : "'s"} rookie card${o.filter.px ? ', ' + o.filter.name + ' parallel' : ''}`);
    });
    if (quick) settle = setTimeout(() => render(false), 160);
  };
  const start = () => {
    if (state.started) return;
    state.started = true;
    $('card-intro').textContent = 'A real 1/1. There is only one of you.';
  };
  ['f-name', 'f-line'].forEach((id) => $(id).addEventListener('input', () => {
    // Clearing everything brings the sample card back.
    if (!name() && !$('f-line').value.trim() && !state.img) { state.started = false; $('card-intro').textContent = "This one's mine. Type your name and it's yours."; } else start();
    status.textContent = ''; $('f-name').removeAttribute('aria-invalid');
    render();
  }));
  ['f-zoom', 'f-x', 'f-y'].forEach((id) => $(id).addEventListener('input', () => render(true)));

  // Photo
  const usePhoto = (file) => {
    if (!file) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      if (state.img) URL.revokeObjectURL(state.img.src);
      state.img = img;
      $('f-zoom').value = 1; $('f-x').value = 0.5; $('f-y').value = 0.35;
      $('adjust').hidden = false; $('photo-text').textContent = 'Change photo';
      status.textContent = '';
      start(); render();
    };
    img.onerror = () => { URL.revokeObjectURL(url); status.textContent = "That file didn't open. Try a JPEG or PNG."; };
    img.src = url;
  };
  $('f-photo').addEventListener('change', (e) => { usePhoto(e.target.files[0]); e.target.value = ''; });
  const stage = document.querySelector('.maker-stage');
  stage.addEventListener('dragover', (e) => e.preventDefault());
  stage.addEventListener('drop', (e) => { e.preventDefault(); usePhoto(e.dataTransfer.files[0]); });

  // Parallels
  const group = $('parallels');
  const pick = (k, focus) => {
    state.filter = FILTERS[k];
    [...group.children].forEach((b, i) => { b.setAttribute('aria-checked', i === k); b.tabIndex = i === k ? 0 : -1; });
    if (focus) group.children[k].focus();
    render();
  };
  FILTERS.forEach((f, k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'radio');
    const sw = document.createElement('i'); sw.style.backgroundImage = f.swatch;
    b.append(sw, f.px ? f.name : 'Base');
    b.addEventListener('click', () => pick(k));
    b.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); pick((k + d + FILTERS.length) % FILTERS.length, true); }
    });
    group.append(b);
  });

  // Save and share
  const ready = () => {
    if (name()) return true;
    status.textContent = 'Add your name first, so the card is yours.';
    $('f-name').setAttribute('aria-invalid', 'true'); $('f-name').focus();
    return false;
  };
  const file = async () => {
    cancelAnimationFrame(frame); clearTimeout(settle);
    draw(canvas, card());
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/png'));
    const slug = name().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'my';
    return new File([blob], `${slug}-rookie-card.png`, { type: 'image/png' });
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!ready()) return;
    const f = await file(), a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    status.textContent = 'Saved to your downloads.';
  });
  const canShare = (() => { try { return navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch (e) { return false; } })();
  if (canShare) { $('b-share').hidden = false; $('b-save').classList.add('quiet'); }
  $('b-share').addEventListener('click', async () => {
    if (!ready()) return;
    try {
      await navigator.share({ files: [await file()], text: 'My rookie card. Make yours: https://joemunns.co.uk/card.html' });
    } catch (e) {
      if (e.name !== 'AbortError') status.textContent = "Sharing didn't work here. Save the card instead.";
    }
  });

  mine.onload = () => { if (!state.started) render(); };
  mine.src = 'assets/img/joe.jpg';
  fonts().then(() => pick(0));
})();
