"use client"

import { officeDate } from "@/lib/deadlines"

import { confirmSave } from "@/lib/save-feedback"

import { useRef, useState, type FormEvent } from "react"
import { Printer, ReceiptText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { dateKey, parseCalendarDate } from "@/lib/calendar-date"
import type { Case, LawyerProfile } from "@/lib/types"
import { CURRENCY_LABELS, CURRENCY_SYMBOLS, PAYMENT_LABELS, minorInput, moneyText, parseMinor, type Billing, type Currency, type Payment, type PaymentMethod } from "@/lib/case-money"
import { storeCaseBilling, storeCasePayment } from "@/lib/case-workspace"
import { openPaymentReceipt } from "@/lib/case-receipt"

type Data = { billing: Billing | null; payments: Payment[] }
const field = "min-h-11 w-full rounded-md border bg-background px-2 text-sm"

export function CasePayments({ record, profile, data, onChange }: {
  record: Case; profile: LawyerProfile | null; data: Data; onChange: (value: Data) => void
}) {
  const [currency, setCurrency] = useState<Currency>(data.billing?.currency ?? "SYP")
  const [fees, setFees] = useState(data.billing ? minorInput(data.billing.fee_minor) : "")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState(officeDate)
  const [method, setMethod] = useState<PaymentMethod>("cash")
  const [note, setNote] = useState("")
  const [state, setState] = useState("")
  const [error, setError] = useState("")
  const running = useRef(false)
  const pendingRequest = useRef<{ id: string; fingerprint: string } | null>(null)
  const received = data.payments.reduce((sum,p) => sum + p.amount_minor, 0)
  const balance = (data.billing?.fee_minor ?? 0) - received

  async function run(label: string, task: () => Promise<void>) {
    if (running.current) return
    running.current = true
    setState(label); setError("")
    try { await task(); setState("تم الحفظ.") }
    catch (failure) { setError(failure instanceof Error ? failure.message : "تعذّر الحفظ."); setState("") }
    finally { running.current = false }
  }

  function saveBilling(event: FormEvent) {
    event.preventDefault()
    const fee = parseMinor(fees)
    if (fee === null) { setError("أدخل أتعاباً صالحة بمنزلتين عشريّتين على الأكثر."); return }
    void run("حفظ الأتعاب…", async () => {
      const current = await storeCaseBilling({case_id:record.id,currency,fee_minor:fee},!!data.billing)
      onChange({...data,billing:current}); setCurrency(current.currency); setFees(minorInput(current.fee_minor))
      confirmSave("حُفظت الأتعاب", data.billing ? "edit" : "create")
    })
  }

  function savePayment(event: FormEvent) {
    event.preventDefault()
    const parsed = parseMinor(amount)
    if (!data.billing || parsed === null || parsed <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > officeDate()) {
      setError("أدخل مبلغاً موجباً وتاريخ دفع لا يتجاوز اليوم."); return
    }
    const selected = data.billing
    const details = {case_id:record.id,currency:selected.currency,amount_minor:parsed,paid_on:date,method,note:note.trim()}
    const fingerprint = JSON.stringify(details)
    if (pendingRequest.current && pendingRequest.current.fingerprint !== fingerprint) {
      setError("لا تغيّر تفاصيل الدفعة التي لم يتأكد حفظها. أعد إرسال التفاصيل السابقة أو افتح الملف مجدداً للتحقق من السجل.")
      return
    }
    pendingRequest.current ||= {id:crypto.randomUUID(),fingerprint}
    const receipt = {id:pendingRequest.current.id,...details}
    void run("تسجيل الدفعة…", async () => {
      const row = await storeCasePayment(receipt)
      confirmSave("سُجّلت الدفعة", "create")
      onChange({...data,payments:[row,...data.payments.filter((entry) => entry.id !== row.id)]})
      pendingRequest.current = null; setAmount(""); setNote("")
    })
  }

  return <section className="space-y-4">
    <p className="text-sm text-muted-foreground">سجل دفعات أتعاب المكتب فقط. لا تُسجّل هنا أمانات الموكّلين.</p>
    {!!(record.fees || record.paidAmount) && <p className="rounded border bg-muted/40 p-3 text-xs">في هذا الملف مبالغ من النسخة القديمة بدون عملة محددة. راجعها يدوياً؛ لم تُضف إلى هذا السجل تلقائياً.</p>}
    {data.billing && <div className="grid gap-2 sm:grid-cols-3">
      {[
        ["الأتعاب", data.billing.fee_minor], ["تم استلامه", received],
        [balance >= 0 ? "المتبقي" : "زيادة في المحصّل", Math.abs(balance)],
      ].map(([label,tally]) => <div key={label} className="rounded-lg border bg-card p-3">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="break-words text-base font-bold">{moneyText(Number(tally), data.billing!.currency)}</p>
      </div>)}
    </div>}
    <form onSubmit={saveBilling} className="grid items-end gap-3 rounded-lg border p-3 sm:grid-cols-3">
      <label className="space-y-1 text-sm">عملة الملف
        <select className={field} value={currency} disabled={data.payments.length > 0 || running.current} onChange={(e) => setCurrency(e.target.value as Currency)}>
          {Object.entries(CURRENCY_LABELS).map(([code,label]) => <option value={code} key={code}>{label}</option>)}
        </select>
        {data.payments.length > 0 && <span className="block text-xs leading-5 text-muted-foreground">لا تتغيّر العملة بعد تسجيل دفعة بها؛ اختر الليرة الجديدة في ملف جديد أو ملف بلا دفعات.</span>}
      </label>
      <label className="space-y-1 text-sm">الأتعاب المتفق عليها
        <Input inputMode="decimal" dir="ltr" className="min-h-11" value={fees} onChange={(e) => setFees(e.target.value)} required />
      </label>
      <Button className="min-h-11" type="submit" disabled={running.current}>حفظ الأتعاب</Button>
    </form>
    {data.billing && <form onSubmit={savePayment} className="grid items-end gap-3 rounded-lg border p-3 sm:grid-cols-3">
      <label className="space-y-1 text-sm">مبلغ الدفعة ({CURRENCY_SYMBOLS[data.billing.currency]})
        <Input dir="ltr" inputMode="decimal" className="min-h-11" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      </label>
      <label className="space-y-1 text-sm">تاريخ الدفع
        <Input type="date" lang="en-US" className="min-h-11" value={date} onChange={(e) => setDate(e.target.value)} max={officeDate()} required />
      </label>
      <label className="space-y-1 text-sm">طريقة الدفع
        <select className={field} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
          {Object.entries(PAYMENT_LABELS).map(([code,label]) => <option value={code} key={code}>{label}</option>)}
        </select>
      </label>
      <label className="space-y-1 text-sm sm:col-span-2">ملاحظة للإيصال (اختياري)
        <Input className="min-h-11" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </label>
      <Button className="min-h-11" type="submit" disabled={running.current}><ReceiptText className="size-4" aria-hidden /> تسجيل الدفعة</Button>
    </form>}
    {state && <p role="status" className="text-sm text-muted-foreground">{state}</p>}
    {error && <p role="alert" className="rounded bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
    {data.billing && (data.payments.length ? <ul className="divide-y rounded-lg border">
      {[...data.payments].sort((a,b) => b.paid_on.localeCompare(a.paid_on) || b.created_at.localeCompare(a.created_at)).map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="font-semibold">{moneyText(p.amount_minor,p.currency)}</p>
          <p className="text-xs text-muted-foreground">{parseCalendarDate(p.paid_on).toLocaleDateString("ar-SY-u-nu-latn")} · {PAYMENT_LABELS[p.method]}</p>
          {p.note && <p className="break-words text-xs">{p.note}</p>}
        </div>
        <Button type="button" className="min-h-11" variant="outline" aria-label="فتح إيصال الدفعة"
          onClick={() => { if (!openPaymentReceipt(record,p,profile)) setError("اسمح بفتح نافذة جديدة لعرض الإيصال والطباعة.") }}>
          <Printer className="size-4" aria-hidden /> إيصال PDF
        </Button>
      </li>)}
    </ul> : <p className="text-sm text-muted-foreground">لا توجد دفعات مسجّلة بعد.</p>)}
  </section>
}
