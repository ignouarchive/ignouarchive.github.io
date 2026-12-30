#!/usr/bin/env node
// Writes one static page per question-paper programme into papers/, grouped exactly as the Question papers list is.
// The grouping code is read from js/pyq.js itself, so both stay in step. Sources: data/pyq.json, data/course-books.html
// (course to programme links) and js/search-tabs.js (programme names).
// Usage: node scripts/build-paper-programme-pages.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'papers');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const pyq = JSON.parse(read('data/pyq.json'));
const src = read('js/pyq.js');
// The grouping functions: from CODE_PROG up to the course-row renderer.
const seg = src.slice(src.indexOf('  var CODE_PROG=null;'), src.indexOf('  // One course row:'));
const PROG_NAMES = JSON.parse(read('js/search-tabs.js').match(/^const PROG_NAMES=(.*);$/m)[1]);

// Course to programme links, as the page's own #res list has them.
const books = read('data/course-books.html');
const bookLis = [...books.matchAll(/data-progs="([^"]*)"[\s\S]{0,400}?<b>([^<]*)<\/b>/g)].map((m) => ({ progs: m[1], code: m[2] }));

const ctx = {
  PROG_NAMES,
  tx: () => null,
  document: {
    documentElement: { getAttribute: () => 'ready' },
    querySelectorAll: () => bookLis.map((l) => ({ getAttribute: (a) => (a === 'data-progs' ? l.progs : null), querySelector: () => ({ textContent: l.code }) })),
  },
};
vm.createContext(ctx);
vm.runInContext(seg, ctx);

const LEVEL_SLUG = ['bachelors', 'masters', 'pg-diploma', 'pg-certificate', 'diploma', 'certificate', 'other'];
const LEVEL_EN = ["Bachelor's Programmes", "Master's Programmes", 'PG Diploma Programmes', 'PG Certificate Programmes', 'Diploma Programmes', 'Certificate Programmes', 'Other programmes'];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const label = (s) => String(s).replace(/^([A-Za-z]+)(\d{4})$/, '$1 $2');
const slugOf = (code) => String(code).replace(/[^A-Za-z0-9-]+/g, '_');
const EXT = '<svg class="dl" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/></svg>';

// Group courses by programme, as renderPyq does.
const sessOrder = Object.keys(pyq.sessions);
const byCourse = {};
pyq.rows.forEach((r) => { (byCourse[r[1]] = byCourse[r[1]] || []).push(r); });
const byProg = {};
const codeOf = {};
Object.keys(byCourse).forEach((c) => {
  const key = ctx.groupKey(c);
  if (!byProg[key]) { byProg[key] = []; codeOf[key] = ctx.progOf(c); }
  byProg[key].push(c);
});
const levelOf = (grp) => {
  let li = ctx.levelOf(codeOf[grp]);
  const title = ctx.groupTitle(grp);
  if (li === 6 && Object.prototype.hasOwnProperty.call(ctx.LEVEL_BY_TEXT, title)) li = ctx.LEVEL_BY_TEXT[title];
  return li;
};
const collate = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

const HEAD_STYLE = '.pp-course{margin:0 0 1.2rem;padding:0}.pp-course h2{font-size:1rem;margin:.4rem 0}.pp-papers{list-style:none;padding:0;margin:0}.pp-papers li{border-bottom:1px solid currentColor;padding:.45rem 0}.pp-papers a{overflow-wrap:anywhere}';

