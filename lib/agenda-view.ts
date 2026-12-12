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
