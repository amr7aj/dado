import type { Case } from "./types"
import { CURRENCY_LABELS, type Billing, type Currency, type Payment } from "./case-money.ts"

export type CaseLedger = { billing: Billing | null; payments: Payment[] }
export type FinanceRow = { record: Case; currency: Currency | null; feeMinor: number | null; paidMinor: number | null; legacy: boolean }
export type CurrencyTotal = { currency: Currency; feeMinor: number; paidMinor: number }
const currencies = new Set(["SYP", "USD", "EUR"])

function sum(a: number, b: number) {
  const x = a + b
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || !Number.isSafeInteger(x)) throw new Error("مبلغ غير صالح")
  return x
}

/** Never merge legacy money without a currency with the authoritative ledger. */
export function financeRow(record: Case, ledger: CaseLedger): FinanceRow {
  const { billing, payments } = ledger
  const legacy = !!(record.fees || record.paidAmount)
  if (!billing) {
    if (payments.length) throw new Error("دفعات بلا سجل أتعاب")
    return { record, currency: null, feeMinor: null, paidMinor: null, legacy }
  }
  if (billing.case_id !== record.id || !currencies.has(billing.currency) || billing.fee_minor < 0 || !Number.isSafeInteger(billing.fee_minor)) throw new Error("سجل أتعاب غير صالح")
  const seen = new Set<string>()
  const paidMinor = payments.reduce((total, entry) => {
    if (entry.case_id !== record.id || entry.currency !== billing.currency || entry.amount_minor <= 0 || !Number.isSafeInteger(entry.amount_minor) || seen.has(entry.id)) throw new Error("سجل دفعات غير متسق")
    seen.add(entry.id)
    return sum(total, entry.amount_minor)
  }, 0)
  return { record, currency: billing.currency, feeMinor: billing.fee_minor, paidMinor, legacy }
}
export function currencyTotals(rows: FinanceRow[]): CurrencyTotal[] {
  const totals = new Map<Currency, CurrencyTotal>()
  for (const row of rows) {
    if (!row.currency || row.feeMinor === null || row.paidMinor === null) continue
    const prev = totals.get(row.currency) ?? { currency: row.currency, feeMinor: 0, paidMinor: 0 }
    totals.set(row.currency, { currency: row.currency, feeMinor: sum(prev.feeMinor,row.feeMinor), paidMinor: sum(prev.paidMinor,row.paidMinor) })
  }
  return [...totals.values()].sort((a,b) => a.currency.localeCompare(b.currency))
}
const money = (minor: number | null) => minor === null ? "" : (minor / 100).toFixed(2)
function csvCell(value: string) {
  // Neutralize formula prefixes, including leading control characters and spaces.
  const safe = /^[\s\u0000-\u001f]*[=+\-@]/.test(value) || /^[\t\r\n]/.test(value) ? "'" + value : value
  return '"' + safe.replace(/"/g, '""') + '"'
}
export function feesCsv(rows: FinanceRow[]) {
  const header = ["القضية", "الرقم", "الموكّل", "العملة", "الأتعاب", "المدفوع", "المتبقي", "ملاحظة", "وصف العملة"]
  return "\ufeff" + [header.map(csvCell).join(","), ...rows.map(row => {
    const { record, currency, feeMinor, paidMinor, legacy } = row
    const note = [currency ? "" : "لم تضبط الأتعاب", legacy ? "مبالغ قديمة بلا عملة غير محتسبة" : ""].filter(Boolean).join("؛ ")
    // Monetary cells generated from checked numbers, not user strings.
    return [record.name, record.caseNumber, record.clientName, currency ?? ""].map(csvCell).concat([money(feeMinor),money(paidMinor),money(feeMinor === null || paidMinor === null ? null : feeMinor - paidMinor),csvCell(note),csvCell(currency ? CURRENCY_LABELS[currency] : "")]).join(",")
  })].join("\r\n")
}
