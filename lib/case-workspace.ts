import { getSupabase } from "@/lib/supabase"
import type { Billing, Payment } from "./case-money"

const BILLING = "mahdar_case_billing"
const PAYMENTS = "mahdar_case_payments"
const PAYMENT_COLUMNS = "id,case_id,currency,amount_minor,paid_on,method,note,created_at"
function client() {
  const instance = getSupabase()
  if (!instance) throw new Error("الاتصال بسجل الدفعات غير جاهز.")
  return instance
}

export async function readCaseBilling(caseId: string, signal?: AbortSignal): Promise<{ billing: Billing | null; payments: Payment[] }> {
  const db = client()
  const payments: Payment[] = []
  const billingQuery = db.from(BILLING).select("case_id,currency,fee_minor").eq("case_id", caseId)
  const billingRead = (signal ? billingQuery.abortSignal(signal) : billingQuery).maybeSingle()
  const paymentRead = async () => {
    for (let offset = 0;; offset += 200) {
      const query = db.from(PAYMENTS).select(PAYMENT_COLUMNS).eq("case_id", caseId)
        .order("paid_on", { ascending: false }).order("id").range(offset, offset + 199)
      const { data, error } = await (signal ? query.abortSignal(signal) : query)
      if (error) throw error
      payments.push(...data as Payment[])
      if (data.length < 200) break
    }
  }
  try {
    const [result] = await Promise.all([billingRead, paymentRead()])
    if (result.error) throw result.error
    return { billing: result.data as Billing | null, payments }
  } catch {
    throw new Error("تعذّر تحميل سجل الدفعات. أعد المحاولة بعد التحقق من الاتصال.")
  }
}

export async function storeCaseBilling(account: Billing, exists: boolean) {
  const db = client()
  const query = exists
    ? db.from(BILLING).update({ currency: account.currency, fee_minor: account.fee_minor }).eq("case_id", account.case_id)
    : db.from(BILLING).insert(account)
  const { data, error } = await query.select("case_id,currency,fee_minor").single()
  if (error || !data) {
    if (error?.code === "23503") throw new Error("لا يمكن تغيير عملة الملف بعد تسجيل دفعة بها.")
    throw new Error("تعذّر حفظ الأتعاب. حدّث السجل وأعد المحاولة.")
  }
  return data as Billing
}

export async function storeCasePayment(receipt: Omit<Payment, "created_at">) {
  const db = client()
  const { data, error } = await db.from(PAYMENTS).insert(receipt).select(PAYMENT_COLUMNS).single()
  if (!error && data) return data as Payment
  const known = await db.from(PAYMENTS).select(PAYMENT_COLUMNS).eq("id", receipt.id).eq("case_id", receipt.case_id).maybeSingle()
  if (!known.error && known.data) return known.data as Payment
  throw new Error("لم يتأكد حفظ الدفعة. اضغط تسجيل الدفعة مجدداً للتحقق قبل إنشاء دفعة أخرى.")
}

