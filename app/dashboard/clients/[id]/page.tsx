"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { AppointmentForm } from "@/components/appointment-form"
import { ClientForm } from "@/components/client-form"
import { Button } from "@/components/ui/button"
import { useAppointments } from "@/lib/appointments-context"
import { useData } from "@/lib/data-context"
import { useAuth } from "@/lib/auth-context"
import { readFinanceRows } from "@/lib/finance-ledger"
import { currencyTotals, type FinanceRow } from "@/lib/finance"
import { moneyText } from "@/lib/case-money"

function Section({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) {
  return <section className="min-w-0 border-t pt-4">
    <h2 className="mb-2 font-semibold text-primary">{title}</h2>
    {empty ? <p className="text-sm text-muted-foreground">لا توجد سجلات بعد.</p> : <ul className="divide-y">{children}</ul>}
  </section>
}
function Row({ href, title, detail }: { href: string; title: string; detail: string }) {
  return <li><Link href={href} className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-2 hover:underline">
    <span className="min-w-0 break-words">{title}</span><span className="text-sm text-muted-foreground">{detail}</span>
  </Link></li>
}

export default function ClientPage() {
  return <div className="flex min-h-screen">
    <DashboardSidebar />
    <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-0"><DashboardHeader /><ClientFile /></div>
  </div>
}

function ClientFile() {
  const { id } = useParams<{ id: string }>()
  const { clients, appointments, cloudSources } = useAppointments()
  const { cases, tasks } = useData()
  const { user } = useAuth()
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const client = clients.find((c) => c.id === id)

  const own = useMemo(() => cases.filter((c) => c.clientId === id), [cases, id])
  const financeKey = user?.id + "|" + id + "|" + own.map(c => c.id).sort().join(",")
  const [finance, setFinance] = useState<{key: string; rows: FinanceRow[] | null} | null>(null)
  const [reload, setReload] = useState(0)
  useEffect(() => {
    if (!user || !client) return
    const ctl = new AbortController()
    setFinance(null)
    readFinanceRows(own, ctl.signal).then(rows => {
      if (!ctl.signal.aborted) setFinance({ key: financeKey, rows })
    }).catch(() => { if (!ctl.signal.aborted) setFinance({ key: financeKey, rows: null }) })
    return () => ctl.abort()
  }, [financeKey, own, reload, user, client])
  const current = finance?.key === financeKey ? finance : null
  const byCase = new Map(current?.rows?.map(row => [row.record.id, row]))
  const totals = current?.rows ? currencyTotals(current.rows) : []
  if (!client) return <main className="p-6" role="status">
    {cloudSources.some((s) => s.loading) ? "جارٍ التحميل…" : <>لم يُعثر على الموكّل. <Link className="underline" href="/dashboard/clients">العودة إلى الموكّلين</Link></>}
  </main>

  const ids = new Set(own.map((c) => c.id))
  const dates = appointments.filter((a) => a.clientId === id).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))
  const work = tasks.filter((t) => t.caseId && ids.has(t.caseId))

  return <main className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-8">
    <Link href="/dashboard/clients" className="text-sm underline">كل الموكّلين</Link>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h1 className="break-words text-2xl font-bold">{client.name}</h1>
        <p className="flex flex-wrap gap-4 text-sm">
          {client.phone && <a className="underline" dir="ltr" href={`tel:${client.phone}`}>{client.phone}</a>}
          {client.email && <a className="break-all underline" href={`mailto:${client.email}`}>{client.email}</a>}
        </p>
        {client.notes && <p className="whitespace-pre-wrap break-words text-muted-foreground">{client.notes}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setEditing(true)}>تعديل البيانات</Button>
        <Button onClick={() => setAdding(true)}>إضافة موعد</Button>
        <Button asChild variant="outline"><Link href={`/dashboard/cases?newClient=${encodeURIComponent(client.id)}`}>إضافة قضية</Link></Button>
      </div>
    </header>
    <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="ملخص الأتعاب">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">الأتعاب والدفعات بحسب العملة</h2><Button type="button" variant="outline" size="sm" onClick={() => setReload(value => value + 1)}>تحديث السجل</Button></div>
      {!current ? <p role="status">جارٍ جلب سجل الأتعاب…</p> : !current.rows ? <p role="alert" className="text-destructive">تعذّر تحميل سجل الأتعاب. لا يمكن احتساب المبالغ قبل إعادة المحاولة.</p> : <>
        {!totals.length && <p className="text-muted-foreground">لا توجد أتعاب محددة بعملة بعد.</p>}
        {totals.map(t => <dl key={t.currency} className="grid gap-3 border-t pt-3 sm:grid-cols-3">
          {([["الأتعاب",t.feeMinor],["المدفوع",t.paidMinor],[t.feeMinor >= t.paidMinor ? "المتبقي" : "زيادة في المحصّل",Math.abs(t.feeMinor-t.paidMinor)]] as const).map(([label, amount]) => <div key={label} className="min-w-0"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="break-words font-bold"><bdi>{moneyText(amount,t.currency)}</bdi></dd></div>)}
        </dl>)}
        {current.rows.some(row => row.currency === null) && <p className="text-xs text-muted-foreground">قضايا بلا أتعاب مضبوطة لا تُحتسب كصفر.</p>}
        {current.rows.some(row => row.legacy) && <p className="text-xs text-muted-foreground">مبالغ قديمة بلا عملة غير محتسبة؛ راجعها داخل ملف القضية.</p>}
      </>}
    </section>
    <div className="grid gap-5 md:grid-cols-2">
      <Section title="القضايا والأتعاب" empty={!own.length}>{own.map(c => { const ledger = byCase.get(c.id); return <li key={c.id} className="space-y-1 py-2"><Link className="block font-medium hover:underline" href={`/dashboard/cases/${c.id}`}>{c.name}</Link><p className="text-sm text-muted-foreground">{c.status} · {ledger?.currency && ledger.feeMinor !== null && ledger.paidMinor !== null ? moneyText(ledger.feeMinor - ledger.paidMinor,ledger.currency) : current?.rows ? "لا أتعاب محددة" : "السجل غير متاح بعد"}</p><div className="flex flex-wrap gap-2"><Button asChild variant="link" size="sm"><Link href={`/dashboard/cases/${c.id}?tab=tasks`}>إضافة مهمة</Link></Button><Button asChild variant="link" size="sm"><Link href={`/dashboard/cases/${c.id}?tab=payments`}>إدارة الدفعات</Link></Button></div></li> })}</Section>
      <Section title="المواعيد والجلسات" empty={!dates.length}>{dates.map((a) => <Row key={a.id} href={`/dashboard/agenda?focus=${a.id}`} title={a.title} detail={`${a.date} ${a.time}`} />)}</Section>
      <Section title="المهام" empty={!work.length}>{work.map((t) => <Row key={t.id} href={`/dashboard/cases/${t.caseId}?tab=tasks`} title={t.title} detail={t.status === "completed" ? "منجزة" : t.dueDate} />)}</Section>
    </div>
    {editing && <ClientForm open onOpenChange={setEditing} client={client} />}
    {adding && <AppointmentForm open onOpenChange={setAdding} clientId={client.id} />}
  </main>
}
