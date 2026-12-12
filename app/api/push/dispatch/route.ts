import { createHash, timingSafeEqual } from "node:crypto"
import { createClient } from "@supabase/supabase-js"
import webPush from "web-push"
import { supportedPushEndpoint } from "@/lib/push-config"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 30

type PushJob = {
  job_id: string
  subscription_id: string
  lease_token: string
  endpoint: string
  p256dh: string
  auth_key: string
  attempts: number
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } })
}

function matchingSecret(actual: string, expected: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest()
  return timingSafeEqual(Uint8Array.from(digest(actual)), Uint8Array.from(digest(expected)))
}

export async function POST(request: Request) {
  const secret = process.env.MAHDAR_PUSH_CRON_SECRET
  if (!secret || secret.length < 32 || !matchingSecret(request.headers.get("authorization") ?? "", "Bearer " + secret)) {
    return json({ ok: false }, 401)
  }

  const url = process.env.MAHDAR_PUSH_SUPABASE_URL
  const serviceKey = process.env.MAHDAR_PUSH_SUPABASE_SERVICE_KEY
  const publicKey = process.env.NEXT_PUBLIC_MAHDAR_VAPID_PUBLIC_KEY
  const privateKey = process.env.MAHDAR_VAPID_PRIVATE_KEY
  const subject = process.env.MAHDAR_VAPID_SUBJECT
  if (!url || !serviceKey || !publicKey || !privateKey || !subject) return json({ ok: false, error: "not configured" }, 503)
  const db = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })

  try { webPush.setVapidDetails(subject, publicKey, privateKey) }
  catch { return json({ ok: false, error: "invalid push configuration" }, 503) }

  const { data: jobs, error } = await db.rpc("mahdar_claim_due_push")
  if (error || !Array.isArray(jobs)) return json({ ok: false, error: "dispatch could not start" }, 502)

  const stats = { sent: 0, expired: 0, retry: 0, failed: 0, commitErrors: 0 }
  const clock = () => new Date(Date.now() + 4 * 60_000).toISOString()
  const send = async (job: PushJob) => {
    let state: "sent" | "retry" | "failed" = "failed"
    if (supportedPushEndpoint(job.endpoint)) {
      try {
        await webPush.sendNotification(
          { endpoint: job.endpoint, keys: { p256dh: job.p256dh, auth: job.auth_key } },
          JSON.stringify({ kind: "appointment", id: job.job_id }),
          { TTL: 300, timeout: 3500, urgency: "normal", topic: job.job_id.replace(/-/g, "") },
        )
        state = "sent"
      } catch (issue) {
        const response = issue as { statusCode?: number }
        if (response.statusCode === 404 || response.statusCode === 410) {
          const { error: pruneError } = await db.from("mahdar_push_subscriptions").delete()
            .eq("id", job.subscription_id).eq("endpoint", job.endpoint)
          if (pruneError) stats.commitErrors++
          else stats.expired++
          return
        }
        const temporary = !response.statusCode || response.statusCode === 429 || response.statusCode >= 500
        if (temporary && job.attempts < 3) state = "retry"
      }
    }
    const { error: saveError } = await db.from("mahdar_push_jobs")
      .update({ state, leased_until: clock() }).eq("id", job.job_id).eq("lease_token", job.lease_token)
    if (saveError) stats.commitErrors++
    else stats[state]++
  }
  // Bound requests and memory; keep dispatch within the serverless time limit.
  for (let at = 0; at < jobs.length; at += 6) await Promise.all((jobs.slice(at, at + 6) as PushJob[]).map(send))
  return json({ ok: stats.commitErrors === 0, ...stats }, stats.commitErrors ? 502 : 200)
}
