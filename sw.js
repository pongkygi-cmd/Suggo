/* Sugo service worker – cache-first app shell so the app works offline. Bump CACHE on every release. */
const CACHE = 'sugo-v1.0.2';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'style.css', 'icon.svg',
  'util.js', 'i18n.js', 'model.js', 'analyst.js', 'store.js', 'charts.js', 'ui.js', 'flows.js',
  'views-main.js', 'views-chart-settings.js', 'diagnostics.js', 'app.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).catch(() => caches.match('index.html'))));
});
