export type CaseSort = "saved" | "session" | "name"

type Sortable = { name: string; nextSessionDate?: string }

/** session: الجلسات القادمة أولاً بالأقرب، ثم البقية بترتيبها المحفوظ. التواريخ بصيغة YYYY-MM-DD. */
export function sortCases<T extends Sortable>(rows: T[], sort: CaseSort, today: string): T[] {
  if (sort === "saved") return rows
  if (sort === "name") return [...rows].sort((a, b) => a.name.localeCompare(b.name, "ar"))
  const key = (row: T) => (row.nextSessionDate && row.nextSessionDate >= today ? row.nextSessionDate : "9999")
  return [...rows].sort((a, b) => key(a).localeCompare(key(b)))
}
