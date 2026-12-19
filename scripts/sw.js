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
  event.respondWith(serveFile(path, req));
});

// Safari meminta potongan kecil sebelum memutar musik. Ambil dari berkas utuh yang disimpan saat instalasi.
async function serveFile(path, req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(path);
  if (!hit) return fetch(req);
  const range = req.headers.get('Range');
  if (!range || !path.endsWith('.mp3')) return hit;
  const part = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!part || (!part[1] && !part[2])) return hit;
  const blob = await hit.blob();
  const size = blob.size;
  const from = part[1] ? Number(part[1]) : Math.max(0, size - Number(part[2]));
  const to = part[1] && part[2] ? Math.min(Number(part[2]), size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(blob.slice(from, to + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': 'bytes ' + from + '-' + to + '/' + size,
      'Content-Length': String(to - from + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
