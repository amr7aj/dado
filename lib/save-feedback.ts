export type SaveTone = "create" | "edit" | "remove"
export type SaveFeedback = { label: string; tone: SaveTone }
export const SAVE_EVENT = "mahdar:save-confirmed"

/** Called only after the backend confirms a write; never include private record text. */
export function confirmSave(label: string, tone: SaveTone) {
  if (typeof window !== "undefined" && label) window.dispatchEvent(new CustomEvent<SaveFeedback>(SAVE_EVENT, { detail: { label, tone } }))
}

const labels = {
  dado_clients: ["أُضيف الموكّل", "حُفظت بيانات الموكّل", "حُذف الموكّل"],
  dado_cases: ["أُضيف ملف القضية", "حُفظ ملف القضية", "حُذف ملف القضية"],
  dado_tasks: ["أُضيفت المهمة", "حُفظ تعديل المهمة", "حُذفت المهمة"],
  dado_appointments: ["أُضيف الموعد", "حُفظ تعديل الموعد", "حُذف الموعد"],
  dado_profiles: ["حُفظ ملف المكتب", "حُفظ ملف المكتب", "أُزيل ملف المكتب"],
} as const
export function cloudSaveLabel(table: keyof typeof labels, tone: SaveTone, legalDeadline = false) {
  if (table === "dado_tasks" && legalDeadline) return tone === "create" ? "أُضيفت المهلة" : tone === "edit" ? "حُفظ تعديل المهلة" : "أُزيلت المهلة"
  return labels[table][tone === "create" ? 0 : tone === "edit" ? 1 : 2]
}
