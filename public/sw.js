/* Cache only the public, data-free offline planner. Never cache app/API/client documents. */
const OFFLINE_CACHE = "mahdar-public-offline-v1"
const OFFLINE_PAGE = "/mahdar-offline.html"
const OFFLINE_STATIC = ["/mahdar-offline.css", "/mahdar-offline.js"]
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(OFFLINE_CACHE)
      const page = await fetch(OFFLINE_PAGE, { cache: "reload", redirect: "error" })
      if (page.ok && (await page.clone().text()).includes('data-mahdar-offline="v1"')) {
        const assets = await Promise.all(OFFLINE_STATIC.map(path => fetch(path, { cache: "reload", redirect: "error" })))
        if (assets.every((asset, index) => asset.ok && (asset.headers.get("content-type") || "").includes(index === 0 ? "text/css" : "javascript"))) {
          await Promise.all(assets.map((asset, index) => cache.put(OFFLINE_STATIC[index], asset)))
          await cache.put(OFFLINE_PAGE, page)
        }
      }
    } catch { /* Continue to support push even when assets cannot be precached. */ }
    await self.skipWaiting()
  })())
})
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith("mahdar-public-offline-") && key !== OFFLINE_CACHE).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})
self.addEventListener("fetch", (event) => {
  const request = event.request
  if (request.method !== "GET") return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (OFFLINE_STATIC.includes(url.pathname) && !url.search) {
    event.respondWith(fetch(request).catch(async () => (await (await caches.open(OFFLINE_CACHE)).match(url.pathname)) || Response.error()))
  } else if (request.mode === "navigate" && (url.pathname === "/" || url.pathname === OFFLINE_PAGE || /^\/dashboard(?:\/|$)/.test(url.pathname))) {
    event.respondWith(fetch(request).catch(async () => (await (await caches.open(OFFLINE_CACHE)).match(OFFLINE_PAGE)) || Response.error()))
  }
})

self.addEventListener("push", (event) => {
  let payload
  try { payload = event.data?.json() } catch { return }
  // Hard-coded content: a push can never show case/client data or an external link.
  if (!payload || payload.kind !== "appointment" || !/^[0-9a-f-]{36}$/i.test(payload.id || "")) return
  event.waitUntil(self.registration.showNotification("مَحضر", {
    body: "عندك موعد قريب. افتح الأجندة للتفاصيل.",
    icon: "/assets/brand/icons-v2/app-192.png",
    badge: "/assets/brand/icons-v2/notification-badge-96.png",
    tag: "mahdar-" + payload.id,
    data: { path: "/dashboard/agenda" }
  }))
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const target = new URL("/dashboard/agenda", self.location.origin).href
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (windows) => {
    const existing = windows.find(client => client.url === target)
    if (existing) return existing.focus()
    return self.clients.openWindow(target)
  }))
})
