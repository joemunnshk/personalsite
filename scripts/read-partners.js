// Evaluate on the Gachapon dashboard with Total No of Partners & Builders set to Daily.
(async () => {
  let chart = document.querySelector('[title="Collector Crypt: Total No of Partners & Builders"]');
  while (chart && !chart.querySelector('canvas')) chart = chart.parentElement;
  if (!chart?.innerText.includes('Daily') || !chart.innerText.includes('Gachapon API')) {
    throw Error('Check the partner chart and daily selection');
  }
  const rect = chart.querySelector('canvas').getBoundingClientRect();
  const rows = {};
  for (let x = Math.floor(rect.right) - 1; x > rect.right - 35; x--) {
    const y = Math.round(rect.top + rect.height / 2);
    const target = document.elementFromPoint(x, y);
    for (const type of ['pointermove', 'mousemove']) {
      target.dispatchEvent(new PointerEvent(type, {clientX:x, clientY:y, bubbles:true, pointerType:'mouse'}));
    }
    await new Promise(resolve => setTimeout(resolve, 110));
    const match = document.body.innerText.match(/(\d{1,2} [A-Z]{3} 20\d\d)\nTotal Partners \+ Builders\n([\d,]+)\s*$/);
    if (match) rows[match[1]] = Number(match[2].replaceAll(',', ''));
    if (Object.keys(rows).length >= 4) break;
  }
  return rows;
})()
