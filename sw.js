/* Finanzas: abre siempre la última versión. Si la red tarda, falla o no hay, abre la guardada y la nueva queda lista para la próxima vez */
const C = 'finanzas-v3', ESPERA = 2500, INICIO = './index.html';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll([INICIO, './icon.png'].map(u => new Request(u, { cache: 'reload' }))).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    const nav = r.mode === 'navigate', clave = nav ? INICIO : r, red = fetch(nav ? new Request(r.url, { cache: 'no-cache' }) : r),
      copia = () => caches.match(clave, { ignoreSearch: true });
    e.waitUntil(red.then(res => { if (!res.ok) return; const cp = res.clone(); return caches.open(C).then(c => c.put(clave, cp)); }).catch(() => {}));
    e.respondWith(new Promise((bien, mal) => {
      const t = setTimeout(() => copia().then(m => { if (m) bien(m); }), ESPERA);
      red.then(res => { clearTimeout(t); if (res.ok) bien(res); else copia().then(m => bien(m || res)); },
        x => { clearTimeout(t); copia().then(m => { if (m) bien(m); else mal(x); }); });
    }));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; })));
  }
});
