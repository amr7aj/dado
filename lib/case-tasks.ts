type Row = { caseId?: string; dueDate: string; status: string }
/** مهام القضية: غير المنجزة أولاً ثم بالأقرب استحقاقاً */
export function caseTasks<T extends Row>(rows: T[], caseId: string): T[] {
  return rows.filter((r) => r.caseId === caseId).sort((a, b) =>
    Number(a.status === "completed") - Number(b.status === "completed") || a.dueDate.localeCompare(b.dueDate))
}
