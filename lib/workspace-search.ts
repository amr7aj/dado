import type { Appointment, Case, Client, Task } from "./types"

type SearchKind = "cases" | "clients" | "agenda" | "tasks"
type SearchRecord = { id: string; kind: SearchKind; title: string; context: string; index: string; titleIndex: string }

export function normalizeSearch(value: string) {
  return value.normalize("NFKC").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/[ىی]/g, "ي").replace(/ة/g, "ه")
    .replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim()
}

export function buildWorkspaceIndex(cases: Case[], clients: Client[], appointments: Appointment[], tasks: Task[] = []): SearchRecord[] {
  const item = (id: string, kind: SearchKind, title: string, context: string, fields: Array<string | undefined>) =>
    ({ id, kind, title, context, titleIndex: normalizeSearch(title), index: normalizeSearch([title, ...fields].join(" ")) })
  return [
    ...cases.map((row) => item(row.id, "cases", row.name, row.caseNumber, [row.caseNumber, row.clientName, row.court])),
    ...clients.map((row) => item(row.id, "clients", row.name, row.phone, [row.phone, row.phone.replace(/\D/g, ""), row.email])),
    ...appointments.map((row) => item(row.id, "agenda", row.title, row.clientName, [row.clientName, row.caseNumber, row.date])),
    ...tasks.map((row) => item(row.id, "tasks", row.title, row.caseName ?? "", [row.caseName, row.description, row.dueDate])),
  ]
}

export function searchWorkspace(index: SearchRecord[], query: string, limit = 12) {
  const normalized = normalizeSearch(query)
  if (!normalized) return []
  const terms = normalized.split(" ")
  return index.filter((row) => terms.every((term) => row.index.includes(term)))
    .map((row) => ({ row, score: row.titleIndex === normalized ? 0 : row.titleIndex.startsWith(normalized) ? 1 : row.titleIndex.includes(normalized) ? 2 : 3 }))
    .sort((a, b) => a.score - b.score || a.row.title.localeCompare(b.row.title, "ar"))
    .slice(0, limit).map(({ row }) => row)
}
