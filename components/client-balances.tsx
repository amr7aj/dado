"use client"

import { useEffect, useMemo, useState } from "react"
import { ReceiptText } from "lucide-react"
import { useData } from "@/lib/data-context"
import { readCaseBilling } from "@/lib/case-workspace"
import { CURRENCY_LABELS, CURRENCY_SYMBOLS, type Currency } from "@/lib/case-money"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type Totals = { fee: bigint; paid: bigint }
function formatMinor(amount: bigint) {
  const nf = new Intl.NumberFormat("en-US")
  const decimal = nf.formatToParts(0.1).find(p => p.type === "decimal")?.value ?? "."
  return nf.format(amount / BigInt(100)) + decimal + new Intl.NumberFormat("en-US", { minimumIntegerDigits: 2 }).format(amount % BigInt(100))
}
export function ClientBalances({ clientId }: { clientId: string }) {
  const { cases } = useData()
  const records = useMemo(() => cases.filter(record => record.clientId === clientId).map(record => record.id).sort().join(","), [cases, clientId])
  const [result, setResult] = useState<{ key: string; totals: Map<Currency, Totals>; configured: number } | null>(null)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let stop = false
    setError("")
    if (!records) return
    async function read() {
      const ids = records.split(",")
      const totals = new Map<Currency, Totals>()
      let configured = 0
      for (let i=0; i<ids.length && !stop; i+=4) {
        const chunk = await Promise.all(ids.slice(i,i+4).map(id => readCaseBilling(id)))
        for (const { billing, payments } of chunk) if (billing) {
          configured++
          const t = totals.get(billing.currency) ?? { fee: BigInt(0), paid: BigInt(0) }
          t.fee += BigInt(billing.fee_minor)
          for (const payment of payments) t.paid += BigInt(payment.amount_minor)
          totals.set(billing.currency, t)
        }
      }
      if (!stop) setResult({ key: records, totals, configured })
    }
    void read().catch(() => { if (!stop) setError("تعذّر تحميل أرصدة الموكّل.") })
    return () => { stop = true }
  }, [records, retry])
  const active = result?.key === records ? result : null
  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-2"><ReceiptText className="size-5 text-primary" /> أرصدة الموكّل</CardTitle></CardHeader>
    <CardContent className="space-y-3">
      {!records ? <p className="text-sm text-muted-foreground">لا توجد قضايا لهذا الموكّل.</p> :
      error ? <p role="alert" className="text-sm">{error} <button type="button" className="min-h-11 underline" onClick={() => setRetry(i=>i+1)}>إعادة المحاولة</button></p> :
      !active ? <p role="status" className="text-sm">جارٍ تحميل الأرصدة…</p> :
      !active.configured ? <p className="text-sm text-muted-foreground">لم تُضبط الأتعاب في أي ملف لهذا الموكّل.</p> : <>
        <p className="text-sm text-muted-foreground">القضايا المهيّأة للأتعاب: {active.configured} من {records.split(",").length}. كل عملة تُعرض وحدها.</p>
        <div className="grid gap-3 sm:grid-cols-2">{[...active.totals.entries()].map(([currency,t]) => <section key={currency} className="rounded-lg border p-3 text-sm">
          <h3 className="mb-1 font-bold">{CURRENCY_LABELS[currency]}</h3>
          <dl className="space-y-1">
            {[["الأتعاب",t.fee],["المدفوع",t.paid],["المتبقي",t.fee>t.paid?t.fee-t.paid:BigInt(0)],...(t.paid>t.fee?[["المدفوع الزائد",t.paid-t.fee] as const]:[])].map(([label,value]) => <div key={String(label)} className="flex justify-between gap-2"><dt>{label}</dt><dd className="tabular-nums"><bdi>{formatMinor(value as bigint)} {CURRENCY_SYMBOLS[currency]}</bdi></dd></div>)}
          </dl>
        </section>)}</div>
      </>}
    </CardContent>
  </Card>
}
