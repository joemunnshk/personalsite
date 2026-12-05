// Shared header, theme toggle and tabs/filters.
(function () {
  // A photo that fails to load (patchy connection, mid-deploy) retries itself three times
  // instead of staying blank until a reload. Same approach as Fictional Rookie Cards.
  const RETRY_DELAYS = [1000, 3000, 8000];
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.src) return;
    const base = img.src.split('?')[0];
    if (img.dataset.retryFor !== base) { img.dataset.retryFor = base; img.dataset.tries = '0'; }
    const tries = Number(img.dataset.tries);
    if (tries >= RETRY_DELAYS.length) return;
    img.dataset.tries = String(tries + 1);
    setTimeout(() => { img.src = `${base}?retry=${tries + 1}`; }, RETRY_DELAYS[tries]);
  }, true);
  // Photos that already failed before this script ran get the same treatment.
  document.querySelectorAll('img').forEach((img) => {
    if (img.complete && img.src && !img.naturalWidth) img.dispatchEvent(new Event('error'));
  });
  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    about: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
    work: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>',
    collectibles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="13" height="17" rx="2"/><path d="M4 6.5v12A2.5 2.5 0 0 0 6.5 21H15"/><path d="m12.5 8 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2L9.3 10.3l2.2-.3z"/></svg>',
    pets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="6" cy="10.5" rx="1.8" ry="2.3"/><ellipse cx="18" cy="10.5" rx="1.8" ry="2.3"/><ellipse cx="9.4" cy="5.8" rx="1.8" ry="2.3"/><ellipse cx="14.6" cy="5.8" rx="1.8" ry="2.3"/><path d="M12 12.2c-2.5 0-5.2 3.4-5.2 5.9 0 1.9 1.4 2.9 3 2.4.9-.3 1.5-.5 2.2-.5s1.3.2 2.2.5c1.6.5 3-.5 3-2.4 0-2.5-2.7-5.9-5.2-5.9z"/></svg>',
  };
  const PAGES = [
    ['home', 'Home', 'index.html'],
    ['work', 'Work', 'work.html'],
    ['collectibles', 'Collectibles', 'collectibles.html'],
    ['pets', 'Pets', 'pets.html'],
  ];
  const current = document.body.dataset.page;

  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML =
    '<nav class="nav" aria-label="Main">' +
    PAGES.map(([id, label, href]) =>
      `<a href="${href}" title="${label}" ${id === current ? 'aria-current="page"' : ''}>${ICONS[id]}<span class="label">${label}</span></a>`
    ).join('') +
    '</nav>' +
    '<button class="theme-toggle" type="button" aria-label="Toggle dark mode">' +
    '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>' +
    '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' +
    '</button>';
  document.body.prepend(header);

  const footer = document.createElement('footer');
  footer.innerHTML = `${new Date().getFullYear()} · <a href="https://x.com/joemunnshk">X</a> · <a href="https://www.instagram.com/joemunnshk/">Instagram</a> · <a href="https://www.linkedin.com/in/joe-munns/">LinkedIn</a>`;
  document.body.append(footer);

  // Theme: saved choice wins, else follow the OS.
  const root = document.documentElement;
  const toggle = header.querySelector('.theme-toggle');
  const syncToggle = () => {
    const light = root.dataset.theme === 'light';
    toggle.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
  };
  syncToggle();
  toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    syncToggle();
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.setAttribute('content', next === 'light' ? '#f4f3ee' : '#000000'); m.removeAttribute('media'); });
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
  try {
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
      if (!localStorage.getItem('theme')) root.dataset.theme = e.matches ? 'light' : 'dark';
    });
  } catch (e) {}

  // Chips that open a tab on the page (e.g. "Exploring vibecoding" opens the Vibecoding tab).
  document.querySelectorAll('[data-show-tab]').forEach((chip) => chip.addEventListener('click', () => {
    const tab = document.getElementById(chip.dataset.showTab);
    if (!tab) return;
    tab.click();
    tab.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    tab.focus({ preventScroll: true });
  }));
  // Tabs
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = list.querySelectorAll('[role="tab"]');
    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        const next = tabs[(i + d + tabs.length) % tabs.length];
        select(next); next.focus();
      });
    });
  });

  // Collectibles filter
  const filters = document.querySelector('.filters');
  if (filters) {
    filters.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      filters.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === btn));
      const f = btn.dataset.filter;
      document.querySelectorAll('[data-franchise]').forEach((sec) => {
        sec.hidden = f !== 'all' && sec.dataset.franchise !== f;
      });
    });
  }
  // Gear-style carousels
  document.querySelectorAll('.shelf').forEach((shelf) => {
    const track = shelf.querySelector('.carousel');
    const btns = shelf.querySelectorAll('.arrows button');
    if (!track || !btns.length) return;
    const update = () => {
      btns[0].disabled = track.scrollLeft <= 2;
      btns[1].disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    btns.forEach((b) => b.addEventListener('click', () => {
      track.scrollBy({ left: Number(b.dataset.dir) * track.clientWidth * 0.8, behavior: 'smooth' });
    }));
    track.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    update();
  });
  // Card grids: show the first rows, then a "Show all" button (Uncharted alone is hundreds of cards).
  document.querySelectorAll('.card-grid:not(.other-grid)').forEach((grid) => {
    const items = grid.querySelectorAll('.item'), LIMIT = 12;
    if (items.length <= LIMIT) return;
    items.forEach((it, i) => { if (i >= LIMIT) it.classList.add('is-extra'); });
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'show-all-btn';
    btn.textContent = `Show all ${items.length}`;
    btn.addEventListener('click', () => {
      const open = grid.classList.toggle('show-all');
      btn.textContent = open ? 'Show fewer' : `Show all ${items.length}`;
    });
    grid.after(btn);
  });
  // Easter eggs: type "joel" (fireflies) or "drake" (treasure) anywhere.
  (function () {
    const EGGS = {
      joel: { line: 'Endure and survive.', sub: 'The Last of Us', make: (layer) => {
        for (let i = 0; i < 40; i++) {
          const f = document.createElement('span'); f.className = 'firefly';
          f.style.left = Math.random() * 100 + 'vw'; f.style.top = 60 + Math.random() * 45 + 'vh';
          f.style.setProperty('--x', (Math.random() * 30 - 15) + 'vw');
          f.style.setProperty('--d', 4 + Math.random() * 4 + 's'); f.style.animationDelay = Math.random() * 1.5 + 's';
          layer.append(f);
        } } },
      drake: { line: 'Sic Parvis Magna', sub: 'Uncharted', make: (layer) => {
        for (let i = 0; i < 60; i++) {
          const c = document.createElement('span'); c.className = 'coin';
          c.style.left = Math.random() * 100 + 'vw';
          c.style.setProperty('--x', (Math.random() * 16 - 8) + 'vw'); c.style.setProperty('--r', (Math.random() * 1080 - 540) + 'deg');
          c.style.setProperty('--d', 1.6 + Math.random() * 1.6 + 's'); c.style.animationDelay = Math.random() * 1.2 + 's';
          layer.append(c);
        } } },
      goodboy: { line: "Who's a good boy?", sub: 'Special & Minton', make: (layer) => {
        // Three trails of paw prints walking up the screen, left and right feet alternating
        for (let t = 0; t < 3; t++) {
          const x0 = 15 + t * 32 + Math.random() * 8, drift = Math.random() * 16 - 8, tilt = drift * 1.5;
          for (let i = 0; i < 12; i++) {
            const p = document.createElement('span'); p.className = 'paw';
            p.textContent = '🐾';
            p.style.left = (x0 + drift * i / 12 + (i % 2 ? 2.5 : -2.5)) + 'vw';
            p.style.top = (100 - i * 8.5) + 'vh';
            p.style.setProperty('--rot', tilt + 'deg');
            p.style.animationDelay = (t * 0.35 + i * 0.22) + 's';
            layer.append(p);
          }
        } } },
    };
    let typed = '', busy = false;
    addEventListener('keydown', (e) => {
      if (busy || e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName) || e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-8);
      const hit = Object.keys(EGGS).find((k) => typed.endsWith(k));
      if (hit) { typed = ''; fire(hit); }
    });
    // Phones: tap the Home photo five times quickly (alternates Joel / Drake).
    let taps = 0, last = 0, flip = 0;
    document.querySelectorAll('.portrait.big .frame').forEach((frame) => frame.addEventListener('click', (e) => {
      if (e.target.closest('.filter-bar')) return;
      const now = Date.now();
      taps = now - last < 600 ? taps + 1 : 1; last = now;
      if (taps >= 5) { taps = 0; fire(flip++ % 2 ? 'drake' : 'joel'); }
    }));
    window.siteEgg = fire;
    function fire(hit) {
      if (busy) return;
      busy = true;
      const egg = EGGS[hit], layer = document.createElement('div'), toast = document.createElement('div');
      layer.className = 'egg-layer'; toast.className = 'egg-toast';
      toast.innerHTML = `${egg.line}<small>${egg.sub}</small>`;
      document.body.append(layer, toast);
      egg.make(layer);
      requestAnimationFrame(() => toast.classList.add('show'));
      setTimeout(() => toast.classList.remove('show'), 3200);
      setTimeout(() => { layer.remove(); toast.remove(); busy = false; }, 8000);
    }
  })();
  // Collectibles jump links: highlight the section you're reading.
  const jump = document.querySelector('.jump');
  if (jump && 'IntersectionObserver' in window) {
    const links = [...jump.querySelectorAll('a')];
    const secs = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const mark = () => {
      let cur = null;
      secs.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = s; });
      // The last section can't reach the top of the screen: at the bottom of the page, it is the current one.
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = secs[secs.length - 1];
      links.forEach((a) => a.setAttribute('aria-current', cur && a.getAttribute('href') === '#' + cur.id ? 'true' : 'false'));
    };
    addEventListener('scroll', mark, { passive: true }); mark();
  }
  // Back to top on the long Collectibles page: appears after scrolling, jumps smoothly to the top.
  if (document.body.dataset.page === 'collectibles') {
    const top = document.createElement('button');
    top.type = 'button'; top.className = 'to-top'; top.setAttribute('aria-label', 'Back to top'); top.title = 'Back to top';
    top.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.append(top);
    const toggle = () => top.classList.toggle('show', scrollY > innerHeight * 1.5);
    addEventListener('scroll', toggle, { passive: true }); toggle();
    top.addEventListener('click', () => {
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      // Some embedded viewers ignore smooth scrolling: if nothing moved, jump.
      const from = scrollY;
      setTimeout(() => { if (scrollY === from && from > 0) window.scrollTo(0, 0); }, 400);
      document.querySelector('main h1')?.focus?.({ preventScroll: true });
    });
  }
  // Collectible tiles open a detail view (a bigger slab plus the item's details).
  (function () {
    const tiles = [...document.querySelectorAll('main .item')];
    if (!tiles.length || !window.HTMLDialogElement) return;
    const dlg = document.createElement('dialog');
    dlg.className = 'detail';
    dlg.setAttribute('aria-labelledby', 'detail-title');
    document.body.append(dlg);
    // The tile grows into the big slab and shrinks back on close (View Transitions, where supported).
    const canMorph = !!document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let source = null;
    const MORPH = 'detail-slab';
    const close = () => {
      if (!dlg.open) return;
      const big = dlg.querySelector('.detail-slab');
      if (!canMorph || !source || !big) { dlg.close(); return; }
      big.style.viewTransitionName = MORPH;
      const t = document.startViewTransition(() => {
        big.style.viewTransitionName = '';
        dlg.close();
        source.style.viewTransitionName = MORPH;
      });
      t.finished.finally(() => { if (source) source.style.viewTransitionName = ''; });
    };
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    const open = (it) => {
      const slab = it.querySelector('.img');
      const grade = it.querySelector('.slab-label b')?.textContent.trim() || '';
      const cat = it.querySelector('.cat')?.textContent.trim() || '';
      const name = it.querySelector('.name')?.textContent.trim() || '';
      const section = it.closest('[data-franchise]');
      const wanted = it.matches('.want-tlou, .want-uncharted');
      const franchise = wanted ? (it.classList.contains('want-tlou') ? 'The Last of Us' : 'Uncharted')
        : section?.querySelector('.franchise-head h2')?.textContent.trim() || '';
      const kind = it.closest('.shelf.sub')?.querySelector('.shelf-head h3')?.firstChild?.textContent.trim() || '';
      const rows = [
        ['Collection', franchise],
        [wanted ? 'Status' : 'Grade', wanted ? 'Wanted' : grade],
        ['Type', kind ? `${kind.replace(/s$/, '')} · ${cat}` : cat],
      ].filter(([, v]) => v);
      const big = slab.cloneNode(true);
      big.classList.add('detail-slab');
      big.style.setProperty('--slab-tint', getComputedStyle(slab).getPropertyValue('--slab-tint'));
      big.style.aspectRatio = getComputedStyle(slab).aspectRatio;
      dlg.innerHTML = '<button class="detail-close" type="button" aria-label="Close">✕</button>';
      const body = document.createElement('div');
      body.className = 'detail-body';
      body.innerHTML = `<h2 id="detail-title"></h2><dl class="detail-rows">${rows.map(() => '<div><dt></dt><dd></dd></div>').join('')}</dl>`;
      body.querySelector('h2').textContent = name;
      body.querySelectorAll('.detail-rows > div').forEach((row, i) => {
        row.querySelector('dt').textContent = rows[i][0];
        row.querySelector('dd').textContent = rows[i][1];
      });
      const cta = it.querySelector('.want-cta');
      if (cta) body.append(cta.cloneNode(true));
      // Wrap the copy so the shelf's slab styles apply to it.
      const shelf = document.createElement('div'); shelf.className = 'shelf detail-shelf';
      const holder = document.createElement('div'); holder.className = 'item detail-item';
      holder.append(big); shelf.append(holder);
      dlg.append(shelf, body);
      dlg.querySelector('.detail-close').addEventListener('click', close);
      source = slab;
      if (!canMorph) { dlg.classList.add('fade'); dlg.showModal(); return; }
      dlg.classList.remove('fade');
      slab.style.viewTransitionName = MORPH;
      const t = document.startViewTransition(() => {
        slab.style.viewTransitionName = '';
        big.style.viewTransitionName = MORPH;
        dlg.showModal();
      });
      t.finished.finally(() => { big.style.viewTransitionName = ''; });
    };
    tiles.forEach((it) => {
      it.tabIndex = 0;
      it.setAttribute('role', 'button');
      it.setAttribute('aria-haspopup', 'dialog');
      it.addEventListener('click', (e) => { if (!e.target.closest('a')) open(it); });
      it.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(it); } });
    });
  })();
  // Wanted tiles: one-tap message with the item already written in.
  document.querySelectorAll('.item.want-tlou, .item.want-uncharted').forEach((it) => {
    const name = it.querySelector('.name')?.textContent.trim();
    if (!name) return;
    const text = encodeURIComponent(`Hi Joe, I saw your wants list. I have: ${name}`);
    const cta = document.createElement('div');
    cta.className = 'want-cta';
    cta.innerHTML = `Have one? <a href="https://x.com/messages/compose?recipient_id=1618153183179866115&text=${text}">DM on X</a> · <a href="https://ig.me/m/joemunnshk">Instagram</a>`;
    it.append(cta);
  });
  // Photo filters on the About portrait, drawn on a canvas.
  document.querySelectorAll('[data-filters]').forEach((fig) => {
    const frame = fig.querySelector('.frame') || fig, img = frame.querySelector('img');
    const mini = fig.dataset.filters === 'mini'; // avatar: no swatches, tap to cycle
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    frame.append(canvas);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    // Smooth gradient map through a list of stops
    const ramp = (stops) => { const c = stops.map(hex); return (t) => {
      const x = Math.min(0.9999, Math.max(0, t)) * (c.length - 1), k = Math.floor(x), f = x - k;
      return [0, 1, 2].map((j) => c[k][j] + (c[k + 1][j] - c[k][j]) * f);
    }; };
    const contrast = (l, k) => Math.min(255, Math.max(0, (l - 128) * k + 128)) / 255;
    const FILTERS = [
      { id: 'original', name: 'Original', swatch: `url(${img.getAttribute('src')})` },
      { id: 'crypt', name: "Crypt '98", size: 150, swatch: 'linear-gradient(135deg,#0a5bd0,#e6d6a8,#ff7c01)',
        px(d, i, x, y) { // Game Boy-style 4 tones in the Collector Crypt logo colours, ordered dither
          const pal = this.pal || (this.pal = ['#050b1a', '#0a5bd0', '#f1b862', '#fff3d6'].map(hex));
          const t = contrast(lum(d, i), 1.2) * 3 + (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5);
          return pal[Math.max(0, Math.min(3, Math.round(t)))];
        } },
      { id: 'prism', name: 'Prism', swatch: 'linear-gradient(135deg,#ff3b3b,#ff9d1c,#ffe14a,#2ef098,#2f7bff,#8a3ffc)',
        px(d, i) { // Dark Side of the Moon bands: shadows to black, then violet → red
          const r = this.r || (this.r = ramp(['#000000', '#2a0f52', '#6a2cf5', '#2f7bff', '#2ef098', '#ffe14a', '#ff9d1c', '#ff3b3b']));
          return r(Math.round(contrast(lum(d, i), 1.15) * 9) / 9);
        } },
      { id: 'noir', name: 'Noir', swatch: 'linear-gradient(135deg,#fff,#111)',
        px(d, i) { const v = Math.pow(contrast(lum(d, i), 1.35), 1.1) * 255; return [v, v, v]; } },
      { id: 'amber', name: 'Amber', swatch: 'linear-gradient(135deg,#ffe2b3,#ff9d1c,#1a0d00)',
        px(d, i) { const r = this.r || (this.r = ramp(['#0b0500', '#6b3300', '#ff9d1c', '#fff1d6'])); return r(contrast(lum(d, i), 1.15)); } },
      { id: 'riso', name: 'Riso', size: 258, swatch: 'radial-gradient(circle,#ff2e88 30%,#0b1f4a 32%)',
        px(d, i, x, y) { // risograph pink dots on navy
          const t = contrast(lum(d, i), 1.2) + (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5) * 0.6;
          return t > 0.5 ? (t > 0.9 ? [255, 236, 244] : [255, 46, 136]) : [11, 31, 74];
        } },
    ];
    const bar = document.createElement('div');
    bar.className = 'filter-bar'; bar.setAttribute('role', 'radiogroup'); bar.setAttribute('aria-label', 'Photo filter');
    const label = document.createElement('span'); label.className = 'filter-name';
    const btns = FILTERS.map((f) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', f.name); b.title = f.name;
      b.style.backgroundImage = f.swatch;
      b.addEventListener('click', () => apply(f));
      // Arrow keys move between filters, like any radio group.
      b.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const k = (FILTERS.indexOf(f) + d + FILTERS.length) % FILTERS.length;
        apply(FILTERS[k]); bar.querySelectorAll('button')[k].focus();
      });
      bar.append(b); return b;
    });
    bar.append(label);
    let current = null;
    if (!mini) frame.append(bar);
    else {
      fig.setAttribute('role', 'button'); fig.tabIndex = 0;
      const next = () => apply(FILTERS[(FILTERS.indexOf(current) + 1) % FILTERS.length]);
      fig.addEventListener('click', next);
      fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });
    }
    const apply = (f) => {
      current = f;
      if (mini) { fig.title = `Photo filter: ${f.name}. Tap to change`; fig.setAttribute('aria-label', fig.title); }
      btns.forEach((b, k) => { b.setAttribute('aria-checked', FILTERS[k] === f); b.tabIndex = FILTERS[k] === f ? 0 : -1; });
      label.textContent = f.name;
      if (!f.px) { canvas.hidden = true; return; }
      const n = f.size || img.naturalWidth;
      canvas.width = canvas.height = n;
      canvas.classList.toggle('pixel', !!f.size);
      ctx.drawImage(img, 0, 0, n, n);
      const data = ctx.getImageData(0, 0, n, n), d = data.data;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4, c = f.px(d, i, x, y);
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
      }
      ctx.putImageData(data, 0, 0);
      canvas.hidden = false;
    };
    const start = () => apply(FILTERS[0]); // always open on the Original photo
    img.complete && img.naturalWidth ? start() : img.addEventListener('load', start);
  });
  // Dog photos: no zoom or full-screen. Double tap any of them for the goodboy egg.
  document.querySelectorAll('.gallery img, .pet .photo img, .twins img, .life img').forEach((im) => {
    let last = 0;
    im.addEventListener('click', () => {
      const now = Date.now();
      if (now - last < 350) { last = 0; if (window.siteEgg) window.siteEgg('goodboy'); } else last = now;
    });
  });
})();
