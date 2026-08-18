const CACHE = "sabha-box-v1"
const PRECACHE = ["/", "/login", "/dashboard", "/offline"]

self.addEventListener("install", (event: any) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  )
})

self.addEventListener("activate", (event: any) => {
  event.waitUntil(clients.claim())
})

self.addEventListener("fetch", (event: any) => {
  const url = new URL(event.request.url)

  // HTML pages: network first, fallback to cache
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request).then((cached) => cached || caches.match("/offline")))
    )
    return
  }

  // API calls: network first (don't cache stale data)
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(event.request).then((res) => {
        const clone = res.clone()
        caches.open(CACHE).then((cache) => cache.put(event.request, clone))
        return res
      }).catch(() => caches.match(event.request))
    )
    return
  }

  // Static assets: cache first
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
      const clone = res.clone()
      caches.open(CACHE).then((cache) => cache.put(event.request, clone))
      return res
    }))
  )
})
