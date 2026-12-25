import test from "node:test"
import assert from "node:assert/strict"
import { agendaMonth, conflictIds } from "../lib/agenda-view.ts"

test("month days, leap year", () => assert.equal(agendaMonth("2028-02-10").length, 29))
test("conflicts ignore cancelled", () => {
  const a = (id: string, status = "scheduled") => ({ id, status, date: "2026-12-25", time: "09:00" }) as never
  assert.deepEqual([...conflictIds([a("1"), a("2"), a("3", "cancelled")])], ["1", "2"])
})
