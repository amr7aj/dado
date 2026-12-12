import test from "node:test"
import assert from "node:assert/strict"
import { deadlineDate, deadlineRemaining, officeDate } from "../lib/deadlines.ts"

test("leap day and inclusive start, without using the host timezone", () => {
  assert.equal(deadlineDate({ start: "2028-02-28", days: 2, includeStart: false }), "2028-03-01")
  assert.equal(deadlineDate({ start: "2028-02-28", days: 2, includeStart: true }), "2028-02-29")
  assert.equal(deadlineRemaining("2028-03-01", "2028-02-28"), -2)
})
test("rejects normalized non-existent dates and invalid durations", () => {
  assert.equal(deadlineDate({ start: "2027-02-29", days: 2, includeStart: false }), null)
  for (const days of [0, -1, 1.5, 3651, Infinity]) assert.equal(deadlineDate({ start: "2027-02-28", days, includeStart: false }), null)
})
test("uses Damascus date after midnight even on a different device timezone", () => {
  assert.equal(officeDate(new Date("2026-12-12T22:30:00Z")), "2026-12-13")
})
