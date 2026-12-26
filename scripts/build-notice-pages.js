#!/usr/bin/env node
// Writes one small page per notice into notice/<id>.html, so a shared notice link shows the notice
// in link previews (crawlers do not run scripts, so the ?item= address alone shows the homepage tags).
// Each page carries the notice's own title and description, and forwards visitors to the notice on the homepage.
// IDs follow js/notices.js: "n-" + slug(date + title), with "-2", "-3"... for repeats, numbered after sorting by date (newest first).
// Usage: node scripts/build-notice-pages.js          (write; removes stale notice pages)
//        node scripts/build-notice-pages.js --check  (exit 1 if pages are out of date)
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'notice');
const SITE = 'https://archive.letsprepare.in';          // canonical domain (the same files are also served at ignouarchive.github.io)
const IMAGE_SITE = 'https://ignouarchive.github.io';   // preview image host
const data = JSON.parse(fs.readFileSync(path.join(root, 'data', 'notices.json'), 'utf8'));

function slug(s) {
  return String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function clip(s, n) {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t;
}

const all = (data.notices || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
const seen = {};
const pages = {};
for (const n of all) {
  const base = 'n-' + slug((n.date || '') + ' ' + (n.title || ''));
  seen[base] = (seen[base] || 0) + 1;
  const id = seen[base] > 1 ? base + '-' + seen[base] : base;
  const title = n.title || 'Notice';
  const when = n.date ? ' (' + n.date + ')' : '';
  const desc = clip([n.rc ? 'RC ' + n.rc + '.' : '', n.text || title].filter(Boolean).join(' '), 200) || title;
  const home = '../?item=' + encodeURIComponent(id) + '#notices';
  const url = SITE + '/notice/' + id + '.html';
  pages[id + '.html'] = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}${esc(when)} · IGNOU Archive</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="article">
<meta property="og:site_name" content="IGNOU Archive">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${IMAGE_SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url=${esc(home)}">
</head>
<body>
<p><a href="${esc(home)}">${esc(title)}${esc(when)}: open this notice on IGNOU Archive</a></p>
<script>location.replace(${JSON.stringify(home)});</script>
</body>
</html>
`;
}

const check = process.argv.includes('--check');
let stale = false;
const existing = fs.existsSync(outDir) ? fs.readdirSync(outDir).filter((f) => f.endsWith('.html')) : [];
for (const [name, body] of Object.entries(pages)) {
  const file = path.join(outDir, name);
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (current !== body) {
    stale = true;
    if (!check) { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(file, body, 'utf8'); }
  }
}
for (const f of existing) {
  if (!pages[f]) {
    stale = true;
    if (!check) fs.unlinkSync(path.join(outDir, f));
  }
}
if (check) {
  if (stale) { console.error('notice pages are out of date: run node scripts/build-notice-pages.js'); process.exit(1); }
  console.log('notice pages are up to date (' + Object.keys(pages).length + ' pages)');
} else {
  console.log('wrote ' + Object.keys(pages).length + ' notice pages');
}
