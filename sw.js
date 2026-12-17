// Offline support for Super V: Shadowbound.
// Network first, so players always get the newest version when online;
// the cached copy is used only when the network fails.
// Change CACHE when you add or rename files below, so old copies are cleared.
const CACHE = 'super-v-v1.10.0';
const FILES = [
  './',
  'index.html',
  'css/style.css',
  'favicon.svg',
  'manifest.webmanifest',
  'js/level-data.js',
  'js/rendering.js',
  'js/audio.js',
  'js/shell.js',
  'js/progress.js',
  'js/modes.js',
  'js/menu-nav.js',
  'js/save.js',
  'js/playtest.js',
  'js/ending.js',
  'js/game/config.js',
  'js/game/input.js',
  'js/game/physics.js',
  'js/game/entities.js',
  'js/game/levels.js',
  'js/game/ui.js',
  'js/game/panels.js',
  'js/game/loop.js',
  'js/game/main.js',
  'assets/gsap.min.js',
  'assets/super-v.webp',
  'assets/super-v-classic.webp',
  'assets/icon-180.png',
  'assets/icon-192.png',
  'assets/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('super-v-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true })
        .then(cached => cached || (request.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
