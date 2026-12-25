import test from "node:test"
import assert from "node:assert/strict"
import { buildWorkspaceIndex, normalizeSearch, searchWorkspace } from "../lib/workspace-search.ts"
import type { Appointment, Case, Client } from "../lib/types.ts"

test("Arabic search normalizes diacritics, alefs, Eastern digits and similar letters", () => {
  assert.equal(normalizeSearch("إِجْراء المحاكمة ٢٣ / ۲۰۲۶"), "اجراء المحاكمه 23 2026")
})

test("searches tasks by title and linked case", () => {
  const tasks = [{ id: "t1", title: "تقديم لائحة", caseName: "ملف العقار", dueDate: "2026-12-30" }] as any
  const index = buildWorkspaceIndex([], [], [], tasks)
  assert.equal(searchWorkspace(index, "لائحه")[0]?.kind, "tasks")
  assert.equal(searchWorkspace(index, "العقار")[0]?.id, "t1")
})

test("searches case numbers, client names, and appointment titles in one results list", () => {
  const cases = [{ id: "c1", name: "ملف المحكمة", caseNumber: "٢٠٢٦/١٢", clientName: "آدم عيسى" }] as Case[]
  const clients = [{ id: "p1", name: "آدم عيسى", phone: "+963 900 000 000" }] as Client[]
  const appointments = [{ id: "m1", title: "استشارة أولى", clientName: "آدم عيسى", caseNumber: "٢٠٢٦/١٢", date: "2026-12-12" }] as Appointment[]
  const index = buildWorkspaceIndex(cases, clients, appointments)
  assert.deepEqual(searchWorkspace(index, "2026-12").map((row) => row.kind).sort(), ["agenda", "cases"])
  assert.equal(searchWorkspace(index, "ادم عيسى")[0]?.kind, "clients")
  assert.equal(searchWorkspace(index, "استشاره اولي")[0]?.id, "m1")
  assert.deepEqual(searchWorkspace(index, ""), [])
})
