// Offline support: same-origin GET requests are fetched from the network when
// possible and stored; when the network is unavailable the stored copy is used.
// The app shell and the course, paper and assignment lists are stored on install,
// so they work offline even before a page has been opened online.
// Requests to other sites (sign-in Worker, Egyankosh, feedback) are not touched.
const VERSION = '0.1.40';
const CACHE_PREFIX = 'ignou-archive-';
const CACHE = CACHE_PREFIX + VERSION;
const PRECACHE = [
  './',
  'index.html',
  'styles.css?v=18',
  'auth.js?v=i18n1',
  'js/analytics.js',
  'js/assignments.js?v=levelcards',
  'js/chips.js',
  'js/feedback.js',
  'js/intro.js',
  'js/tilt.js',
  'js/recent-docs.js?v=cards',
  'js/shortcuts.js',
  'js/partials.js',
  'js/pyq.js?v=levelpages',
  'js/search-rank.js',
  'js/search-tabs.js?v=statecollapse',
  'js/service-worker.js',
  'js/settings-close.js',
  'js/ui-controls.js?v=i18n2',
  'partials/centres.html',
  'data/course-books.html',
  'partials/helpdesk.html',
  'partials/notices.html',
  'partials/contact.html',
  'partials/quick-links.html',
  'pages/faq.html',
  'pages/academic-calendar.html',
  'pages/communities.html',
  'data/pyq.json',
  'data/assignments-data.json',
  'data/rc-cities.json',
  'data/regional-centres.json',
  'data/study-centres.json',
  'js/study-centres.js?v=i18n1',
  'data/notices.json',
  'js/notices.js',
  'js/copy.js',
  'js/hash-share.js?v=lang2',
  'js/share.js?v=langlinks',
  'js/item-share.js?v=i18n1',
  'js/centre-finder.js?v=i18n1',
  'icon.svg',
  'manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(PRECACHE.map((path) => {
        const url = new URL(path, self.registration.scope).href;
        // One missing file must not stop the rest from being stored.
        return fetch(url, { cache: 'reload' })
          .then((res) => (res.ok ? cache.put(url, res) : null))
          .catch(() => null);
      })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) =>
            key.startsWith(CACHE_PREFIX) && key !== CACHE
          )
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => {
        if (hit) return hit;
        // Only page loads fall back to the home page; data files must fail honestly.
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      }))
  );
});
