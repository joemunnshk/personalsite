#!/usr/bin/env node
// Remove EXIF/XMP (APP1) blocks from JPEGs without re-encoding: node scripts/strip-exif.mjs FILE...
// Note: this also drops the orientation flag, so rotate phone photos upright first.
import { readFileSync, writeFileSync } from 'node:fs';
for (const f of process.argv.slice(2)) {
  const b = readFileSync(f), out = [b.subarray(0, 2)];
  if (b[0] !== 0xff || b[1] !== 0xd8) { console.error(`${f}: not a JPEG`); process.exitCode = 1; continue; }
  let i = 2;
  while (i < b.length - 4 && b[i] === 0xff && b[i + 1] !== 0xda) {
    const end = i + 2 + b.readUInt16BE(i + 2);
    if (b[i + 1] !== 0xe1) out.push(b.subarray(i, end));
    i = end;
  }
  out.push(b.subarray(i));
  writeFileSync(f, Buffer.concat(out));
  console.log(`${f}: clean`);
}
