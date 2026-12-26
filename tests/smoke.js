// Smoke test for the homepage. Run from the repo root while a static server is up:
//   python3 -m http.server 8000 &
//   BASE_URL=http://localhost:8000 node tests/smoke.js
// Needs the playwright package. Exits with status 1 if any check fails.
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:8000';
const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok, detail });

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  const cspErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) cspErrors.push(m.text()); });

  await page.goto(BASE + '/index.html', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  await page.waitForFunction(() => document.documentElement.getAttribute('data-partials') === 'ready', null, { timeout: 15000 });

  // Tabs: each path opens its own panel.
  for (const tab of ['courses', 'contacts', 'links']) {
    await page.goto(BASE + '/index.html#' + tab, { waitUntil: 'load' });
    await page.waitForTimeout(150);
    const visible = await page.evaluate(() => [...document.querySelectorAll('[data-panel]')].filter((e) => !e.hidden).map((e) => e.dataset.panel));
    check(`tab #${tab} opens its panel`, visible.length === 1 && visible[0] === tab, visible.join(','));
  }

  // Course search: code order and programme matching.
  await page.goto(BASE + '/index.html#courses', { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('#res li').length > 0, null, { timeout: 15000 });
  const shownFor = async (q) => {
    await page.fill('#q', q);
    await page.waitForTimeout(200);
    return page.evaluate(() => [...document.querySelectorAll('#res li')].filter((li) => !li.hidden).map((li) => li.querySelector('b').textContent));
  };
  const meg = await shownFor('MEG');
  const sorted = [...meg].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  check('MEG results are in code order', JSON.stringify(meg) === JSON.stringify(sorted), meg.slice(0, 5).join(','));
  const maeg = await shownFor('MAEG');
  check('MAEG finds its courses', maeg.length >= 17, `found ${maeg.length}`);
  const old = await shownFor('MEDS-41');
  check('old code MEDS-41 finds MEDS-041', old.includes('MEDS-041'), old.join(','));
  await page.fill('#q', '');

  // Assignments tab: data loads only when the tab opens, and the hero search hides.
  await page.goto(BASE + '/index.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.click('.tab[data-tab="assignments"]');
  await page.waitForTimeout(1500);
  await page.fill('#aq', 'MCS');
  await page.waitForTimeout(400);
  const rows = await page.evaluate(() => document.querySelectorAll('#ares .pgrp').length);
  check('assignments load after the tab opens', rows > 0, `${rows} groups`);
  const heroHidden = await page.evaluate(() => document.querySelector('#q').offsetParent === null);
  check('hero search hidden on assignments', heroHidden);

  // Assignments search with the old redirect page.
  const redirect = await page.goto(BASE + '/assignments.html', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  check('assignments.html redirects to the tab', (await page.evaluate(() => location.hash)) === '#assignments');

  // Security policy and offline support.
  check('no Content Security Policy violations', cspErrors.length === 0, cspErrors.slice(0, 2).join(' | '));
  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r; });
  check('service worker registered', sw);

  // Generated sections (see scripts/build-content.js) and sign-in gating.
  await page.goto(BASE + '/index.html#links', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.evaluate(() => window.loadCourseBooks());
  const counts = await page.evaluate(() => ({
    groups: document.querySelectorAll('.quick .cat').length,
    links: document.querySelectorAll('.quick .cat li a').length,
    states: document.querySelectorAll('#centres .state').length,
    centres: document.querySelectorAll('#centres details.rc').length,
    desk: document.querySelectorAll('.desk li').length,
    courses: document.querySelectorAll('#res li').length,
  }));
  check('quick links: 8 groups, 22 links (Telegram and WhatsApp are on the Communities page)', counts.groups === 8 && counts.links === 22, JSON.stringify(counts));
  check('regional centres: 32 states, 58 centres', counts.states === 32 && counts.centres === 58, `${counts.states}/${counts.centres}`);
  check('helpdesk: 17 rows', counts.desk === 17, `${counts.desk}`);
  check('course books: all rows rendered', counts.courses === 1839, `${counts.courses}`);
  const signedOut = await page.evaluate(() => ({
    fb: getComputedStyle(document.getElementById('feedbackLink')).display !== 'none',
    suggest: [...document.querySelectorAll('.suggest-row')].length > 0 && [...document.querySelectorAll('.suggest-row')].every((r) => getComputedStyle(r).display !== 'none'),
  }));
  check('feedback button visible to all', signedOut.fb);
  check('suggest-an-edit visible when signed out', signedOut.suggest);
  await page.click('.hdr-tools details.settings > summary');
  await page.click('#feedbackLink');
  await page.waitForTimeout(150);
  const note = await page.evaluate(() => (document.querySelector('.fb-note') || {}).textContent || '');
  const sendable = await page.evaluate(() => !document.querySelector('.fb-dlg button[type=submit]').disabled);
  check('feedback can be sent without signing in', sendable && !/sign in/i.test(note), note);
  await page.keyboard.press('Escape');

  await browser.close();
  let failed = 0;
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? '  (' + r.detail + ')' : ''}`);
    if (!r.ok) failed++;
  }
  console.log(`${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('test run failed:', e.message); process.exit(1); });
