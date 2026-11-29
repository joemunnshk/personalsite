// Shared header, theme toggle and tabs/filters.
(function () {
  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    about: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
    career: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>',
    collectibles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="3" width="13" height="17" rx="2"/><path d="M4 6.5v12A2.5 2.5 0 0 0 6.5 21H15"/><path d="m12.5 8 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2L9.3 10.3l2.2-.3z"/></svg>',
    pets: '<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="6" cy="10" rx="2" ry="2.6"/><ellipse cx="18" cy="10" rx="2" ry="2.6"/><ellipse cx="9.3" cy="5.6" rx="2" ry="2.6"/><ellipse cx="14.7" cy="5.6" rx="2" ry="2.6"/><path d="M12 11c-2.6 0-5.5 3.6-5.5 6.3C6.5 19.4 8 20.5 9.7 20c1-.3 1.6-.5 2.3-.5s1.3.2 2.3.5c1.7.5 3.2-.6 3.2-2.7C17.5 14.6 14.6 11 12 11z"/></svg>',
  };
  const PAGES = [
    ['home', 'Home', 'index.html'],
    ['about', 'About', 'about.html'],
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
  footer.innerHTML = `Handmade (and vibecoded) by Joe Munns in Hong Kong · ${new Date().getFullYear()} · <a href="https://x.com/joemunnshk">X</a> · <a href="https://www.instagram.com/joemunnshk/">Instagram</a> · <a href="https://www.linkedin.com/in/joe-munns/">LinkedIn</a>`;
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
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
  try {
    matchMedia('(prefers-color-scheme: light)').addEventListener('change', (e) => {
      if (!localStorage.getItem('theme')) root.dataset.theme = e.matches ? 'light' : 'dark';
    });
  } catch (e) {}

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
  // Lightbox for photos: click any gallery/pet photo to see it large.
  (function () {
    const groups = [...document.querySelectorAll('.gallery, .pet .photo, .twins')];
    if (!groups.length || !window.HTMLDialogElement) return;
    const dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.innerHTML = '<div class="stage"><img alt=""></div><p class="cap"></p>' +
      '<button class="close" type="button" aria-label="Close">✕</button>' +
      '<button class="prev" type="button" aria-label="Previous photo">‹</button>' +
      '<button class="next" type="button" aria-label="Next photo">›</button>';
    document.body.append(dlg);
    const big = dlg.querySelector('img'), cap = dlg.querySelector('.cap');
    let list = [], idx = 0;
    const full = (src) => src.replace('/thumbs/', '/');
    const show = () => {
      const im = list[idx];
      big.src = full(im.getAttribute('src'));
      big.alt = im.alt; cap.textContent = im.alt;
      const multi = list.length > 1;
      dlg.querySelector('.prev').hidden = !multi;
      dlg.querySelector('.next').hidden = !multi;
    };
    const step = (d) => { idx = (idx + d + list.length) % list.length; show(); };
    groups.forEach((g) => {
      const imgs = [...g.querySelectorAll('img')];
      imgs.forEach((im, i) => {
        im.classList.add('zoomable');
        im.tabIndex = 0;
        im.setAttribute('role', 'button');
        const open = () => { list = g.classList.contains('photo') ? [im] : imgs; idx = list.indexOf(im); show(); dlg.showModal(); };
        im.addEventListener('click', open);
        im.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
    });
    dlg.querySelector('.close').addEventListener('click', () => dlg.close());
    dlg.querySelector('.prev').addEventListener('click', () => step(-1));
    dlg.querySelector('.next').addEventListener('click', () => step(1));
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.classList.contains('stage')) dlg.close(); });
    dlg.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    // Swipe on phones
    let x0 = null;
    dlg.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50 && list.length > 1) step(dx < 0 ? 1 : -1);
    });
  })();
})();
