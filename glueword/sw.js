// 오프라인에서도 마지막으로 받은 문제를 풀 수 있게. 화면 파일은 먼저 캐시, 문제는 네트워크 먼저.
const V = 'glueword-1.0.0-mxzr25av';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'game.js', 'metrics.js', 'platform.js', 'config.js', 'problems.json', 'manifest.webmanifest', 'icons/icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = () => fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(e.request, copy)); }
    return r;
  });
  if (u.pathname.endsWith('problems.json') || e.request.mode === 'navigate') {
    e.respondWith(net().catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || net()));
  }
});
