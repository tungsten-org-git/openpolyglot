/* Slovo service worker — offline-first app shell.
   Bump CACHE_VERSION whenever any precached file changes. */
const CACHE_VERSION = 'slovo-shell-v1.3.7';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/tokens.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/views.css',
  './css/skills.css',
  './js/main.js',
  './js/data-loader.js',
  './js/core/utils.js',
  './js/core/icons.js',
  './js/core/speech.js',
  './js/core/audio.js',
  './js/core/recognition.js',
  './js/core/keyboard.js',
  './js/core/dictionary.js',
  './js/core/skills.js',
  './js/core/srs.js',
  './js/core/store.js',
  './js/core/backup.js',
  './js/core/quiz.js',
  './js/core/progress.js',
  './js/core/reverse.js',
  './js/core/i18n.js',
  './js/core/i18n-pl.js',
  './js/views/dashboard.js',
  './js/views/learn.js',
  './js/views/lesson.js',
  './js/views/flashcards.js',
  './js/views/practice.js',
  './js/views/alphabet.js',
  './js/views/grammar.js',
  './js/views/progress.js',
  './js/views/placement.js',
  './js/views/reading.js',
  './js/views/writing.js',
  './js/views/speaking.js',
  './js/views/listening.js',
  './js/views/discrimination.js',
  './js/views/dictionary.js',
  './js/views/simple.js',
  './data/courses.json',
  './data/course.json',
  './data/alphabet.json',
  './data/grammar.json',
  './data/placement.json',
  './data/dictionary.json',
  './data/skills.json',
  './data/levels/a1.json',
  './data/levels/a2.json',
  './data/levels/b1.json',
  './data/levels/b2.json',
  './data/levels/c1.json',
  './data/levels/c2.json',
  './data/i18n/ru.json',
  './data/pl/course.json',
  './data/pl/alphabet.json',
  './data/pl/grammar.json',
  './data/pl/placement.json',
  './data/pl/dictionary.json',
  './data/pl/skills.json',
  './data/pl/levels/a1.json',
  './data/pl/levels/a2.json',
  './data/pl/levels/b1.json',
  './data/pl/levels/b2.json',
  './data/pl/levels/c1.json',
  './data/pl/levels/c2.json',
  './data/pl/i18n/pl.json',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './js/metrics.js',
  './js/install.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Network-first for pages so updates arrive; fall back to the cached shell offline.
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(async () => (await caches.match('./index.html')) || (await caches.match('./')) || Response.error())
    );
    return;
  }

  // Network-first for static assets and curriculum data so updates arrive on the next visit.
  // The precached shell is the offline fallback.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(request, { ignoreSearch: true })) || Response.error())
  );
});
