#!/usr/bin/env node
/* The pictures your export only points to (FamilySearch Memories, and any other web address), brought home:
     npm run media                      downloads them into sources/web-media/, then run npm run atlas
     --in folder  --out folder          defaults: sources/ and sources/web-media/
     --all                              also the files of living people (they are never shown either way)
     --limit n                          only the first n, to try
   Each file is named after its address, so Storigin ties it to the right people. Only addresses are sent,
   never a name. Stop it whenever you like: the next run carries on where it stopped. */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseGedcom } from '../src/core/gedcom.js';
import { references, urlName } from '../src/core/media.js';
import { findLiving } from '../src/core/privacy.js';

const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1]; }, has = k => A.includes('--' + k), here = new URL('..', import.meta.url).pathname;
if (has('help')) { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^.*\/\* /s, '')); process.exit(0); }
const src = opt('in', join(here, 'sources')), dir = opt('out', join(src, 'web-media'));
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const geds = existsSync(src) ? walk(src).filter(f => /\.(ged|gedcom)$/i.test(f)).sort((a, b) => statSync(b).size - statSync(a).size) : [];
if (!geds.length) { console.error(`No GEDCOM file in ${src}.`); process.exit(1); }

/* the same tree the atlas will read: the largest one */
const tree = parseGedcom(new Uint8Array(readFileSync(geds[0]))), { living } = findLiving(tree), want = new Map();
for (const r of references(tree)) { const n = urlName(r.file); if (n && (has('all') || r.who.some(id => !living.has(id)))) want.set(n, r.file); }
mkdirSync(dir, { recursive: true });
const have = new Set(readdirSync(dir).map(f => f.replace(/\.\w+$/, ''))), missing = [...want].filter(([n]) => !have.has(n)), todo = missing.slice(0, +opt('limit', 1e9));
console.log(`${want.size} files are linked to people who may be shown; ${want.size - missing.length} already here, ${todo.length} to download now.`);

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/tiff': 'tif', 'application/pdf': 'pdf', 'image/heic': 'heic' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let done = 0, failed = 0, bytes = 0, next = 0;
async function one(name, url) {
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'storigin/0.1 (genealogy atlas generator)' }, signal: AbortSignal.timeout(60000) });
      if (r.ok) { const type = (r.headers.get('content-type') || '').split(';')[0].trim(), ext = EXT[type] || (url.split(/[?#]/)[0].match(/\.(\w{3,4})$/)?.[1] || 'jpg').toLowerCase(), b = Buffer.from(await r.arrayBuffer());
        const f = join(dir, `${name}.${ext}`); writeFileSync(f + '.part', b); renameSync(f + '.part', f); bytes += b.length; return true; } // a stopped run leaves no half file
      if ([400, 401, 403, 404, 410].includes(r.status)) return false;
      await sleep(+(r.headers.get('retry-after') || 0) * 1000 || 1500 * 2 ** k);
    } catch { await sleep(1500 * 2 ** k); }
  }
  return false;
}
/* three at a time, a short pause between two: a volunteer-friendly pace */
await Promise.all([0, 1, 2].map(async () => { while (next < todo.length) { const [n, u] = todo[next++]; if (await one(n, u)) done++; else failed++; if (process.stdout.isTTY) process.stdout.write(`\r\x1b[K${done + failed} / ${todo.length}  (${(bytes / 1e6).toFixed(0)} MB)`); await sleep(150); } }));
console.log(`\r\x1b[K${done} downloaded (${(bytes / 1e6).toFixed(0)} MB)${failed ? `, ${failed} could not be fetched` : ''}. Now run: npm run atlas`);
