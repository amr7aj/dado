export function supportedPushEndpoint(value: string) {
  if (value.length > 2000) return false
  try {
    const url = new URL(value)
    const host = url.hostname
    return url.protocol === "https:" && !url.port && !url.username && !url.password && !url.hash &&
      url.pathname.length > 1 && (host === "fcm.googleapis.com" ||
        host === "updates.push.services.mozilla.com" ||
        /^[a-z0-9-]+\.push\.apple\.com$/.test(host) ||
        /^[a-z0-9-]+\.notify\.windows\.com$/.test(host))
  } catch { return false }
}
