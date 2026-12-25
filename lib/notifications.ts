import { addCalendarDays, dateKey, daysBetween, parseCalendarDate } from "./calendar-date.ts"
import { officeDate } from "./deadlines.ts"
import type { Appointment } from "./types"

export interface Notification {
  id: string
  appointmentId: string
  type: "today" | "tomorrow" | "upcoming" | "overdue"
  title: string
  message: string
  date: string
  time: string
  priority: "high" | "medium" | "low"
  read: boolean
}

export function generateNotifications(appointments: Appointment[], now = new Date()): Notification[] {
  const notifications: Notification[] = []
  const today = officeDate(now)
  const civilDate = parseCalendarDate(today)
  const tomorrow = dateKey(addCalendarDays(civilDate, 1))
  const nextWeek = dateKey(addCalendarDays(civilDate, 7))

  appointments
    .filter((apt) => apt.status !== "cancelled")
    .forEach((apt) => {
      const aptDate = apt.date

      if (apt.status === "scheduled") {
        // Overdue appointments
        if (aptDate < today) {
          notifications.push({
            id: `notif-${apt.id}-overdue`,
            appointmentId: apt.id,
            type: "overdue",
            title: "موعد فائت",
            message: `لديك موعد فائت مع ${apt.clientName} - ${apt.title}`,
            date: apt.date,
            time: apt.time,
            priority: "high",
            read: false,
          })
        }
        // Today's appointments
        else if (aptDate === today) {
          notifications.push({
            id: `notif-${apt.id}-today`,
            appointmentId: apt.id,
            type: "today",
            title: "موعد اليوم",
            message: `لديك موعد اليوم مع ${apt.clientName} - ${apt.title}`,
            date: apt.date,
            time: apt.time,
            priority: "high",
            read: false,
          })
        }
        // Tomorrow's appointments
        else if (aptDate === tomorrow) {
          notifications.push({
            id: `notif-${apt.id}-tomorrow`,
            appointmentId: apt.id,
            type: "tomorrow",
            title: "موعد غداً",
            message: `لديك موعد غداً مع ${apt.clientName} - ${apt.title}`,
            date: apt.date,
            time: apt.time,
            priority: "medium",
            read: false,
          })
        }
        // Upcoming appointments (within next week)
        else if (aptDate > tomorrow && aptDate <= nextWeek) {
          const daysUntil = daysBetween(today, aptDate)
          notifications.push({
            id: `notif-${apt.id}-upcoming`,
            appointmentId: apt.id,
            type: "upcoming",
            title: "موعد قادم",
            message: `لديك موعد بعد ${daysUntil} أيام مع ${apt.clientName} - ${apt.title}`,
            date: apt.date,
            time: apt.time,
            priority: "low",
            read: false,
          })
        }

      }

      // A completed first appointment does not cancel its follow-up.
      if (apt.nextAppointment) {
        const nextAptDate = apt.nextAppointment.date
        if (nextAptDate >= today && nextAptDate <= nextWeek) {
          const daysUntil = daysBetween(today, nextAptDate)
          notifications.push({
            id: `notif-${apt.id}-next`,
            appointmentId: apt.id,
            type: "upcoming",
            title: "موعد تالي قادم",
            message: `الموعد التالي مع ${apt.clientName} ${daysUntil === 0 ? "اليوم" : daysUntil === 1 ? "غداً" : `بعد ${daysUntil} أيام`}`,
            date: apt.nextAppointment.date,
            time: apt.nextAppointment.time,
            priority: "medium",
            read: false,
          })
        }
      }
    })

  return notifications.sort((a, b) => {
    // Sort by priority first
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
    if (priorityDiff !== 0) return priorityDiff

    // Then by date
    const dateCompare = a.date.localeCompare(b.date)
    if (dateCompare !== 0) return dateCompare

    // Then by time
    return a.time.localeCompare(b.time)
  })
}
