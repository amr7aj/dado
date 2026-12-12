import test from "node:test"
import assert from "node:assert/strict"
import { getWhatsAppDraft } from "../lib/whatsapp-draft.ts"

test("WhatsApp draft opens a normalized international recipient without confidential fields", () => {
  const link = getWhatsAppDraft("+٩٦٣ (٩٠٠) ٠٠٠ ٠٠٠")
  assert.ok(link)
  const url = new URL(link)
  assert.equal(url.origin, "https://wa.me")
  assert.equal(url.pathname, "/963900000000")
  assert.match(url.searchParams.get("text") ?? "", /تذكيرك بموعدك/)
})

test("does not guess a recipient's country code or use arbitrary input", () => {
  for (const phone of [undefined, "0900000000", "hello", "+000234", "+123456789?evil"]) {
    assert.equal(getWhatsAppDraft(phone), undefined)
  }
  assert.equal(new URL(getWhatsAppDraft("00963 900 000 000")!).pathname, "/963900000000")
})
