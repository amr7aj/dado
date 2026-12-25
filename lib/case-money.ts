export const CURRENCY_LABELS = { SYP: "ليرة سورية جديدة (ل.س.ج)", USD: "دولار أمريكي", EUR: "يورو" } as const
export type Currency = keyof typeof CURRENCY_LABELS
export const CURRENCY_SYMBOLS: Record<Currency, string> = { SYP: "ل.س.ج", USD: "دولار أمريكي", EUR: "يورو" }
export const PAYMENT_LABELS = { cash: "نقداً", bank: "تحويل مصرفي", other: "أخرى" } as const
export type PaymentMethod = keyof typeof PAYMENT_LABELS
export const MAX_AMOUNT_MINOR = 1_000_000_000_000

// Convert decimal strings without float math. Each supported currency uses one hundred minor units.
export function parseMinor(value: string) {
  const clean = value.trim().replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٫,]/g, ".")
  if (!/^\d{1,11}(?:\.\d{1,2})?$/.test(clean)) return null
  const [whole, cents = ""] = clean.split(".")
  const amount = Number(whole) * 100 + Number(cents.padEnd(2, "0"))
  return Number.isSafeInteger(amount) && amount <= MAX_AMOUNT_MINOR ? amount : null
}

export function minorInput(value: number) {
  return `${Math.floor(value / 100)}.${String(value % 100).padStart(2, "0")}`
}

export function moneyText(value: number, currency: Currency) {
  return `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value / 100)} ${CURRENCY_SYMBOLS[currency]}`
}

export type Billing = { case_id: string; currency: Currency; fee_minor: number }
export type Payment = {
  id: string; case_id: string; currency: Currency; amount_minor: number; paid_on: string
  method: PaymentMethod; note: string; created_at: string
}