function page(grp) {
  const li = levelOf(grp);
  const title = ctx.groupTitle(grp);
  const courses = byProg[grp].slice().sort((a, b) => collate.compare(a, b));
  const papers = courses.reduce((n, c) => n + byCourse[c].length, 0);
  const desc = `IGNOU ${title}: ${courses.length} courses with the question paper PDF links, by session.`;
  const canon = `https://archive.letsprepare.in/papers/${slugOf(codeOf[grp])}.html`;
  const sections = courses.map((c) => {
    const rows = byCourse[c].slice().sort((a, b) => sessOrder.indexOf(a[0]) - sessOrder.indexOf(b[0]));
    const lis = rows.map((r) => `      <li><a href="https://www.ignou.ac.in${esc(r[2])}" target="_blank" rel="noopener"><b>${esc(label(r[0]))}</b> ${EXT}</a></li>`).join('\n');
    return `  <section class="pp-course">\n    <h2>${esc(c)}</h2>\n    <ul class="pp-papers">\n${lis}\n    </ul>\n  </section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} question papers | IGNOU Archive</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canon}">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="IGNOU Archive">
<meta property="og:title" content="${esc(title)} question papers | IGNOU Archive">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<link rel="stylesheet" href="../styles.css?v=18">
<script defer src="../js/ui-controls.js"></script>
<style>${HEAD_STYLE}</style>
</head>
<body>
<header class="top">
  <div class="wrap">
    <div class="bar">
      <h1 class="site-title"><a class="brand" href="../">IGNOU Archive</a></h1>
    </div>
  </div>
</header>
<main class="wrap prog">
  <p><a href="../?level=${LEVEL_SLUG[li]}#pyq">&larr; Back to ${esc(LEVEL_EN[li])}</a></p>
  <h2>${esc(title)}</h2>
${sections}
</main>
</body>
</html>
`;
}

fs.mkdirSync(outDir, { recursive: true });
const keys = Object.keys(byProg);
const wanted = new Set(keys.map((k) => slugOf(codeOf[k]) + '.html'));
if (wanted.size !== keys.length) throw new Error('two programmes share a file name');
LEVEL_SLUG.forEach((sl) => wanted.add('level-' + sl + '.html'));
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.html') && !wanted.has(f)) fs.unlinkSync(path.join(outDir, f));
keys.forEach((k) => fs.writeFileSync(path.join(outDir, slugOf(codeOf[k]) + '.html'), page(k), 'utf8'));

// One page per level: its programmes in the Question papers order, each opening its own page in a new tab.
const levelBuckets = LEVEL_SLUG.map(() => []);
keys.forEach((k) => levelBuckets[levelOf(k)].push(k));
const sortProgs = (a, b) => (a.indexOf('C:') === 0) - (b.indexOf('C:') === 0) || collate.compare(ctx.groupTitle(a), ctx.groupTitle(b));
function levelPage(li) {
  const list = levelBuckets[li].slice().sort(sortProgs);
  const title = LEVEL_EN[li];
  const canon = `https://archive.letsprepare.in/papers/level-${LEVEL_SLUG[li]}.html`;
  const desc = `IGNOU ${title}: ${list.length} programmes with their question paper pages.`;
  const lis = list.map((k) => {
    const papers = byProg[k].reduce((n, c) => n + byCourse[c].length, 0);
    return `      <li><a href="${slugOf(codeOf[k])}.html" target="_blank" rel="noopener">${esc(ctx.groupTitle(k))} <small>${papers} ${papers === 1 ? 'paper' : 'papers'}</small> ${EXT}</a></li>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} question papers | IGNOU Archive</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canon}">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="IGNOU Archive">
<meta property="og:title" content="${esc(title)} question papers | IGNOU Archive">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<link rel="stylesheet" href="../styles.css?v=18">
<script defer src="../js/ui-controls.js"></script>
<style>.lvl-list{list-style:none;padding:0;margin:0 0 1rem}.lvl-list li{border-bottom:1px solid currentColor;padding:.6rem 0}.lvl-list a{overflow-wrap:anywhere}.lvl-list small{color:inherit;opacity:.7}</style>
</head>
<body>
<header class="top">
  <div class="wrap">
    <div class="bar">
      <h1 class="site-title"><a class="brand" href="../">IGNOU Archive</a></h1>
    </div>
  </div>
</header>
<main class="wrap prog">
  <p><a href="../#pyq">&larr; Back to Question papers</a></p>
  <h2>${esc(title)}</h2>
  <ul class="lvl-list">
${lis}
  </ul>
</main>
</body>
</html>
`;
}
LEVEL_SLUG.forEach((sl, li) => {
  if (!levelBuckets[li].length) return;
  fs.writeFileSync(path.join(outDir, 'level-' + sl + '.html'), levelPage(li), 'utf8');
});

// Counts per level, for checking against the Question papers list.
const per = LEVEL_EN.map(() => ({ progs: 0, papers: 0 }));
keys.forEach((k) => { const li = levelOf(k); per[li].progs++; byProg[k].forEach((c) => { per[li].papers += byCourse[c].length; }); });
console.log(`wrote ${keys.length} programme pages to papers/`);
per.forEach((p, i) => console.log(`${LEVEL_EN[i]}: ${p.progs} programmes, ${p.papers} papers`));
