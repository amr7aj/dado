import type { Appointment, Case, Client } from "./types"
import { normalizeSearch } from "./workspace-search.ts"

export type FilterScope = "agenda" | "cases"
export type DeskFilters = { status: string; type: string; court: string; client: string; from: string; to: string }
export type FilterOption = { value: string; label: string }
export const emptyDeskFilters: DeskFilters = { status: "", type: "", court: "", client: "", from: "", to: "" }
const agendaStatuses = [{value: "scheduled",label: "مجدولة"}, {value:"completed",label:"مكتملة"}, {value:"cancelled",label:"ملغاة"}]
const caseStatuses = ["نشطة", "معلقة", "مغلقة", "مؤجلة"].map((value) => ({ value, label:value }))
const agendaTypes = [{value:"court-session",label:"جلسة محكمة"}, {value:"consultation",label:"استشارة"}, {value:"meeting",label:"اجتماع"}, {value:"other",label:"أخرى"}]
const caseTypes = ["مدني","جزائي","إداري","تجاري","أحوال شخصية","عمالي","أخرى"].map((value) => ({ value, label:value }))
export const statusOptions = { agenda: agendaStatuses, cases: caseStatuses }
export const typeOptions = { agenda: agendaTypes, cases: caseTypes }

export function filterStorageKey(owner: string, scope: FilterScope) {
  return `mahdar.filters.v1.${owner}.${scope}`
}

export function cleanDeskFilters(value: unknown, scope: FilterScope): DeskFilters {
  if (!value || typeof value !== "object") return emptyDeskFilters
  const obj = value as Partial<DeskFilters>
  const id = (v: unknown) => typeof v === "string" && /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(v) ? v : ""
  const date = (v: unknown) => {
    if (typeof v !== "string" || !/^\d{4}-\d\d-\d\d$/.test(v)) return ""
    const parsed = new Date(`${v}T00:00:00Z`)
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === v ? v : ""
  }
  const from = date(obj.from), to = date(obj.to)
  return {
    status: statusOptions[scope].some((option) => option.value === obj.status) ? obj.status! : "",
    type: typeOptions[scope].some((option) => option.value === obj.type) ? obj.type! : "",
    court: id(obj.court), client: id(obj.client),
    from, to: from && to && from > to ? "" : to,
  }
}

export function countDeskFilters(value: DeskFilters) {
  return [value.status, value.type, value.court, value.client, value.from || value.to].filter(Boolean).length
}

export function clientOptions(clients: Client[]): FilterOption[] {
  return clients.map((record) => ({ value:record.id, label:record.name })).sort((a,b) => a.label.localeCompare(b.label,"ar"))
}
// Represent a court with an opaque case UUID; don't retain court or client names on this device.
export function courtOptions(cases: Case[]): FilterOption[] {
  const values = new Map<string, FilterOption>()
  for (const record of cases) {
    const court = record.court.trim()
    const previous = values.get(court)
    if (court && (!previous || record.id < previous.value)) values.set(court, { value:record.id, label:court })
  }
  return [...values.values()].sort((a,b) => a.label.localeCompare(b.label,"ar"))
}

const pair = (clientId: string, number: string) => JSON.stringify([clientId, number])
export function linkedCaseLookup(cases: Case[]) {
  const byId = new Map(cases.map((record) => [record.id, record]))
  const byPair = new Map<string, Case | undefined>()
  for (const record of cases) {
    const number = record.caseNumber?.trim()
    if (!number || !record.clientId) continue
    const key = pair(record.clientId, number)
    byPair.set(key, byPair.has(key) ? undefined : record)
  }
  return (appointment: Appointment) => {
    if (!appointment.clientId) return undefined
    if (appointment.caseId) {
      const record = byId.get(appointment.caseId)
      return record?.clientId === appointment.clientId ? record : undefined
    }
    const number = appointment.caseNumber?.trim()
    return number ? byPair.get(pair(appointment.clientId, number)) : undefined
  }
}

function matchesDate(date: string | undefined, filters: DeskFilters) {
  if (!filters.from && !filters.to) return true
  return !!date && (!filters.from || date >= filters.from) && (!filters.to || date <= filters.to)
}

export function filterAppointments(rows: Appointment[], filters: DeskFilters, cases: Case[]) {
  const lookup = filters.court ? linkedCaseLookup(cases) : null
  const court = filters.court ? cases.find((record) => record.id === filters.court)?.court.trim() : ""
  return rows.filter((row) =>
    (!filters.status || row.status === filters.status) && (!filters.type || row.type === filters.type) &&
    (!filters.client || row.clientId === filters.client) &&
    (!filters.court || (!!court && lookup?.(row)?.court.trim() === court)) && matchesDate(row.date, filters))
}

export function filterCases(rows: Case[], filters: DeskFilters, query: string) {
  const queryParts = normalizeSearch(query).split(" ").filter(Boolean)
  const court = filters.court ? rows.find((record) => record.id === filters.court)?.court.trim() : ""
  return rows.filter((row) =>
    (!filters.status || row.status === filters.status) && (!filters.type || row.type === filters.type) &&
    (!filters.client || row.clientId === filters.client) &&
    (!filters.court || (!!court && row.court.trim() === court)) &&
    matchesDate(row.nextSessionDate, filters) &&
    (!queryParts.length || queryParts.every((part) => normalizeSearch([row.name, row.caseNumber, row.clientName, row.court].join(" ")).includes(part))))
}
