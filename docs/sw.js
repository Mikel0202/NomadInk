/* Al abrir mira si hay versión nueva y la usa ya; si en 2,5 s no contesta o no hay conexión, abre la guardada */
const C = 'cena-1', RAIZ = new URL('./', location).href, NUCLEO = ['', 'app.css', 'app.js', 'voz.js', 'modo.json', 'datos2.bin'].map(f => RAIZ + f);
const espera = ms => new Promise(f => setTimeout(f, ms));
/* todo o nada, para no mezclar archivos de dos versiones; no-store evita que el navegador reuse por su cuenta el código anterior */
async function renueva(tarde) {
  const rs = await Promise.all(NUCLEO.map(u => fetch(u, { cache: 'no-cache' }))); if (rs.some(r => !r.ok)) throw 0;
  const bs = await Promise.all(rs.map(async r => new Response(await r.blob(), { headers: { 'content-type': r.headers.get('content-type') || '', 'cache-control': 'no-store' } })));
  if (tarde.si) await espera(5000);
  const c = await caches.open(C); await Promise.all(bs.map((r, i) => c.put(NUCLEO[i], r)));
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pagina = e.request.mode === 'navigate', k = pagina ? RAIZ : u.origin + u.pathname;
  let listo; if (pagina) { const tarde = {}, r = renueva(tarde).catch(() => { }); e.waitUntil(r); listo = Promise.race([r, espera(2500).then(() => { tarde.si = 1 })]) }
  e.respondWith((async () => {
    await listo; const c = await caches.open(C), v = await c.match(k), trae = () => fetch(e.request).then(r => { if (r.ok) c.put(k, r.clone()); return r });
    if (!v) return trae();
    if (!pagina && !NUCLEO.includes(k) && !u.pathname.includes('/fotos/')) e.waitUntil(trae().catch(() => { }));
    return v;
  })());
});
