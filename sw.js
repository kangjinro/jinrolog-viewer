// 진로로그 보기 - 화면 파일만 저장해 두었다가 인터넷이 없어도 열리게 함.
// 안드로이드 '공유 → 진로로그'로 받은 동기화 파일(.jlog)은 암호화된 그대로 이 폰의 IndexedDB에만 넣는다.
// 어디로도 보내지 않는다.
const CACHE = 'jinrolog-viewer-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.png', './icon-192.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// index.html과 같은 보관함
function kvSet(k, v) {
  return new Promise((res, rej) => {
    const r = indexedDB.open('jinrolog-viewer', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const t = r.result.transaction('kv', 'readwrite');
      t.objectStore('kv').put(v, k);
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
    };
  });
}
async function receiveShare(request) {
  try {
    const form = await request.formData();
    const f = form.get('file');
    const text = f && typeof f.text === 'function' ? await f.text() : '';
    const j = JSON.parse(text);
    if (j.app !== 'JinroLog' || !j.data) throw new Error('not jlog');
    await kvSet('file', text);
    return Response.redirect('./?shared=1', 303);
  } catch {
    return Response.redirect('./?shared=bad', 303);
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (e.request.method === 'POST' && url.pathname.endsWith('/share-target')) { e.respondWith(receiveShare(e.request)); return; }
  if (e.request.method !== 'GET') return;
  // 새 화면이 있으면 받아 쓰고, 인터넷이 없으면 저장해 둔 화면을 씀
  e.respondWith(
    fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((m) => m || caches.match('./index.html')))
  );
});
