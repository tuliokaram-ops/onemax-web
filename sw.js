// Modo offline. A versão vem do index.html (sw.js?v=CACHE_VER): ao mudar CACHE_VER, o cache antigo é descartado.
const CACHE = `onemax-${new URL(self.location.href).searchParams.get('v')}`;
const SHELL = ['./', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('onemax-') && k !== CACHE) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

// Página: rede primeiro (sempre a versão mais nova), cache se estiver sem internet.
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put('./', res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match('./');
    if (hit) return hit;
    throw err;
  }
}

// Demais arquivos: cache primeiro. Mostradores e prévias têm a versão na URL (?v59).
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(request)) || fetch(request);
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  e.respondWith(request.mode === 'navigate' ? networkFirst(request) : cacheFirst(request));
});
