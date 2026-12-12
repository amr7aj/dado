import test from "node:test"
import assert from "node:assert/strict"
import { agendaWeek, groupAgenda } from "../lib/agenda-view.ts"
import type { Appointment } from "../lib/types.ts"

test("week selection crosses month and year while keeping the local calendar day", () => {
  assert.deepEqual(agendaWeek("2026-12-31"), [
    "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02",
  ])
})

test("Arabic search normalizes accents and digits, filters status, and orders earliest first", () => {
  const fixture = (id: string, time: string, status: Appointment["status"]): Appointment =>
    ({ id, date: "2026-12-12", time, createdAt: "", userId: "demo", clientId: "demo", clientName: "أحمد", title: "جَلسة", caseNumber: "123", type: "court-session", status })
  const results = groupAgenda([fixture("late", "15:00","scheduled"), fixture("early", "09:00","scheduled"), fixture("done", "08:00","completed")], "احمد ١٢٣ جلسة", "scheduled")
  assert.deepEqual(results.get("2026-12-12")?.map((row) => row.id), ["early", "late"])
})
