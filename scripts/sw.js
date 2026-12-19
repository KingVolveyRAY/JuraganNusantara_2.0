// CACHE dan FILES disisipkan oleh build.cjs berdasarkan isi seluruh aset publik.
const allowed = new Set(FILES);
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((path) => new Request(path, { cache: 'reload' })))),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('juragan-v1-') && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
// Tunggu semua tab lama ditutup sebelum mengganti mesin game. Jangan simpan API atau kode ruang.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  const path = url.pathname === '/' ? '/index.html' : url.pathname;
  if (!allowed.has(path)) return;
  event.respondWith(caches.open(CACHE).then(async (cache) => (await cache.match(path)) || fetch(req)));
});
