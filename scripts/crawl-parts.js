#!/usr/bin/env node
// Adds "parts" (blocks, and each block's units) to every course row in data/courses.json by reading the
// course page and block pages on eGyanKosh. Rows that cannot be read keep what they had.
//
// Usage:
//   node scripts/crawl-parts.js                       crawl every course with a handle URL
//   node scripts/crawl-parts.js --only MEG-01,BAG     only these course codes
//   node scripts/crawl-parts.js --dry-run             crawl and report, do not write data/courses.json
// Options:
//   --base URL         where to read pages from (default https://egyankosh.ac.in)
//   --data FILE        the courses file (default data/courses.json in the repo)
//   --report FILE      tab-separated report (default crawl-report.tsv in the current folder)
//   --concurrency N    pages fetched at once (default 4)
//   --delay MS         pause after each course (default 300)
//   --limit N          stop after N courses (for trial runs)
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : def;
};
const flag = (name) => args.includes(name);

const BASE = opt('--base', 'https://egyankosh.ac.in').replace(/\/$/, '');
const CANON = 'https://egyankosh.ac.in'; // links written into courses.json always use the public address
const DATA = path.resolve(opt('--data', path.join(__dirname, '..', 'data', 'courses.json')));
const REPORT = path.resolve(opt('--report', 'crawl-report.tsv'));
const ONLY = opt('--only', '')
  ? new Set(opt('--only', '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))
  : null;
const LIMIT = Number(opt('--limit', 0)) || Infinity;
const CONC = Math.max(1, Number(opt('--concurrency', 4)));
const DELAY = Math.max(0, Number(opt('--delay', 300)));
const DRY = flag('--dry-run');

const HANDLE_RE = /\/handle\/123456789\/(\d+)/;
const BLOCK_RE = /^Block\s*-?\s*(\d+)\b/i;
const UNIT_RE = /^Unit\s*-?\s*(\d+)\b/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ENT = {
  nbsp: ' ',
  quot: '"',
  apos: "'",
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  amp: '&',
  lt: '<',
  gt: '>',
};

function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X'
        ? parseInt(e.slice(2), 16)
        : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n >= 0 && n <= 0x10ffff
        ? String.fromCodePoint(n)
        : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

// Every link on the page that points at a handle, with its visible text.
function anchors(html) {
  const out = [];
  const re = /<a\b[^>]*?href\s*=\s*["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const hm = HANDLE_RE.exec(m[1]);
    if (!hm) continue;
    const text = decode(m[2].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
    out.push({ handle: hm[1], text });
  }
  return out;
}

// Items whose text matches `re` (Block-N or Unit-N), one per handle, sorted by number.
// Returns ambiguous=true when two different handles carry the same number: the page is then not trusted.
function numbered(html, re) {
  const seen = new Set();
  const byNumber = new Map();
  const items = [];
  let ambiguous = false;
  for (const a of anchors(html)) {
    const m = re.exec(a.text);
    if (!m || seen.has(a.handle)) continue;
    seen.add(a.handle);
    const n = Number(m[1]);
    if (byNumber.has(n)) ambiguous = true;
    byNumber.set(n, a.handle);
    items.push({ n, handle: a.handle, title: a.text });
  }
  items.sort((x, y) => x.n - y.n);
  return { items, ambiguous };
}

async function get(url) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, {
        headers: { 'user-agent': 'ignou-archive-crawler/1.0 (+https://archive.letsprepare.in)' },
        signal: AbortSignal.timeout(30000),
        redirect: 'follow',
      });
      if (r.status === 404) return { status: 404, html: '' };
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return { status: r.status, html: await r.text() };
    } catch (e) {
      lastErr = e;
      if (attempt < 3) await sleep(1000 * attempt * attempt);
    }
  }
  throw lastErr;
}

async function crawlCourse(row) {
  const handle = HANDLE_RE.exec(row.url)[1];
  const course = await get(`${BASE}/handle/123456789/${handle}`);
  if (course.status !== 200) return { ok: false, why: `course page ${course.status}` };
  const blocks = numbered(course.html, BLOCK_RE);
  if (!blocks.items.length) return { ok: false, why: 'no Block links on course page' };
  if (blocks.ambiguous) return { ok: false, why: 'two different handles share a Block number' };

  const parts = [];
  for (const b of blocks.items) {
    const bp = await get(`${BASE}/handle/123456789/${b.handle}`);
    if (bp.status !== 200) return { ok: false, why: `block ${b.n} page ${bp.status}` };
    const units = numbered(bp.html, UNIT_RE);
    if (units.ambiguous) return { ok: false, why: `block ${b.n}: two different handles share a Unit number` };
    parts.push({
      title: b.title,
      url: `${CANON}/handle/123456789/${b.handle}`,
      units: units.items.map((u) => ({ title: u.title, url: `${CANON}/handle/123456789/${u.handle}` })),
    });
  }
  return { ok: true, parts };
}

// Runs fn over items with at most CONC in flight, pausing DELAY ms after each item.
async function pool(items, fn) {
  let next = 0;
  const results = new Array(items.length);
  const worker = async () => {
    while (next < items.length) {
      const k = next++;
      results[k] = await fn(items[k], k);
      if (DELAY) await sleep(DELAY);
    }
  };
  await Promise.all(Array.from({ length: CONC }, worker));
  return results;
}

(async () => {
  const data = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  const targets = data
    .filter((r) => r.url && HANDLE_RE.test(r.url))
    .filter((r) => !ONLY || ONLY.has(String(r.code).toUpperCase()))
    .slice(0, LIMIT);
  console.error(`crawling ${targets.length} courses from ${BASE} with ${CONC} at a time`);

  let done = 0;
  const started = Date.now();
  const results = await pool(targets, async (row) => {
    let res;
    try {
      res = await crawlCourse(row);
    } catch (e) {
      res = { ok: false, why: `error: ${e.message}` };
    }
    done++;
    if (done % 25 === 0 || done === targets.length) {
      console.error(`  ${done}/${targets.length} done (${Math.round((Date.now() - started) / 1000)}s)`);
    }
    return { row, ...res };
  });

  const lines = ['code\tstatus\tblocks\tunits\twhy\turl'];
  let okCount = 0;
  let blockCount = 0;
  let unitCount = 0;
  for (const r of results) {
    const unitsHere = r.ok ? r.parts.reduce((n, p) => n + p.units.length, 0) : '';
    if (r.ok) {
      okCount++;
      blockCount += r.parts.length;
      unitCount += unitsHere;
    }
    lines.push([r.row.code, r.ok ? 'ok' : 'failed', r.ok ? r.parts.length : '', unitsHere, r.why || '', r.row.url]
      .join('\t'));
  }
  fs.writeFileSync(REPORT, lines.join('\n') + '\n');

  if (!DRY) {
    for (const r of results) if (r.ok) r.row.parts = r.parts; // failed rows keep whatever parts they had
    const tmp = DATA + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 1) + '\n');
    fs.renameSync(tmp, DATA);
  }
  console.error(
    `${okCount} courses read, ${results.length - okCount} failed (see ${REPORT}); ` +
    `${blockCount} blocks and ${unitCount} units ${DRY ? 'found (dry run, nothing written)' : 'written'}`,
  );
})().catch((e) => {
  console.error('crawl stopped:', e.message);
  process.exit(1);
});
