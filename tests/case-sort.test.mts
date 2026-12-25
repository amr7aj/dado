import test from "node:test"
import assert from "node:assert/strict"
import { sortCases } from "../lib/case-sort.ts"

test("nearest upcoming session first; past and missing dates keep saved order", () => {
  const rows = [{ name: "a", nextSessionDate: "2026-01-01" }, { name: "b" }, { name: "c", nextSessionDate: "2027-02-01" }, { name: "d", nextSessionDate: "2026-12-26" }]
  assert.deepEqual(sortCases(rows, "session", "2026-12-25").map((r) => r.name), ["d", "c", "a", "b"])
  assert.equal(rows[0].name, "a")
})
