/* Sugo service worker – cache-first app shell so the app works offline. Bump CACHE on every release. */
const CACHE = 'sugo-v1.0.0';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'css/style.css', 'icons/icon.svg',
  'js/util.js', 'js/i18n.js', 'js/model.js', 'js/analyst.js', 'js/store.js', 'js/charts.js', 'js/ui.js', 'js/flows.js',
  'js/views-main.js', 'js/views-chart-settings.js', 'js/diagnostics.js', 'js/app.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).catch(() => caches.match('index.html'))));
});
