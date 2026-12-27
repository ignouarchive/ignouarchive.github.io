#!/usr/bin/env node
// Writes one plain-HTML page per programme code into programmes/, so search engines can read the assignment list
// without running scripts. Also rewrites sitemap.xml to list the home page, privacy page and every programme page.
// Source: data/assignments-data.json (rows with a multi-code programme value appear on each of its codes' pages).
// Usage: node scripts/build-programme-pages.js
'use strict';
const DL=`<svg class="dl" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>`;
const EXT=`<svg class="dl" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/></svg>`;
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data', 'assignments-data.json'), 'utf8'));
const SITE = 'https://archive.letsprepare.in';
const outDir = path.join(root, 'programmes');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = (code) => code.replace(/[^A-Za-z0-9-]+/g, '_');

// Group rows by each programme code they name.
const groups = {};
for (const r of data.master || []) {
  for (const code of String(r.programme || '').split(/\s*,\s*/).filter(Boolean)) {
    (groups[code] = groups[code] || []).push(r);
  }
}
const codes = Object.keys(groups).sort();

// The data's "updated" date (dd-mm-yyyy or yyyy-mm-dd) as an ISO date for the sitemap.
function isoDate(s) {
  const m = String(s || '').match(/^(\d{2})-(\d{2})-(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '');
}
const lastmod = isoDate(data.updated);

const FONTS = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400&display=swap';

function dueText(r) {
  const a = r.dueDec || '';
  const b = r.dueDecPage && r.dueDecPage !== a ? r.dueDecPage : '';
  return b ? `${esc(a)} / ${esc(b)}` : esc(a);
}

function page(code) {
  const rows = groups[code].slice().sort((x, y) => String(x.course).localeCompare(String(y.course), 'en', { numeric: true }));
  const name = (data.programmes[code] && data.programmes[code].name) || code;
  const title = `${name} (${code}) assignments | IGNOU Archive`;
  const desc = `IGNOU ${name} (${code}) assignments: ${rows.length} courses with the official assignment PDF links, session, maximum marks and due dates.`;
  const courseIds = new Map(); rows.forEach((r) => { if (!courseIds.has(r.course)) courseIds.set(r.course, `c${courseIds.size + 1}`); });
  const seenCourse = new Set();
  const trs = rows.map((r) => `        <tr${seenCourse.has(r.course) ? '' : (seenCourse.add(r.course), ` id="${courseIds.get(r.course)}"`)}>
          <td><b>${esc(r.course)}</b></td>
          <td>${esc(r.title)}</td>
          <td>${esc(r.medium)}</td>
          <td>${esc(r.sessions)}</td>
          <td>${esc(r.maxMarks)}</td>
          <td>${esc(r.dueJune)}</td>
          <td>${dueText(r)}</td>
          <td>${r.url ? `<a href="${esc(r.url)}" rel="noopener">PDF ${EXT}</a>` : ''}</td>
        </tr>`).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="google-adsense-account" content="ca-pub-3747800160628948">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${SITE}/programmes/${slug(code)}.html">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="IGNOU Archive">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/programmes/${slug(code)}.html">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="${FONTS}" rel="stylesheet">
<link rel="stylesheet" href="../styles.css?v=2">
<script defer src="../js/ui-controls.js"></script>
<style>.prog table{border-collapse:collapse;font-size:.85rem;min-width:46rem;width:100%}.prog th,.prog td{padding:.45rem .55rem;text-align:left;vertical-align:top;border-bottom:1px solid currentColor;white-space:normal}.prog td:first-child{white-space:nowrap}.prog .table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}</style>
</head>
<body>
<header class="top">
  <div class="wrap">
    <div class="bar">
      <h1 class="site-title"><a class="brand" href="../">IGNOU Archive</a></h1>
    </div>
    <nav aria-label="Main" data-i18n-aria="navMain" class="tabs2">
      <a class="tab" data-tab="links" href="../#links">Links</a>
      <a class="tab" data-tab="courses" href="../#courses">Course books</a>
      <a class="tab" data-tab="contacts" href="../#contacts">Contacts</a>
      <a class="tab" data-tab="assignments" href="../#assignments" aria-current="page">Assignments</a>
      <a class="tab" data-tab="pyq" href="../#pyq">Question papers</a>
      <a class="tab" data-tab="notices" href="../#notices">Notices</a>
    </nav>
  </div>
</header>
<main class="wrap prog">
  <p><a href="../#assignments">Back to all assignments</a></p>
  <h2>${esc(name)} <small>(${esc(code)})</small></h2>
  <p>${rows.length} ${rows.length === 1 ? 'course' : 'courses'} listed. Due dates are for the June and December term-end examinations.${lastmod ? ` Updated ${esc(data.updated)}.` : ''}</p>
  ${courseIds.size > 1 ? `<nav class="jump" aria-label="Courses on this page" data-i18n-aria="jumpAria"><ul>${[...courseIds].map(([c, id]) => `<li><a href="#${id}"><b>${esc(c)}</b></a></li>`).join('')}</ul></nav>` : ''}
  <div class="table-wrap">
  <table>
    <thead>
      <tr><th>Course</th><th>Title</th><th>Medium</th><th>Sessions</th><th>Max marks</th><th>Due June</th><th>Due Dec</th><th>Assignment</th></tr>
    </thead>
    <tbody>
${trs}
    </tbody>
  </table>
  </div>
  <p class="fine" data-i18n="fineProgramme">IGNOU Archive is an unofficial student guide. Check the official IGNOU website for the authoritative list.</p>
</main>
</body>
</html>
`;
}

// Level pages: one per programme level. The Assignments tab's "Programme pages" level cards link here in the same tab.
const LEVELS = [
  ["Bachelor's Programmes", 'bachelors'],
  ["Master's Programmes", 'masters'],
  ['PG Diploma Programmes', 'pg-diploma'],
  ['PG Certificate Programmes', 'pg-certificate'],
  ['Diploma Programmes', 'diploma'],
  ['Certificate Programmes', 'certificate'],
];

function levelPage(level) {
  const items = (data.programme || []).filter((p) => p.group === level)
    .slice().sort((x, y) => String(x.label).localeCompare(String(y.label), 'en', { numeric: true }));
  const title = `${level} assignments | IGNOU Archive`;
  const desc = `IGNOU ${level}: ${items.length} assignment lists with the official PDF links.`;
  const canon = `${SITE}/programmes/level-${LEVELS.find(([l]) => l === level)[1]}.html`;
  const lis = items.map((p) => `      <li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.label)} ${EXT}</a></li>`).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="google-adsense-account" content="ca-pub-3747800160628948">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canon}">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="IGNOU Archive">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="${FONTS}" rel="stylesheet">
<link rel="stylesheet" href="../styles.css?v=2">
<script defer src="../js/ui-controls.js"></script>
<style>.lvl-list{list-style:none;padding:0;margin:0 0 1rem}.lvl-list li{border-bottom:1px solid currentColor;padding:.6rem 0}.lvl-list a{overflow-wrap:anywhere}</style>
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
  <p><a href="../#assignments">&larr; Back to Assignments</a></p>
  <h2>${esc(level)}</h2>
  <ul class="lvl-list">
${lis}
  </ul>
</main>
</body>
</html>
`;
}

fs.mkdirSync(outDir, { recursive: true });
const levelFiles = LEVELS.map(([level, s]) => ({ file: `level-${s}.html`, level }));
const wanted = new Set([...codes.map((c) => slug(c) + '.html'), ...levelFiles.map((l) => l.file)]);
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.html') && !wanted.has(f)) fs.unlinkSync(path.join(outDir, f));
for (const code of codes) fs.writeFileSync(path.join(outDir, slug(code) + '.html'), page(code), 'utf8');
for (const { file, level } of levelFiles) fs.writeFileSync(path.join(outDir, file), levelPage(level), 'utf8');

const urls = [`${SITE}/`, `${SITE}/pages/privacy.html`, ...codes.map((c) => `${SITE}/programmes/${slug(c)}.html`), ...levelFiles.map((l) => `${SITE}/programmes/${l.file}`)];
const lm = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '';
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>\n    <loc>${u}</loc>${lm}\n  </url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(root, 'sitemap.xml'), xml, 'utf8');
console.log(`wrote ${codes.length} programme pages to programmes/ and ${urls.length} URLs to sitemap.xml`);
