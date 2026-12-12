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
