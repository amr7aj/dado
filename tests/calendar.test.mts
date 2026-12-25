import test from "node:test"
import assert from "node:assert/strict"
import { dateKey, parseCalendarDate, daysBetween } from "../lib/calendar-date.ts"
import { generateNotifications } from "../lib/notifications.ts"
import type { Appointment } from "../lib/types.ts"

const appointment = (id: string, date: string, status: Appointment["status"] = "scheduled"): Appointment =>
  ({ id, date, time: "09:00", createdAt: "", userId: "demo", clientId: "demo", clientName: "اسم تجريبي", title: "جلسة", type: "court-session", status })

test("calendar dates follow the local day when UTC differs", () => {
  const localMidnightHour = new Date(2026, 11, 12, 0, 15)
  assert.equal(dateKey(localMidnightHour), "2026-12-12")
  assert.equal(parseCalendarDate("2026-12-12").getDate(), 12)
  assert.equal(daysBetween("2026-12-31", "2027-01-02"), 2)
})

test("reminders distinguish today, tomorrow and overdue", () => {
  const reminders = generateNotifications([
    appointment("past", "2026-12-11"), appointment("today", "2026-12-12"),
    appointment("tomorrow", "2026-12-13"), appointment("outside-window", "2026-12-20"),
    appointment("cancelled", "2026-12-12", "cancelled"),
  ], new Date("2026-12-11T21:15:00Z"))
  assert.deepEqual(reminders.map(({ type }) => type), ["overdue", "today", "tomorrow"])
})

test("completing an appointment keeps its follow-up reminder", () => {
  const complete = appointment("complete", "2026-12-11", "completed")
  complete.nextAppointment = { date: "2026-12-14", time: "10:00", description: "" }
  const reminders = generateNotifications([complete], new Date("2026-12-12T15:00:00Z"))
  assert.equal(reminders.length, 1)
  assert.equal(reminders[0].date, "2026-12-14")
  assert.match(reminders[0].message, /2 أيام/)
})
