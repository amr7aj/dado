import test from "node:test"
import assert from "node:assert/strict"
import { buildReport, formatReportAmount, makeReportPeriod, type ReportReceipt } from "../lib/report-data.ts"
import type { Appointment, Task } from "../lib/types.ts"

test("computes civil week across year boundary and actual month length", () => {
  assert.deepEqual(makeReportPeriod("week", "2026-01-01"), { kind: "week", start: "2025-12-28", end: "2026-01-03" })
  assert.deepEqual(makeReportPeriod("month", "2028-02-08"), { kind: "month", start: "2028-02-01", end: "2028-02-29" })
  assert.equal(makeReportPeriod("week", "2026-02-30"), null)
})
test("filters court sessions and task due dates, and sums receipts by currency without floats", () => {
  const period = makeReportPeriod("week", "2026-12-12")!
  const sessions = [
    { type: "court-session", date: period.start, status: "completed", time: "09:00" },
    { type: "meeting", date: period.start, status: "scheduled", time: "10:00" },
    { type: "court-session", date: period.end, status: "cancelled", time: "12:00" },
  ] as Appointment[]
  const tasks = [{ dueDate: period.end, status: "pending" }, { dueDate: "2026-01-01", status: "completed" }] as Task[]
  const receipts: ReportReceipt[] = [
    { id: "1", paid_on: period.start, currency: "USD", amount_minor: 10 },
    { id: "2", paid_on: period.start, currency: "USD", amount_minor: 20 },
    { id: "2", paid_on: period.start, currency: "USD", amount_minor: 20 },
    { id: "3", paid_on: period.end, currency: "SYP", amount_minor: "999999999999" },
    { id: "4", paid_on: "2026-01-01", currency: "EUR", amount_minor: 50 },
  ]
  const report = buildReport(period, sessions, tasks, receipts)
  assert.deepEqual(report.sessionsCount, { scheduled: 0, completed: 1, cancelled: 1 })
  assert.equal(report.tasksCount.pending, 1)
  assert.deepEqual(report.collections?.map(x => [x.currency, formatReportAmount(x.amountMinor, x.currency), x.count]),
    [["SYP", "9,999,999,999.99", 1], ["USD", "0.30", 2]])
})
test("keeps unavailable payments distinct from an empty successful load", () => {
  const period = makeReportPeriod("month", "2026-12-12")!
  assert.equal(buildReport(period, [], [], null).collections, null)
  assert.deepEqual(buildReport(period, [], [], []).collections, [])
  assert.equal(buildReport(period, [], [], [{ id: "x", paid_on: period.start, currency: "USD", amount_minor: -90 }]).collections, null)
})
