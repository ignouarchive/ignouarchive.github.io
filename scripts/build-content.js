#!/usr/bin/env node
// Regenerates two editable sections of index.html from JSON files:
//   data/quick-links.json      -> partials/quick-links.html (written into index.html's slot)
//   data/regional-centres.json -> partials/centres.html (written into index.html's slot)
//   data/helpdesk.json         -> partials/helpdesk.html (All India helpdesk list, written into index.html's slot)
//   partials/contact.html, partials/notices.html are hand-written; they are also written into index.html's slots.
//   data/courses.json          -> data/course-books.html (Course books rows, fetched on first use by js/search-tabs.js)
// Usage: node scripts/build-content.js          (write)
//        node scripts/build-content.js --check  (exit 1 if index.html is out of date)
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const indexPath = path.join(root, 'index.html');
const linksData = JSON.parse(fs.readFileSync(path.join(root, 'data', 'quick-links.json'), 'utf8'));
const centresData = JSON.parse(fs.readFileSync(path.join(root, 'data', 'regional-centres.json'), 'utf8'));
const helpdeskData = JSON.parse(fs.readFileSync(path.join(root, 'data', 'helpdesk.json'), 'utf8'));
const courseRows = JSON.parse(fs.readFileSync(path.join(root, 'data', 'courses.json'), 'utf8'));

// Text is escaped; `note` and `channel` fields are trusted inline HTML (links only).
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#x27;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');
const ext = (url) => `href="${attr(url)}" target="_blank" rel="noopener"`;

function renderQuick(data) {
  const cats = data.categories.map((c) => {
    const ml = c.icon.marginLeft;
    const mr = Math.abs(ml);
    const items = c.items.map((it) =>
      `        <li><a ${/^https?:\/\//.test(it.url) ? ext(it.url) : `href="${attr(it.url)}"`}${it.i18n ? ` data-i18n="${attr(it.i18n)}"` : ''}>${esc(it.label)}</a>${it.note ? `<small>${esc(it.note)}</small>` : ''}</li>`
    ).join('\n');
    return `      <div class="cat"><h3><svg class="ci" style="margin-left:${ml}em;margin-right:calc(.35rem + ${mr}em)" viewBox="0 0 24 24" aria-hidden="true"><path d="${attr(c.icon.path)}"/></svg>${c.headingUrl ? `<a href="${attr(c.headingUrl)}"><span data-i18n="${attr(c.i18n)}">${esc(c.heading)}</span></a>` : `<span data-i18n="${attr(c.i18n)}">${esc(c.heading)}</span>`}</h3><ul>\n${items}\n      </ul></div>`;
  });
  return `<div class="quick">\n${cats.join('\n')}\n    </div>`;
}

