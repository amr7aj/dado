import type { Appointment, Task } from "./types"

export type ReportKind = "week" | "month"
export type ReportPeriod = { kind: ReportKind; start: string; end: string }
export const currencyScale = { USD: 2, EUR: 2, SYP: 2 } as const
export type Currency = keyof typeof currencyScale
export type ReportReceipt = { id: string; amount_minor: number | string; currency: string; paid_on: string }
type Totals = { currency: Currency; count: number; amountMinor: bigint }
export type Report = {
  period: ReportPeriod
  sessions: Appointment[]
  tasks: Task[]
  sessionsCount: Record<Appointment["status"], number>
  tasksCount: Record<Task["status"], number>
  collections: Totals[] | null
}

const positiveMinor = /^[1-9]\d{0,12}$/
const dayText = /^(\d{4})-(\d{2})-(\d{2})$/
const keyUTC = (date: Date) => date.toISOString().slice(0, 10)
const shift = (date: Date, count: number) => new Date(date.getTime() + count * 86_400_000)

// Inputs are civil office dates. UTC arithmetic here prevents browser DST offsets
// from changing calendar dates; it does not convert an appointment to UTC.
export function makeReportPeriod(kind: ReportKind, day: string): ReportPeriod | null {
  const match = dayText.exec(day)
  if (!match || Number(match[1]) < 1900 || Number(match[1]) > 2200) return null
  const date = new Date(day + "T12:00:00Z")
  if (!Number.isFinite(date.getTime()) || keyUTC(date) !== day) return null
  if (kind === "week") {
    const sunday = shift(date, -date.getUTCDay())
    return { kind, start: keyUTC(sunday), end: keyUTC(shift(sunday, 6)) }
  }
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  return { kind, start: keyUTC(new Date(Date.UTC(year, month, 1))), end: keyUTC(new Date(Date.UTC(year, month + 1, 0))) }
}

function inside(period: ReportPeriod, date: string) {
  return typeof date === "string" && dayText.test(date) && date >= period.start && date <= period.end
}

export function buildReport(
  period: ReportPeriod, appointments: readonly Appointment[], tasks: readonly Task[], receipts: readonly ReportReceipt[] | null,
): Report {
  const sessions = appointments.filter(item => item.type === "court-session" && inside(period, item.date))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || "").localeCompare(b.time || ""))
  const due = tasks.filter(item => inside(period, item.dueDate)).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const sessionsCount = { scheduled: 0, completed: 0, cancelled: 0 }
  const tasksCount = { pending: 0, "in-progress": 0, completed: 0 }
  for (const item of sessions) if (Object.hasOwn(sessionsCount, item.status)) sessionsCount[item.status]++
  for (const item of due) if (Object.hasOwn(tasksCount, item.status)) tasksCount[item.status]++

  let collections: Totals[] | null = null
  if (receipts) {
    const totals = new Map<Currency, Totals>()
    const seen = new Set<string>()
    let invalid = false
    for (const item of receipts) {
      if (!inside(period, item.paid_on) || seen.has(item.id)) continue
      seen.add(item.id)
      if (!Object.hasOwn(currencyScale, item.currency) || !positiveMinor.test(String(item.amount_minor))) {
        invalid = true
        break
      }
      const currency = item.currency as Currency
      const subtotal = totals.get(currency) ?? { currency, amountMinor: BigInt(0), count: 0 }
      subtotal.amountMinor += BigInt(item.amount_minor)
      subtotal.count++
      totals.set(currency, subtotal)
    }
    if (!invalid) collections = [...totals.values()].sort((a, b) => a.currency.localeCompare(b.currency))
  }
  return { period, sessions, tasks: due, sessionsCount, tasksCount, collections }
}

export function formatReportAmount(minor: bigint, currency: Currency) {
  const scale = currencyScale[currency]
  const divisor = BigInt(Math.pow(10, scale))
  const integer = new Intl.NumberFormat("en-US").format(minor / divisor)
  return scale ? integer + "." + String(minor % divisor).padStart(scale, "0") : integer
}
