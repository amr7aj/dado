/* Intentionally network-only. Never put case or client records in Cache Storage. */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting())
})
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})
self.addEventListener("fetch", () => {
  // Default browser network handling. No application-managed cache.
})


self.addEventListener("push", (event) => {
  let payload
  try { payload = event.data?.json() } catch { return }
  // Hard-coded content: a push can never show case/client data or an external link.
  if (!payload || payload.kind !== "appointment" || !/^[0-9a-f-]{36}$/i.test(payload.id || "")) return
  event.waitUntil(self.registration.showNotification("مَحضر", {
    body: "عندك موعد قريب. افتح الأجندة للتفاصيل.",
    icon: "/icons/192",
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
