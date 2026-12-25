import { addCalendarDays, dateKey, parseCalendarDate } from "./calendar-date.ts"
import type { Appointment } from "./types"

export function agendaWeek(key: string) {
  const date = parseCalendarDate(key)
  const sunday = addCalendarDays(date, -date.getDay())
  return Array.from({ length: 7 }, (_, index) => dateKey(addCalendarDays(sunday, index)))
}

export function searchText(value: string) {
  return value.normalize("NFKC").replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .toLowerCase().trim()
}

export function groupAgenda(items: Appointment[], query: string, status: Appointment["status"] | "all") {
  const tokens = searchText(query).split(/\s+/).filter(Boolean)
  const grouped = new Map<string, Appointment[]>()
  for (const appointment of items) {
    if (status !== "all" && appointment.status !== status) continue
    const text = searchText([appointment.title, appointment.clientName, appointment.caseNumber, appointment.location].filter(Boolean).join(" "))
    if (!tokens.every((token) => text.includes(token))) continue
    const day = grouped.get(appointment.date)
    if (day) day.push(appointment)
    else grouped.set(appointment.date, [appointment])
  }
  for (const day of grouped.values()) day.sort((a, b) => a.time.localeCompare(b.time) || a.title.localeCompare(b.title))
  return grouped
}

export function agendaMonth(key: string) {
  const date = parseCalendarDate(key)
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  return Array.from({ length: days }, (_, i) => `${key.slice(0, 8)}${String(i + 1).padStart(2, "0")}`)
}

/** المواعيد المجدولة التي تشترك في اليوم والساعة نفسيهما */
export function conflictIds(items: Appointment[]) {
  const slots = new Map<string, string[]>()
  for (const a of items) if (a.status === "scheduled") slots.set(`${a.date} ${a.time}`, [...(slots.get(`${a.date} ${a.time}`) ?? []), a.id])
  return new Set([...slots.values()].filter((ids) => ids.length > 1).flat())
}
