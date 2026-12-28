// Project from the end of the last completed UTC day, never from page load.
(() => {
  const counter = document.querySelector('#volume');
  const pace = document.querySelector('#volume-pace');
  const source = document.querySelector('#volume-source');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const day = 86400000;
  let data, shown, correction, started, timer, loading;

  function render() {
    clearTimeout(timer);
    if (!data || document.hidden) return;
    const elapsed = Date.now() - data.end;
    // Allow for reporting lag, then fall back to the dated, verified figure.
    const live = elapsed >= 0 && elapsed < 2 * day && !reduced.matches;
    const remaining = Math.max(0, 1 - (performance.now() - started) / 1500);
    shown = live ? data.total + data.rate * elapsed + correction * remaining ** 3 : data.total;
    counter.textContent = usd.format(Math.floor(shown));
    const label = live ? 'Projected at +' + usd.format(data.rate * 1000) + '/s · 7-day pace' : 'Reported total';
    if (pace.textContent !== label) pace.textContent = label;
    if (live) timer = setTimeout(render, remaining && correction ? 40 : 200);
  }

  async function refresh() {
    if (document.hidden || loading) return;
    loading = true;
    try {
      const response = await fetch('assets/volume.json', { cache: 'no-cache' });
      if (!response.ok) return;
      const { through, totals } = await response.json();
      const end = Date.parse(through + 'T00:00:00Z') + day;
      if (!Number.isFinite(end) || end > Date.now() || (data && end < data.end) ||
          !Array.isArray(totals) || totals.length !== 8 ||
          !totals.every((n, i) => Number.isSafeInteger(n) && n > 0 && (!i || n >= totals[i-1]))) return;
      const total = totals[7];
      const rate = (total - totals[0]) / (7 * day);
      if (data && end === data.end && total === data.total && rate === data.rate) return;
      correction = data ? shown - (total + rate * (Date.now() - end)) : 0;
      started = performance.now();
      data = { end, total, rate };
      const date = new Date(end - day).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
      source.textContent = 'Blockworks · ' + usd.format(total) + ' through ' + date;
      render();
    } catch {
      // Keep the last valid reading or the static milestone if offline.
    } finally {
      loading = false;
    }
  }

  reduced.addEventListener('change', render);
  document.addEventListener('visibilitychange', () => { render(); refresh(); });
  setInterval(refresh, 15 * 60 * 1000);
  refresh();
})();
