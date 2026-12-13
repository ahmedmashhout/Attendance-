'use strict';
const scope = new URL(self.registration.scope);
const shell = new URL('index.html', scope).href;
const cacheName = 'mansaty-shell-v1:' + scope.pathname;
async function keep(response) {
  if (!response.ok || !(response.headers.get('content-type') || '').includes('text/html')) return;
  const cached = response.clone();
  try { await (await caches.open(cacheName)).put(shell, cached); } catch (_) {}
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(shell, {cache:'reload'});
    if (!response.ok || !(response.headers.get('content-type') || '').includes('text/html')) throw Error('Offline shell unavailable');
    const cache = await caches.open(cacheName);
    await cache.put(shell, response);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || (url.pathname !== scope.pathname && url.pathname !== new URL(shell).pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(event.request, {cache:'no-cache'});
      if (response.ok) { await keep(response); return response; }
      return (await caches.match(shell,{cacheName})) || response;
    } catch (_) {
      return (await caches.match(shell,{cacheName})) || new Response('النسخة غير متاحة من غير اتصال لسه.',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
    }
  })());
});
