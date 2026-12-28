// Pass the JSON returned by read-volume.js on stdin. No browser credentials are stored.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const file = new URL('../assets/volume.json', import.meta.url);
const day = 86400000;
const today = Math.floor(Date.now() / day) * day;
const rows = Object.entries(JSON.parse(readFileSync(0, 'utf8'))).map(([date, total]) => {
  assert(/^\d{1,2} [A-Z]{3} 20\d{2}$/.test(date) && Number.isSafeInteger(total));
  const time = Date.parse(date + ' 00:00:00 UTC');
  assert(Number.isFinite(time) && time <= today);
  return { time, total };
}).filter(row => row.time < today).sort((a,b) => a.time - b.time).slice(-8);
assert.equal(rows.length, 8, 'Need eight completed daily totals');
const last = rows.at(-1);
assert(today - last.time <= 2 * day, 'Blockworks data is stale');
assert(rows[0].total > 3e9, 'Expected cumulative all-chain volume');
for (let i = 1; i < rows.length; i++) {
  const delta = rows[i].total - rows[i-1].total;
  assert.equal(rows[i].time - rows[i-1].time, day, 'Missing daily total');
  assert(delta >= 0 && delta < rows[i-1].total * 0.05, 'Review unusual daily volume');
}
const date = lastDate => new Date(lastDate).toISOString().slice(0,10);
const data = { through: date(last.time), totals: rows.map(row => row.total) };
if (existsSync(file)) {
  const prev = JSON.parse(readFileSync(file, 'utf8'));
  assert(data.through >= prev.through, 'Refusing to roll back the chart date');
  const shift = (last.time - Date.parse(prev.through)) / day;
  for (let i = shift; i < prev.totals.length; i++) {
    assert(Math.abs(prev.totals[i] - data.totals[i-shift]) < 0.01 * prev.totals[i], 'Review historical revision');
  }
}
assert(last.total > rows[0].total);
writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
console.log(data.through, last.total, 'USD, per second:', (last.total - rows[0].total) / 604800);
