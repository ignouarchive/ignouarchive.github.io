// IGNOU PDF viewer page. Reads ?src= (an IGNOU PDF address), downloads it once
// the reader opens it, keeps a copy in this browser's Cache Storage under a
// separate cache name, and draws its pages to canvas with pdf.js. If IGNOU's
// server does not allow the archive to read the file, the page says so and
// the "Open original" link is still there.
(function () {
  'use strict';

  var PDF_CACHE = 'ignou-pdf-v1';
  var PDF_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var MAX_CACHE_BYTES = 60 * 1024 * 1024;
  var ALLOWED = /^https:\/\/([a-z0-9-]+\.)*ignou\.ac\.in\//i;

  try {
    var P = localStorage.getItem('palette');
    var MODES = { light: 'light', dark: 'dark', ledger: 'dark', amoled: 'dark', latte: 'light', mocha: 'dark', tokyo: 'dark', nord: 'dark', gruvbox: 'dark', rose: 'dark', solar: 'light', sakura: 'light', ocean: 'dark', lavender: 'dark', sandstone: 'light', forest: 'dark', greenapple: 'dark', midnight: 'dark', strawberry: 'dark', tako: 'dark', teal: 'dark', tidal: 'dark', yinyang: 'dark', yotsuba: 'dark', mono: 'dark' };
    var pal = (!P || P === 'system' || P === 'dynamic') ? 'light' : P;
    document.documentElement.setAttribute('data-palette', pal);
    document.documentElement.setAttribute('data-mode', MODES[pal] || 'dark');
  } catch (e) { /* keep the system setting */ }

  var msg = document.getElementById('msg');
  var pages = document.getElementById('pages');
  var ttl = document.getElementById('ttl');
  var orig = document.getElementById('orig');
  var src = new URLSearchParams(location.search).get('src') || '';

  function say(text) { msg.textContent = text; }

  function fileName(url) {
    try {
      var last = new URL(url).pathname.split('/').pop() || 'PDF';
      return decodeURIComponent(last);
    } catch (e) { return 'PDF'; }
  }

  if (!ALLOWED.test(src)) {
    say('This link is not an IGNOU PDF address, so it cannot be shown here.');
    orig.removeAttribute('href');
    orig.hidden = true;
    return;
  }

  orig.href = src;
  ttl.textContent = fileName(src);
  document.title = fileName(src) + ' - IGNOU Archive';

  function fail(text) {
    say(text + ' Use "Open original" above to read it on IGNOU\u2019s site.');
  }

  // Cache Storage can be missing or blocked (private windows, some app views).
  // In that case the file is still shown, just not kept.
  async function openCache() {
    try { return await caches.open(PDF_CACHE); } catch (e) { return null; }
  }

  async function loadBytes() {
    var cache = await openCache();
    if (cache) {
      try {
        var hit = await cache.match(src);
        if (hit) return { buf: await hit.arrayBuffer(), from: 'cache' };
      } catch (e) { /* fall through to the network */ }
    }

    var res;
    try {
      res = await fetch(src, { mode: 'cors', credentials: 'omit' });
    } catch (e) {
      // A blocked cross-origin request surfaces as a TypeError, not an HTTP status.
      throw new Error('the file could not be read from IGNOU\u2019s server, which may not allow it on this site');
    }
    if (!res.ok) throw new Error('IGNOU\u2019s server returned HTTP ' + res.status);

    var buf = await res.arrayBuffer();
    if (cache && buf.byteLength <= MAX_CACHE_BYTES) {
      try {
        await cache.put(src, new Response(buf.slice(0), {
          headers: { 'Content-Type': 'application/pdf' }
        }));
      } catch (e) { /* storage full or blocked: keep reading anyway */ }
    }
    return { buf: buf, from: 'network' };
  }

  // Cross-origin Worker URLs are refused by browsers, so load pdf.js's worker
  // as a blob. If that fails, pdf.js falls back to running without a worker.
  async function workerSource() {
    try {
      var text = await (await fetch(PDF_WORKER)).text();
      return URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
    } catch (e) {
      return PDF_WORKER;
    }
  }

  async function renderAll(pdf) {
    var width = Math.min(pages.clientWidth || 800, 900);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var total = pdf.numPages;
    for (var i = 1; i <= total; i++) {
      var page = await pdf.getPage(i);
      var base = page.getViewport({ scale: 1 });
      var cssScale = width / base.width;
      var vp = page.getViewport({ scale: cssScale * dpr });

      var canvas = document.createElement('canvas');
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      canvas.style.width = Math.floor(vp.width / dpr) + 'px';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Page ' + i + ' of ' + total);
      pages.appendChild(canvas);

      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      say('Showing page ' + i + ' of ' + total + '.');
    }
    say(total === 1 ? '1 page.' : total + ' pages.');
  }

  (async function () {
    try {
      var got = await loadBytes();
      var lib = window.pdfjsLib;
      if (!lib) throw new Error('the PDF library did not load');
      lib.GlobalWorkerOptions.workerSrc = await workerSource();
      var pdf = await lib.getDocument({ data: new Uint8Array(got.buf) }).promise;
      await renderAll(pdf);
      if (got.from === 'cache') say(msg.textContent + ' Opened from this browser\u2019s copy.');
    } catch (err) {
      fail('Could not show this PDF here (' + (err && err.message ? err.message : 'unknown error') + ').');
    }
  })();
})();
