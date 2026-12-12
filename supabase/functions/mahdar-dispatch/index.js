import { createClient } from "npm:@supabase/supabase-js@2.120.0"
import webPush from "npm:web-push@3.6.7"

function supportedPushEndpoint(value) {
  if (typeof value !== "string" || value.length > 2000) return false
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

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } })
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ ok: false }, 405)
  // Never consume an untrusted request body or put this header in logs.
  const key = request.headers.get("x-mahdar-dispatch") ?? ""
  if (!/^[0-9a-f]{64}$/.test(key)) return json({ ok: false }, 401)

  const url = Deno.env.get("SUPABASE_URL")
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  if (!url || !serviceRole) return json({ ok: false }, 503)
  const db = createClient(url, serviceRole, { auth: { autoRefreshToken: false, persistSession: false } })

  try {
    const check = await db.rpc("mahdar_push_secret_matches", { supplied: key })
    if (check.error) return json({ ok: false }, 503)
    if (check.data !== true) return json({ ok: false }, 401)

    const subject = Deno.env.get("MAHDAR_VAPID_SUBJECT")
    const publicKey = Deno.env.get("MAHDAR_VAPID_PUBLIC_KEY")
    const privateKey = Deno.env.get("MAHDAR_VAPID_PRIVATE_KEY")
    if (!subject || !publicKey || !privateKey) return json({ ok: false, error: "push not configured" }, 503)
    try { webPush.setVapidDetails(subject, publicKey, privateKey) }
    catch { return json({ ok: false, error: "invalid push configuration" }, 503) }

    const { data: jobs, error } = await db.rpc("mahdar_claim_due_push")
    if (error || !Array.isArray(jobs)) return json({ ok: false, error: "dispatch could not start" }, 502)
    const stats = { sent: 0, expired: 0, retry: 0, failed: 0, commitErrors: 0 }

    async function send(job) {
      let state = "failed"
      if (supportedPushEndpoint(job.endpoint)) {
        let details
        try {
          details = webPush.generateRequestDetails(
            { endpoint: job.endpoint, keys: { p256dh: job.p256dh, auth: job.auth_key } },
            JSON.stringify({ kind: "appointment", id: job.job_id }),
            { TTL: 300, urgency: "normal", topic: job.job_id.replace(/-/g, "") },
          )
        } catch { /* malformed subscription; mark failed without logging keys */ }

        if (details) {
          try {
            const headers = new Headers(details.headers)
            headers.delete("Content-Length")
            const response = await fetch(job.endpoint, {
              method: "POST",
              headers,
              body: details.body && new Uint8Array(details.body),
              redirect: "error",
              signal: AbortSignal.timeout(3500),
            })
            // A push gateway's response is not useful to the app and must not leak.
            if (response.body) await response.body.cancel().catch(() => undefined)
            if (response.ok) state = "sent"
            else if (response.status === 404 || response.status === 410) {
              const { error: pruneError } = await db.from("mahdar_push_subscriptions").delete()
                .eq("id", job.subscription_id).eq("endpoint", job.endpoint)
              if (pruneError) stats.commitErrors++
              else stats.expired++
              return
            } else if ((response.status === 429 || response.status >= 500) && job.attempts < 3) state = "retry"
          } catch {
            if (job.attempts < 3) state = "retry"
          }
        }
      }
      const leased_until = new Date(Date.now() + 4 * 60_000).toISOString()
      const { error: saveError } = await db.from("mahdar_push_jobs")
        .update({ state, leased_until }).eq("id", job.job_id).eq("lease_token", job.lease_token)
      if (saveError) stats.commitErrors++
      else stats[state]++
    }
    for (let at = 0; at < jobs.length; at += 6) await Promise.all(jobs.slice(at, at + 6).map(send))
    return json({ ok: stats.commitErrors === 0, ...stats }, stats.commitErrors ? 502 : 200)
  } catch {
    return json({ ok: false, error: "dispatch unavailable" }, 503)
  }
})
