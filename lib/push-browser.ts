"use client"

import { getSupabase } from "./supabase"
import { supportedPushEndpoint } from "./push-config"

// Public subscription key only. Private signing material lives in Supabase Edge Secrets.
const deploymentKey = process.env.NEXT_PUBLIC_MAHDAR_VAPID_PUBLIC_KEY
const brandedKey = "BHKXlB3Obh1z9vKZrb_NgeNeMSG06vAGXxYCWkMhnlFCUjignhL6HL2ArDY7O3GR78j0EuG04Ih-npHV-nK0iV8"
function installedKey() {
  if (typeof window === "undefined") return undefined
  return deploymentKey || (window.location.hostname === "mahdar-office.vercel.app" ? brandedKey : undefined)
}

export function pushReady() {
  return typeof window !== "undefined" && !!installedKey() && window.isSecureContext &&
    "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
}

export function standaloneRequired() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) &&
    !window.matchMedia("(display-mode: standalone)").matches &&
    !(navigator as Navigator & { standalone?: boolean }).standalone
}

function applicationKey(value: string) {
  const padded = value + "=".repeat((4 - value.length % 4) % 4)
  return Uint8Array.from(atob(padded.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))
}

export async function savedPush(userId: string) {
  if (!pushReady()) return false
  const reg = await navigator.serviceWorker.getRegistration()
  const subscription = await reg?.pushManager.getSubscription()
  if (!subscription) return false
  const client = getSupabase()
  if (!client) return false
  const { data, error } = await client.from("mahdar_push_subscriptions").select("id")
    .eq("user_id", userId).eq("endpoint", subscription.endpoint).maybeSingle()
  if (error) throw error
  return !!data
}

export async function enablePush(userId: string, permission: NotificationPermission) {
  const publicKey = installedKey()
  if (!publicKey || !pushReady() || permission !== "granted" || standaloneRequired()) throw new Error("unavailable")
  const reg = await navigator.serviceWorker.getRegistration()
  if (!reg?.active) throw new Error("service worker not ready")

  const existing = await reg.pushManager.getSubscription()
  const subscription = existing ?? await reg.pushManager.subscribe({
    userVisibleOnly: true, applicationServerKey: applicationKey(publicKey),
  })
  try {
    const record = subscription.toJSON()
    const { p256dh, auth } = record.keys ?? {}
    const client = getSupabase()
    if (!client || !p256dh || !auth || !supportedPushEndpoint(subscription.endpoint)) throw new Error("unsupported endpoint")
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
    const { error } = await client.from("mahdar_push_subscriptions").upsert(
      { user_id: userId, endpoint: subscription.endpoint, p256dh, auth_key: auth, timezone },
      { onConflict: "endpoint" },
    )
    if (error) throw error
  } catch (error) {
    // Don't erase an existing permission belonging to a different login.
    if (!existing) await subscription.unsubscribe().catch(() => undefined)
    throw error
  }
}

export async function disablePush(userId: string) {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return
  const reg = await navigator.serviceWorker.getRegistration()
  const subscription = await reg?.pushManager.getSubscription()
  if (!subscription) return
  const client = getSupabase()
  // Unsubscribe at the browser first so it stops even if the Data API is unavailable.
  const [unsubscribed, removed] = await Promise.allSettled([
    subscription.unsubscribe(),
    (async () => {
      if (!client) return false
      const { error } = await client.from("mahdar_push_subscriptions").delete()
        .eq("user_id", userId).eq("endpoint", subscription.endpoint)
      return !error
    })(),
  ])
  if (!(unsubscribed.status === "fulfilled" && unsubscribed.value) &&
      !(removed.status === "fulfilled" && removed.value)) throw new Error("subscription still active")
}
