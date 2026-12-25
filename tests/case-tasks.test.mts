import test from "node:test"
import assert from "node:assert/strict"
import { caseTasks } from "../lib/case-tasks.ts"

test("only this case, open tasks first, nearest due first", () => {
  const r = (id: string, caseId: string, dueDate: string, status = "pending") => ({ id, caseId, dueDate, status })
  const rows = [r("done", "1", "2026-01-01", "completed"), r("late", "1", "2027-02-01"), r("other", "2", "2026-01-01"), r("soon", "1", "2026-12-26")]
  assert.deepEqual(caseTasks(rows, "1").map((x) => x.id), ["soon", "late", "done"])
})
