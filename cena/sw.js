/* Abre al instante y sin conexión: enseña lo guardado y se actualiza por detrás */
const C = 'cena-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const k = u.origin + u.pathname;
  e.respondWith(caches.open(C).then(async c => {
    const v = await c.match(k), red = fetch(e.request).then(r => { if (r.ok) c.put(k, r.clone()); return r });
    if (v && u.pathname.includes('/fotos/')) return v;
    if (v) { e.waitUntil(red.catch(() => { })); return v } return red;
  }));
});
