const C = "pulso-v1";
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(["./", "manifest.json", "icon-192.png"])).catch(() => {}));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  // Los datos de Firebase nunca se guardan en caché
  if (/firestore\.googleapis\.com|googleapis\.com\/identitytoolkit|securetoken/.test(u.href)) return;
  if (u.origin === location.origin) {
    // La propia app: primero red (así siempre tienes la última versión), y sin conexión, la copia guardada
    e.respondWith(fetch(r).then(x => { const c = x.clone(); caches.open(C).then(k => k.put(r, c)); return x; })
      .catch(() => caches.match(r).then(m => m || caches.match("./"))));
    return;
  }
  // Fuentes y librerías externas: copia guardada y se actualiza en segundo plano
  e.respondWith(caches.match(r).then(m => {
    const f = fetch(r).then(x => { const c = x.clone(); caches.open(C).then(k => k.put(r, c)); return x; }).catch(() => m);
    return m || f;
  }));
});
