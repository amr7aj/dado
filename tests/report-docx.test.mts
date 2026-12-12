import test from "node:test"
import assert from "node:assert/strict"
import { buildReport, makeReportPeriod } from "../lib/report-data.ts"
import { makeReportDocx } from "../lib/report-docx.ts"
import type { Task } from "../lib/types.ts"

test("emits OOXML ZIP parts and keeps record titles out unless requested", () => {
  const period = makeReportPeriod("month", "2026-12-08")!
  const report = buildReport(period, [], [{ dueDate: period.start, status: "pending", title: "<خصوصي & هام>" }] as Task[], null)
  const summary = makeReportDocx(report)
  assert.equal(new DataView(summary).getUint32(0, true), 0x04034b50)
  assert.equal(new DataView(summary).getUint32(summary.byteLength - 22, true), 0x06054b50)
  const summaryText = new TextDecoder().decode(summary)
  assert.match(summaryText, /word\/document\.xml/)
  assert.match(summaryText, /wordprocessingml\/2006\/main/)
  assert.doesNotMatch(summaryText, /خصوصي/)
  assert.match(new TextDecoder().decode(makeReportDocx(report, true)), /&lt;خصوصي &amp; هام&gt;/)
})
