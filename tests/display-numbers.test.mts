import test from "node:test"
import assert from "node:assert/strict"
import { latinDigits } from "../lib/display-numbers.ts"
import { moneyText, parseMinor, CURRENCY_LABELS, CURRENCY_SYMBOLS } from "../lib/case-money.ts"

test("formats legacy Eastern numeric identifiers without touching surrounding text", () => {
  const stored = "محضر-٠١٢٣٤٥٦٧٨٩/۰۱۲۳۴۵۶۷۸۹"
  assert.equal(latinDigits(stored), "محضر-0123456789/0123456789")
  assert.equal(stored, "محضر-٠١٢٣٤٥٦٧٨٩/۰۱۲۳۴۵۶۷۸۹")
  assert.equal(latinDigits("+٩٦٣ ۹۴۴-١٢٣-٤٥٦"), "+963 944-123-456")
  assert.equal(latinDigits("ملف A/019"), "ملف A/019")
})

test("formats fees with Latin digits while preserving Arabic labels and localized inputs", () => {
  assert.equal(moneyText(123456, "SYP"), "1,234.56 ل.س.ج")
  assert.equal(parseMinor("۱۲۳۴٫٥٦"), 123456)
})

test("Arabic date formatting retains Arabic labels with Latin digits", () => {
  const label = new Intl.DateTimeFormat("ar-SY-u-nu-latn", {dateStyle:"full", timeZone:"UTC"}).format(new Date("2026-12-12T00:00:00Z"))
  assert.match(label, /[\u0621-\u064A]/)
  assert.match(label, /12.*2026/)
  assert.doesNotMatch(label, /[\u0660-\u0669\u06F0-\u06F9]/)
})

test("new Syrian pound label and symbol remain distinct from USD", () => {
  assert.equal(CURRENCY_LABELS.SYP, "ليرة سورية جديدة (ل.س.ج)")
  assert.equal(CURRENCY_SYMBOLS.SYP, "ل.س.ج")
  assert.equal(moneyText(123456, "USD"), "1,234.56 دولار أمريكي")
})
