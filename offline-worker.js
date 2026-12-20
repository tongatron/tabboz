const gamePaths = new Set(FILES.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (let i = 0; i < FILES.length; i += 12) {
      // Scarica path?v=versione (mai una copia vecchia in cache) e lo salva sotto l'indirizzo normale.
      await Promise.all(FILES.slice(i, i + 12).map(async path => {
        const response = await fetch(new Request(path + '?v=' + VERSIONS[path], {cache: 'reload'}));
        if (!response.ok) throw new Error(path + ' ' + response.status);
        await cache.put(new URL(path, self.registration.scope).href, response);
      }));
    }
    // Appena tutto è scaricato prende il posto della versione vecchia (vale dal prossimo caricamento).
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('tabboz-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  if (url.href === self.registration.scope) url.pathname += 'index.html';
  if (!gamePaths.has(url.href)) return;
  event.respondWith(caches.open(CACHE).then(async cache =>
    (await cache.match(url.href)) || fetch(event.request)));
});
