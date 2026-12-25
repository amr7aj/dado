import { addCalendarDays, dateKey, parseCalendarDate } from "./calendar-date.ts"
import { officeDate, officeTime } from "./deadlines.ts"
import type { Appointment, Task } from "./types"

export function deskSummary(appointments: Appointment[], tasks: Task[], now = new Date()) {
  const today = officeDate(now)
  const soon = dateKey(addCalendarDays(parseCalendarDate(today), 7))
  const time = officeTime(now)
  const open = tasks.filter((t) => t.status !== "completed" && t.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  return {
    todayCount: appointments.filter((a) => a.status === "scheduled" && a.date === today).length,
    nextSession: appointments.filter((a) => a.status === "scheduled" && a.type === "court-session" && `${a.date} ${a.time}` >= `${today} ${time}`)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0],
    nextDeadline: open.find((t) => t.legalDeadline && t.dueDate >= today),
    overdue: open.filter((t) => t.dueDate < today),
    dueSoon: open.filter((t) => t.dueDate >= today && t.dueDate <= soon),
  }
}

