// Pipe the JSON from read-partners.js into this script. Only publish new milestones.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const day = 86400000;
const today = Math.floor(Date.now() / day) * day;
const rows = Object.entries(JSON.parse(readFileSync(0, 'utf8'))).map(([date, count]) => {
  const time = Date.parse(date + ' 00:00:00 UTC');
  assert(/^\d{1,2} [A-Z]{3} 20\d{2}$/.test(date) && time <= today);
  assert(Number.isSafeInteger(count) && count > 0);
  return {time, count};
}).filter(row => row.time < today).sort((a,b) => b.time - a.time);
const [latest, previous] = rows;
assert(previous && today - latest.time <= 2 * day && latest.time - previous.time === day,
  'Need two recent consecutive completed daily partner counts');
assert(Math.abs(latest.count - previous.count) <= 20, 'Review unusual change in partners');

const file = new URL('../work.html', import.meta.url);
const html = readFileSync(file, 'utf8');
const marker = /<b id="partner-count">(\d+)\+<\/b>/;
const current = Number(html.match(marker)?.[1]);
assert(current > 0 && current % 5 === 0);
const milestone = Math.floor(latest.count / 5) * 5;
if (milestone > current) {
  writeFileSync(file, html.replace(marker, `<b id="partner-count">${milestone}+</b>`));
}
console.log(new Date(latest.time).toISOString().slice(0,10), latest.count, 'partners and builders, showing', Math.max(current, milestone) + '+');
