// Fresh when there is a connection, the saved copy when there is not. Downloads and music are never saved.
const KEEP = 'zord-7c31a9d4e2';
const SHELL = ['./', 'search.html', 'app/', 'manifest.webmanifest', 'base.css', 'newtab.css', 'search.css', 'web.css', 'themes.js', 'engine.js', 'engine-web.js', 'web.js', 'icons.js', 'base.js', 'start.js', 'search.js', 'ui.css', 'ui.js', 'extensions.html', 'extensions.js', 'logo.svg', 'icon.svg', 'icon-mask.png', 'zordia.svg', 'zordia-192.png', 'logo-256.png', 'chakra.woff2', 'readex.woff2', 'readex-arabic.woff2'];
addEventListener('install', e => e.waitUntil(caches.open(KEEP).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zord-') && k !== KEEP).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\.(apk|ogg)$/.test(u.pathname)) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !u.search) { const c = r.clone(); e.waitUntil(caches.open(KEEP).then(k => k.put(e.request, c))); } return r; }).catch(async () => await saved() || Response.error()));
});
