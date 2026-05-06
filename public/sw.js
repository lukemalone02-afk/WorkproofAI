const CACHE_NAME = 'workproofai-v1'
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
  )
  self.skipWaiting()
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  )
  self.clients.claim()
})

self.addEventListener('fetch', event => {
  // Network-first for API and auth routes
  if (event.request.url.includes('/api/') || event.request.url.includes('/auth/')) {
    return
  }

  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match(event.request).then(r => r ?? caches.match('/'))
    )
  )
})
