// 진로로그 보기 - 화면 파일만 저장해 두었다가 인터넷이 없어도 열리게 함.
// 동기화 자료(.jlog)는 다루지 않는다 (폰 브라우저 안 IndexedDB에만 있음).
const CACHE = 'jinrolog-viewer-v3';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.png', './icon-192.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// 새 화면이 있으면 받아 쓰고, 인터넷이 없으면 저장해 둔 화면을 씀
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then((m) => m || caches.match('./index.html')))
  );
});
