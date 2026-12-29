// Offline support: network first for pages, cache first for build assets.
const CACHE = 'repforward-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const page = await fetch('./index.html', { cache: 'no-store' })
      const html = await page.clone().text()
      await cache.put('./index.html', page)
      const assets = [...new Set([...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]))]
      await cache.addAll(assets)
      // Fonts are referenced from the stylesheet, not the page.
      for (const css of assets.filter((a) => a.endsWith('.css'))) {
        const text = await (await cache.match(css, { ignoreVary: true })).text()
        const fonts = [...text.matchAll(/url\(([^)]*latin[^)]*\.woff2)\)/g)].map((m) => new URL(m[1].replace(/["']/g, ''), new URL(css, self.location)).href)
        await cache.addAll([...new Set(fonts)])
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  const save = (response) => {
    if (response.ok) {
      const copy = response.clone()
      caches.open(CACHE).then((c) => c.put(request, copy))
    }
    return response
  }
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(save).catch(() => caches.match('./index.html', { ignoreVary: true })))
  } else {
    event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit || fetch(request).then(save)))
  }
})
