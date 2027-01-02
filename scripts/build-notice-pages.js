#!/usr/bin/env node
// Writes one small page per notice into notice/<id>.html, so a shared notice link shows the notice
// in link previews (crawlers do not run scripts, so the ?item= address alone shows the homepage tags).
// Each page carries the notice's own title and description, and forwards visitors to the notice with a script.
// Each also gets a preview picture of the notice, notice/<id>-<hash>.png (needs Playwright to draw; the hash
// changes with the notice, so apps fetch the new picture). Without Playwright the page uses og.png.
// No og:url, canonical or meta refresh: preview fetchers follow them and would show another page's tags.
// IDs follow js/notices.js: "n-" + slug(date + title), with "-2", "-3"... for repeats, numbered after sorting by date (newest first).
// Usage: node scripts/build-notice-pages.js          (write; removes stale notice pages)
//        node scripts/build-notice-pages.js --check  (exit 1 if pages are out of date)
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'notice');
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

function minutes(t) {
  const m = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(String(t || '').trim());
  return m ? (Number(m[1]) % 12 + (/p/i.test(m[3]) ? 12 : 0)) * 60 + Number(m[2]) : null;
}
// The 1200x630 preview picture. Short session lists are shown in full; long ones (one row per study centre) as a summary.
function card(n) {
  const rows = n.sessions || [];
  let list = '';
  if (rows.length && rows.length <= 4) {
    list = '<ul>' + rows.map((s) => `<li><b>${esc(s.time)}</b><span>${esc(s.name || (s.centre ? 'Study centre ' + s.centre : ''))}</span></li>`).join('') + '</ul>';
  } else if (rows.length) {
    const times = rows.map((s) => s.time).filter((t) => minutes(t) !== null).sort((a, b) => minutes(a) - minutes(b));
    const range = times.length ? `, ${times[0]} to ${times[times.length - 1]}` : '';
    list = `<p>${rows.length} sessions for study centres${esc(range)}. Open for your centre's ${rows.some((s) => s.link) ? 'time and link' : 'dates'}.</p>`;
  }
  return `<!doctype html><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:#163e34;color:#f4efe3;font-family:"Liberation Serif","Times New Roman",serif;padding:52px 72px;display:flex;flex-direction:column}
footer,.kind,li b{font-family:"Liberation Sans",Arial,sans-serif;color:#e3b656;font-weight:700}
main{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:.7em;font-size:34px;line-height:1.3;overflow:hidden}
.kind{font-size:.82em}
h1{font-size:1.85em;line-height:1.12}
ul{list-style:none;font-size:.9em}
li{display:flex;gap:24px}
li b{min-width:5.2em;font-size:.9em}
footer{font-size:24px;margin-top:24px}
</style>
<main><div class="kind">${esc([n.category, n.rc ? 'RC ' + n.rc : ''].filter(Boolean).join(', '))}</div>
<h1>${esc(n.title || 'Notice')}</h1>${n.text ? `<p>${esc(n.text)}</p>` : ''}${list}</main>
<footer>IGNOU Archive</footer>`;
}

const all = (data.notices || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
const seen = {};
const pages = {};
const images = {};
const check = process.argv.includes('--check');
let chromium = null;
if (!check) {
  try { chromium = require('playwright').chromium; }
  catch (e) {
    try { chromium = require(path.join(require('child_process').execSync('npm root -g').toString().trim(), 'playwright')).chromium; }
    catch (e2) { console.warn('Playwright not found: no new preview pictures will be drawn'); }
  }
}
for (const n of all) {
  const base = 'n-' + slug((n.date || '') + ' ' + (n.title || ''));
  seen[base] = (seen[base] || 0) + 1;
  const id = seen[base] > 1 ? base + '-' + seen[base] : base;
  const title = n.title || 'Notice';
  const when = n.date ? ' (' + n.date + ')' : '';
  const desc = clip([n.rc ? 'RC ' + n.rc + '.' : '', n.text || title].filter(Boolean).join(' '), 200) || title;
  const home = '../?item=' + encodeURIComponent(id) + '#notices';
  const art = card(n);
  const png = id + '-' + crypto.createHash('sha1').update(art).digest('hex').slice(0, 8) + '.png';
  const drawn = chromium || fs.existsSync(path.join(outDir, png));
  if (drawn) images[png] = art;
  const image = IMAGE_SITE + (drawn ? '/notice/' + png : '/og.png');
  pages[id + '.html'] = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}${esc(when)} · IGNOU Archive</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="article">
<meta property="og:site_name" content="IGNOU Archive">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<p><a href="${esc(home)}">${esc(title)}${esc(when)}: open this notice on IGNOU Archive</a></p>
<script>(function(u){var l=new URLSearchParams(location.search).get("lang");location.replace(l&&/^[a-z]{2}$/.test(l)?u.replace("?","?lang="+l+"&"):u);})(${JSON.stringify(home)});</script>
</body>
</html>
`;
}

async function main() {
  let stale = false;
  const existing = fs.existsSync(outDir) ? fs.readdirSync(outDir).filter((f) => /\.(html|png)$/.test(f)) : [];
  const missing = Object.keys(images).filter((f) => !fs.existsSync(path.join(outDir, f)));
  if (missing.length && !check) {
    fs.mkdirSync(outDir, { recursive: true });
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    for (const name of missing) {
      await page.setContent(images[name]);
      // Long notices: shrink the text until it fits.
      await page.evaluate(() => {
        const m = document.querySelector('main');
        for (let size = 34; size > 20 && m.scrollHeight > m.clientHeight; size--) m.style.fontSize = (size - 1) + 'px';
      });
      await page.screenshot({ path: path.join(outDir, name) });
    }
    await browser.close();
  }
  for (const [name, body] of Object.entries(pages)) {
    const file = path.join(outDir, name);
    const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (current !== body) {
      stale = true;
      if (!check) { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(file, body, 'utf8'); }
    }
  }
  for (const f of existing) {
    if (!pages[f] && !images[f]) {
      stale = true;
      if (!check) fs.unlinkSync(path.join(outDir, f));
    }
  }
  if (check) {
    if (stale) { console.error('notice pages are out of date: run node scripts/build-notice-pages.js'); process.exit(1); }
    console.log('notice pages are up to date (' + Object.keys(pages).length + ' pages)');
  } else {
    console.log('wrote ' + Object.keys(pages).length + ' notice pages, drew ' + missing.length + ' pictures');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
