import { createClient, type SupabaseClient } from "@supabase/supabase-js"

export const passkeysEnabled = process.env.NEXT_PUBLIC_MAHDAR_PASSKEYS_ENABLED === "true"

let client: SupabaseClient | undefined
// No implicit production target. A deployment requires explicit public configuration.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export function getSupabase(): SupabaseClient | undefined {
  if (typeof window === "undefined" || !url || !key || !key.startsWith("sb_publishable_")) return
  try {
    const endpoint = new URL(url)
    if (endpoint.protocol !== "https:" &&
      !(endpoint.protocol === "http:" && ["localhost", "127.0.0.1"].includes(endpoint.hostname))) return
    return client ??= createClient(url, key, {
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    })
  } catch {
    return undefined
  }
}