function renderCentre(c) {
  const head = `<summary>Regional Centre ${esc(c.name)}</summary>`;
  const open = c.open ? ' open' : '';
  // Each centre links to the Notices tab, filtered to that centre (the Notices filter reads ?nrc=).
  // Only Bhubaneswar and Rairangpur have their notices link shown for now.
  const noticesCentres = ['Bhubaneswar', 'Rairangpur'];
  const notices = noticesCentres.includes(c.name)
    ? `<p class="rc-notices"><a href="?nrc=${encodeURIComponent(c.name)}#notices" data-i18n="secNotices">Notices</a></p>`
    : '';
  if (c.note) return `        <div class="rc-card"><details class="rc" data-rc="${attr(c.name)}"${open}>${head}<p>${c.note}</p>${notices}</details></div>`;
  let dl = '';
  if (c.email) dl += `<dt>Email</dt><dd><a href="mailto:${attr(c.email)}">${esc(c.email)}</a></dd>`;
  if (c.phones && c.phones.length) {
    dl += '<dt>Phone</dt>' + c.phones.map((p) => `<dd><a href="tel:${attr(p.tel)}">${esc(p.display)}</a></dd>`).join('');
  }
  // Official IGNOU page for the centre (http, from the IGNOU regional centres list), shown when known.
  if (c.website) {
    const shown = c.website.replace(/^https?:\/\//, '').replace(/\/$/, '');
    dl += `<dt data-i18n="websiteLabel">Website</dt><dd><a href="${attr(c.website)}" target="_blank" rel="noopener">${esc(shown)}</a></dd>`;
  }
  // Optional extra lines below the main contacts: mail queries, help desk, escalation, RC notice links.
  let more = '';
  if (c.queries) {
    const rows = c.queries.map((q) => {
      const detail = q.detail ? `<br><small>${esc(q.detail)}</small>` : '';
      return `<dt>${esc(q.label)}</dt><dd><a href="mailto:${attr(q.email)}">${esc(q.email)}</a>${detail}</dd>`;
    }).join('');
    more += `<p>${esc(c.queriesIntro)}</p><dl>${rows}</dl>`;
  }
  if (c.helpdesk) {
    const phones = c.helpdesk.phones.map((p) => `<dt>${esc(p.label)}</dt><dd><a href="tel:${attr(p.tel)}">${esc(p.display)}</a></dd>`).join('');
    more += `<p><strong>Help desk</strong> ${esc(c.helpdesk.hours)}</p><dl>${phones}</dl>`;
  }
  if (c.escalation) more += `<p>${esc(c.escalation)}</p>`;
  if (c.circulars) {
    const links = c.circulars.map((l) => `<a href="${attr(l.url)}" target="_blank" rel="noopener">${esc(l.text)}</a>`).join(', ');
    more += `<p>RC notices: ${links}</p>`;
  }
  return `        <div class="rc-card"><details class="rc" data-rc="${attr(c.name)}"${open}>${head}<dl>${dl}</dl>${more}${notices}</details></div>`;
}

function renderCentres(data) {
  return data.states.map((s) => {
    const parts = [
      `      <div class="state" hidden data-state="${attr(s.name)}">`,
      `        <h3>${esc(s.name)}</h3>`,
      ...s.centres.map(renderCentre),
    ];
    if (s.channel) parts.push(`        <p class="channel">${s.channel}</p>`);
    parts.push('      </div>');
    return parts.join('\n');
  }).join('\n');
}

function renderHelpdesk(data) {
  const rows = data.rows.map((r) => {
    const groups = r.groups.map((g) =>
      `<span>${g.map((l) => `<a href="${attr(l.href)}">${esc(l.text)}</a>`).join('')}</span>`
    ).join('');
    return `      <li><strong>${esc(r.label)}</strong>${groups}</li>`;
  });
  return `    <ul class="desk">\n${rows.join('\n')}\n    </ul>`;
}

function renderCourse(r) {
  // Rows start hidden: js/search-tabs.js shows the matches once a search runs.
  const attrs = ['hidden'];
  if (r.progs) attrs.push(`data-progs="${attr(r.progs)}"`);
  if (r.alias) attrs.push(`data-alias="${attr(r.alias)}"`);
  const open = attrs.length ? `<li ${attrs.join(' ')}>` : '<li>';
  const small = r.alsoCode ? `<small>(also ${esc(r.alsoCode)})</small>` : '';
  // Zero-width break after a slash that has no space after it, so long titles wrap cleanly.
  const title = esc(r.title).replace(/\/(?! )/g, '/&#8203;');
  const body = `<b>${esc(r.code)}</b>${small}<span>${title}</span>`;
  // A row without a url is shown as plain text, not a link.
  const link = r.url ? `<a ${ext(r.url)}>${body}</a>` : body;
  return `${open}${link}${r.parts ? renderParts(r.parts) : ''}</li>`;
}

// Blocks and units of a course, under its row. Nested links are <a> inside a <details>, not <li>,
// so the row count in #res stays one per course.
function renderParts(parts) {
  const blocks = parts.map((b) => {
    const units = b.units.map((u) => `<a ${ext(u.url)}>${esc(u.title)}</a>`).join('');
    return `<div class="part"><a ${ext(b.url)}>${esc(b.title)}</a><div class="part-units">${units}</div></div>`;
  }).join('');
  return `<details class="parts"><summary data-i18n="blocksUnits">Blocks and units</summary><div class="parts-list">${blocks}</div></details>`;
}

// The rows are fetched on first use (js/search-tabs.js), so they stay out of the page's first load.
function renderCourseFragment(rows) {
  return rows.map(renderCourse).join('\n') + '\n';
}

function replaceBetween(html, startMark, endMark, body) {
  const a = html.indexOf(startMark);
  const b = html.indexOf(endMark);
  if (a < 0 || b < 0 || b < a) throw new Error(`markers ${startMark} / ${endMark} not found in index.html`);
  return html.slice(0, a + startMark.length) + '\n' + body + '\n    ' + html.slice(b);
}

let html = fs.readFileSync(indexPath, 'utf8');
// Quick links, Regional Centre contacts and helpdesk live in partials/, loaded by js/partials.js.
const partials = {
  'partials/quick-links.html': renderQuick(linksData) + '\n',
  'partials/centres.html': renderCentres(centresData) + '\n',
  'partials/helpdesk.html': renderHelpdesk(helpdeskData) + '\n',
};
const courseFragmentPath = path.join(root, 'data', 'course-books.html');
const courseFragment = renderCourseFragment(courseRows);
const courseFragmentOld = fs.existsSync(courseFragmentPath) ? fs.readFileSync(courseFragmentPath, 'utf8') : '';
let next = html;
// Every partial is written into its slot in index.html, so the page's first HTML already holds the content
// (search engines read it without running scripts). The slot's data-include is removed; js/partials.js then has nothing to fetch.
const slots = {
  'quick-links': partials['partials/quick-links.html'],
  'centres': partials['partials/centres.html'],
  'helpdesk': partials['partials/helpdesk.html'],
  'notices-tab': fs.readFileSync(path.join(root, 'partials', 'notices.html'), 'utf8'),
  'contact-us': fs.readFileSync(path.join(root, 'partials', 'contact.html'), 'utf8'),
};
for (const [id, body] of Object.entries(slots)) {
  const re = new RegExp('<div id="' + id + '"(?: data-include="[^"]*")?>(?:<!--partial:' + id + '-->[\\s\\S]*?<!--/partial:' + id + '-->)?</div>');
  if (!re.test(next)) throw new Error('slot ' + id + ' not found in index.html');
  next = next.replace(re, () => '<div id="' + id + '"><!--partial:' + id + '-->\n' + body + '<!--/partial:' + id + '--></div>');
}

// The Contacts state picker lists every state in regional-centres.json, in the same order as the state sections.
const stateOptions = centresData.states.map((s) => `        <option>${esc(s.name)}</option>`).join('\n');
const stateSelect = /(<select id="state">\n        <option value="" data-i18n="selState">Select state<\/option>\n)[\s\S]*?(\n      <\/select>)/;
if (!stateSelect.test(next)) throw new Error('state picker not found in index.html');
next = next.replace(stateSelect, (m, head, tail) => head + stateOptions + tail);

let partialsOut = true;
for (const [rel, body] of Object.entries(partials)) {
  const file = path.join(root, rel);
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (current !== body) partialsOut = false;
  if (!process.argv.includes('--check') && current !== body) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body, 'utf8');
  }
}

const coursesOut = courseFragment === courseFragmentOld;

if (process.argv.includes('--check')) {
  if (next !== html || !partialsOut) {
    console.error('index.html or partials/ is out of date with data/*.json; run: node scripts/build-content.js');
    process.exit(1);
  }
  if (!coursesOut) {
    console.error('data/course-books.html is out of date with courses.json; run: node scripts/build-content.js');
    process.exit(1);
  }
  console.log('index.html, partials/ and data/course-books.html match data/*.json');
} else {
  if (next !== html) fs.writeFileSync(indexPath, next, 'utf8');
  if (!coursesOut) fs.writeFileSync(courseFragmentPath, courseFragment, 'utf8');
  console.log(`wrote ${linksData.categories.length} link groups, ${centresData.states.length} states, ${helpdeskData.rows.length} helpdesk rows to partials/, and ${courseRows.length} course rows to data/course-books.html`);
}
