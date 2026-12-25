export type DeadlineRule = { start: string; days: number; includeStart: boolean }
export type SavedDeadline = DeadlineRule & { reference: string; noticeDays: number }
const dayMs = 86400000
function ordinal(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN
  const ms = Date.parse(date + "T00:00:00Z")
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === date ? ms / dayMs : NaN
}
export function deadlineDate(rule: DeadlineRule): string | null {
  const start = ordinal(rule.start)
  if (!Number.isFinite(start) || !Number.isInteger(rule.days) || rule.days < 1 || rule.days > 3650) return null
  const due = new Date((start + rule.days - Number(rule.includeStart)) * dayMs).toISOString()
  return /^\d{4}-/.test(due) ? due.slice(0, 10) : null
}
export function deadlineRemaining(today: string, due: string) {
  return ordinal(due) - ordinal(today)
}
export function officeDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Damascus", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date)
  const part = (key: string) => parts.find(x => x.type === key)?.value
  return `${part("year")}-${part("month")}-${part("day")}`
}
export function deadlineLabel(remaining: number) {
  return remaining === 0 ? "اليوم آخر يوم" : remaining < 0 ? `تجاوز الموعد بـ ${-remaining} يوم` : `المتبقي: ${remaining} يوم`
}

export function officeTime(date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Damascus", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date)
}
