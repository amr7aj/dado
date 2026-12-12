import test from "node:test"
import assert from "node:assert/strict"
import { cloudSaveLabel } from "../lib/save-feedback.ts"
test("write confirmations identify the action and record type without exposing any record content", () => {
  assert.equal(cloudSaveLabel("dado_appointments", "create"), "أُضيف الموعد")
  assert.equal(cloudSaveLabel("dado_cases", "edit"), "حُفظ ملف القضية")
  assert.equal(cloudSaveLabel("dado_clients", "remove"), "حُذف الموكّل")
  assert.equal(cloudSaveLabel("dado_tasks", "create", true), "أُضيفت المهلة")
})
