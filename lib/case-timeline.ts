import type { Case, Appointment, Task } from "./types.ts"
import type { CaseAttachment } from "./case-attachments.ts"
import type { Payment } from "./case-money.ts"
import { dateKey } from "./calendar-date.ts"

export function exactCaseAppointments(record: Case, records: Case[], appointments: Appointment[]) {
  const caseNumber = record.caseNumber?.trim()
  const uniqueNumber = !!caseNumber && records.filter((c) => c.clientId === record.clientId && c.caseNumber?.trim() === caseNumber).length === 1
  return appointments.filter((appointment) => {
    const explicit = appointment.caseId
    if (explicit) return explicit === record.id && appointment.clientId === record.clientId
    return uniqueNumber && appointment.clientId === record.clientId && appointment.caseNumber?.trim() === caseNumber
  })
}

export function caseTimeline(record: Case, records: Case[], appointments: Appointment[], tasks: Task[], attachments: CaseAttachment[], payments: Payment[]) {
  const date = (timestamp: string) => {
    const value = new Date(timestamp)
    return Number.isNaN(value.getTime()) ? "" : dateKey(value)
  }
  return [
    { id: "created", kind: "قضية", date: date(record.createdAt), title: "فتح ملف القضية", description: record.caseNumber },
    ...(record.nextSessionDate ? [{ id: "next", kind: "جلسة", date: record.nextSessionDate, title: "الجلسة القادمة المحددة في الملف", description: record.nextSessionTime || "" }] : []),
    ...exactCaseAppointments(record, records, appointments).map((a) => ({ id: "a"+a.id, kind: "موعد", date: a.date, title: a.title, description: [a.time, a.location].filter(Boolean).join(" · ") })),
    ...tasks.filter((t) => t.caseId === record.id).map((t) => ({ id: "t"+t.id, kind: "مهمة", date: t.dueDate, title: t.title, description: t.status === "completed" ? "مكتملة" : "موعد الاستحقاق" })),
    ...attachments.map((f) => ({ id: "f"+f.id, kind: "مرفق", date: date(f.created_at), title: f.original_name, description: "أضيف للأرشيف" })),
    ...(record.decisions ?? []).map(d => ({ id: "d"+d.id, kind: "قرار", date: d.date, title: d.title, description: d.notes })),
    ...payments.map((p) => ({ id: "p"+p.id, kind: "دفعة", date: p.paid_on, title: "دُفعت أتعاب مكتب", description: p.currency })),
  ].filter((event) => /^\d{4}-\d{2}-\d{2}$/.test(event.date)).sort((a,b) => b.date.localeCompare(a.date))
}
