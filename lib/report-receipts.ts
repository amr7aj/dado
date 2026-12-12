import type { ReportPeriod, ReportReceipt } from "./report-data"
import { getSupabase } from "./supabase"

export async function fetchReportReceipts(owner: string, range: ReportPeriod, signal: AbortSignal) {
  const client = getSupabase()
  if (!client) return null
  const limit = 250
  const receipts: ReportReceipt[] = []
  let after: string | null = null
  for (;;) {
    let query = client.from("mahdar_case_payments").select("id,amount_minor,currency,paid_on")
      .eq("user_id", owner).gte("paid_on", range.start).lte("paid_on", range.end)
      .order("id").limit(limit)
    if (after) query = query.gt("id", after)
    const result = await query.abortSignal(signal)
    if (result.error) {
      // App and migration are separately deployed. Missing ledger is not zero revenue.
      if (result.error.code === "42P01" || result.error.code === "PGRST205") return null
      throw result.error
    }
    const batch = result.data as ReportReceipt[]
    receipts.push(...batch)
    if (batch.length < limit) return receipts
    after = batch[batch.length - 1].id
  }
}
