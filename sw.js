// Service worker của ScanTN - Chấm thi Trắc nghiệm
// Tăng số CACHE_NAME (v1 -> v2 ...) mỗi khi muốn buộc xoá cache ảnh/icon cũ.
const CACHE_NAME = 'scantn-cache-v1';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './libs/xlsx.full.min.js',
  './libs/jspdf.umd.min.js',
  './libs/pdf.min.js',
  './libs/pdf.worker.min.js',
  './libs/jsQR.min.js',
  './libs/qrcode.min.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isJson = url.pathname.endsWith('.json');
  const isNav = req.mode === 'navigate' || url.pathname.endsWith('index.html') || url.pathname.endsWith('/');

  if (isNav || isJson) {
    // Trang chính và các file .json (version.json, update.json...): luôn ưu tiên lấy bản mới nhất trên mạng,
    // chỉ dùng cache khi mất mạng, để cơ chế kiểm tra cập nhật sẵn có của app vẫn hoạt động bình thường.
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  // Các file tĩnh khác (icon...): ưu tiên lấy từ cache cho nhanh, có mạng thì âm thầm cập nhật lại cache.
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
