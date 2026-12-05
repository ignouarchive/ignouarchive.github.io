#!/usr/bin/env node
// Regenerates the course list in index.html from courses.json.
// Usage: node scripts/build.js          (write)
//        node scripts/build.js --check  (exit 1 if index.html is out of date)
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const indexPath = path.join(root, 'index.html');
const dataPath = path.join(root, 'courses.json');
const OPEN = '<ul class="res" id="res">';

const esc = (s, attr) => {
  let out = String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#x27;');
  if (attr) out = out.replace(/"/g, '&quot;');
  return out;
};

function renderRow(r) {
  const attrs = [];
  if (r.progs) attrs.push(`data-progs="${esc(r.progs, true)}"`);
  if (r.alias) attrs.push(`data-alias="${esc(r.alias, true)}"`);
  const open = attrs.length ? `<li ${attrs.join(' ')}>` : '<li>';
  const small = r.alsoCode ? `<small>(also ${esc(r.alsoCode)})</small>` : '';
  return `${open}<a href="${esc(r.url, true)}" target="_blank" rel="noopener"><b>${esc(r.code)}</b>${small}<span>${esc(r.title)}</span></a></li>`;
}

function renderList(rows) {
  return OPEN + '\n' + rows.map(renderRow).join('\n') + '\n';
}

function build(html, rows) {
  const a = html.indexOf(OPEN);
  if (a < 0) throw new Error('course list opening tag not found in index.html');
  const b = html.indexOf('</ul>', a);
  if (b < 0) throw new Error('course list closing tag not found in index.html');
  return html.slice(0, a) + renderList(rows) + html.slice(b);
}

const rows = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const html = fs.readFileSync(indexPath, 'utf8');
const next = build(html, rows);

if (process.argv.includes('--check')) {
  if (next !== html) {
    console.error('index.html is out of date with courses.json; run: node scripts/build.js');
    process.exit(1);
  }
  console.log(`course list up to date (${rows.length} rows)`);
} else {
  if (next !== html) fs.writeFileSync(indexPath, next, 'utf8');
  console.log(`wrote ${rows.length} rows to index.html`);
}
