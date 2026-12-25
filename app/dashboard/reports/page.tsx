"use client"

import { officeDate } from "@/lib/deadlines"
import { CURRENCY_LABELS, CURRENCY_SYMBOLS } from "@/lib/case-money"

import { feesCsv } from "@/lib/finance"
import { readFinanceRows } from "@/lib/finance-ledger"
import { useEffect, useMemo, useState } from "react"
import { Download, FileText } from "lucide-react"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAppointments } from "@/lib/appointments-context"
import { useAuth } from "@/lib/auth-context"
import { dateKey, parseCalendarDate } from "@/lib/calendar-date"
import { useData } from "@/lib/data-context"
import { buildReport, formatReportAmount, makeReportPeriod, type ReportKind, type ReportReceipt } from "@/lib/report-data"
import { makeReportDocx, reportDocxType } from "@/lib/report-docx"
import { fetchReportReceipts } from "@/lib/report-receipts"

const number = new Intl.NumberFormat("en-US")
const dateLabel = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { day: "numeric", month: "long", year: "numeric", calendar: "gregory" })
const formatDate = (date: string) => dateLabel.format(parseCalendarDate(date))
type PaymentState = { key: string; receipts: ReportReceipt[] | null; error?: boolean }

export default function ReportsPage() {
  const { user } = useAuth()
  const { appointments } = useAppointments()
  const { tasks } = useData()
  const { cases } = useData()
  const [kind, setKind] = useState<ReportKind>("week")
  const [anchor, setAnchor] = useState(() => officeDate())
  const [withTitles, setWithTitles] = useState(false)
  const [paymentState, setPaymentState] = useState<PaymentState | null>(null)
  const [reload, setReload] = useState(0)
  const [downloadError, setDownloadError] = useState(false)
  const [feeBusy, setFeeBusy] = useState(false)
  const [feeError, setFeeError] = useState(false)
  const period = useMemo(() => makeReportPeriod(kind, anchor), [kind, anchor])
  const owner = user?.id
  const paymentKey = owner && period ? [owner, period.start, period.end, reload].join("|") : null
  const current = paymentState?.key === paymentKey ? paymentState : null

  useEffect(() => {
    if (!paymentKey || !owner || !period) return
    const ctl = new AbortController()
    void fetchReportReceipts(owner, period, ctl.signal).then(receipts => {
      if (!ctl.signal.aborted) setPaymentState({ key: paymentKey, receipts })
    }).catch(() => {
      if (!ctl.signal.aborted) setPaymentState({ key: paymentKey, receipts: null, error: true })
    })
    return () => ctl.abort()
  }, [owner, period, paymentKey])

  const report = useMemo(() => period ? buildReport(period, appointments, tasks, current?.receipts ?? null) : null,
    [period, appointments, tasks, current])
  const isPending = !!paymentKey && !current

  function download() {
    if (!report || isPending) return
    setDownloadError(false)
    try {
      const file = new Blob([makeReportDocx(report, withTitles)], { type: reportDocxType })
      const url = URL.createObjectURL(file)
      const link = document.createElement("a")
      link.href = url
      link.download = "Mahdar-" + report.period.kind + "-" + report.period.start + ".docx"
      document.body.appendChild(link)
      try { link.click() } finally { link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 15_000) }
    } catch { setDownloadError(true) }
  }

  return (
    <div className="min-h-screen">
      <DashboardBackground />
      <div className="flex min-h-screen">
        <DashboardSidebar />
        <div className="min-w-0 flex-1">
          <DashboardHeader />
          <main className="mx-auto max-w-[74rem] space-y-5 px-4 pb-24 pt-5 md:px-7 md:pt-7 xl:px-9">
            <section className="mahdar-paper rounded-2xl border bg-card p-5 sm:p-7">
              <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-primary"><FileText size={17} aria-hidden /> سجل المكتب</p>
              <h1 className="text-2xl font-bold sm:text-3xl">التقارير</h1>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">ملخّص أسبوعي أو شهري من سجلاتك الفعلية، جاهز للتنزيل بصيغة Word.</p>
              <div className="mt-5 grid items-end gap-4 sm:grid-cols-[1fr_auto]">
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold">نوع الفترة</legend>
                  <div className="grid w-fit grid-cols-2 gap-1 rounded-xl border bg-muted p-1">
                    <Button type="button" aria-pressed={kind === "week"} onClick={() => setKind("week")} variant={kind === "week" ? "default" : "ghost"}>أسبوعي</Button>
                    <Button type="button" aria-pressed={kind === "month"} onClick={() => setKind("month")} variant={kind === "month" ? "default" : "ghost"}>شهري</Button>
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="report-anchor" className="mb-2 block text-sm font-semibold">يوم ضمن الفترة</label>
                  <Input type="date" lang="en-US" id="report-anchor" value={anchor} onChange={(event) => setAnchor(event.target.value)} />
                </div>
              </div>
              <p className="mt-3 text-xs leading-6 text-muted-foreground">الأسبوع من الأحد إلى السبت. الشهر بحسب التقويم الميلادي.</p>
              {period
                ? <p className="mt-3 font-semibold" aria-live="polite">من {formatDate(period.start)} إلى {formatDate(period.end)}</p>
                : <p className="mt-3 text-sm text-destructive" role="status">اختر تاريخاً صالحاً لعرض التقرير.</p>}
            </section>
            {report && <>
              <div className="grid gap-3 md:grid-cols-3">
                <section className="mahdar-paper rounded-xl border bg-card p-4">
                  <h2 className="font-bold">جلسات المحكمة</h2>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{number.format(report.sessions.length)}</p>
                  <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-2 text-sm text-muted-foreground">
                    <dt>مجدولة</dt><dd>{number.format(report.sessionsCount.scheduled)}</dd>
                    <dt>مكتملة</dt><dd>{number.format(report.sessionsCount.completed)}</dd>
                    <dt>ملغاة</dt><dd>{number.format(report.sessionsCount.cancelled)}</dd>
                  </dl>
                </section>
                <section className="mahdar-paper rounded-xl border bg-card p-4">
                  <h2 className="font-bold">المهام المستحقة</h2>
                  <p className="mt-1 text-2xl font-bold tabular-nums">{number.format(report.tasks.length)}</p>
                  <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-2 text-sm text-muted-foreground">
                    <dt>معلّقة</dt><dd>{number.format(report.tasksCount.pending)}</dd>
                    <dt>قيد العمل</dt><dd>{number.format(report.tasksCount["in-progress"])}</dd>
                    <dt>مكتملة حالياً</dt><dd>{number.format(report.tasksCount.completed)}</dd>
                  </dl>
                </section>
                <section className="mahdar-paper rounded-xl border bg-card p-4">
                  <h2 className="font-bold">الدفعات المسجّلة</h2>
                  {isPending ? <p className="mt-3 text-sm text-muted-foreground" role="status">جارٍ جلب الدفعات…</p>
                    : current?.error ? <div className="mt-3 text-sm"><p role="status">تعذّر تحميل الدفعات؛ لن تُحتسب كصفر.</p>
                        <Button variant="link" onClick={() => setReload(value => value + 1)}>إعادة المحاولة</Button></div>
                    : !report.collections ? <p className="mt-3 text-sm text-muted-foreground">بيانات الدفعات غير متاحة لهذه الفترة.</p>
                    : !report.collections.length ? <p className="mt-3 text-sm text-muted-foreground">لا توجد دفعات مسجّلة لهذه الفترة.</p>
                    : <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-2 gap-y-2 text-sm">{report.collections.map(item =>
                        <div className="contents" key={item.currency}><dt><span>{CURRENCY_LABELS[item.currency]}</span> · {number.format(item.count)} دفعة</dt>
                          <dd className="font-semibold tabular-nums"><bdi>{formatReportAmount(item.amountMinor, item.currency)} {CURRENCY_SYMBOLS[item.currency]}</bdi></dd></div>)}</dl>}
                </section>
              </div>
              <section className="mahdar-paper grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-[1fr_auto] sm:items-center">
                <div>
                  <h2 className="font-bold">نسخة Word</h2>
                  <label className="mt-2 flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={withTitles} onChange={event => setWithTitles(event.target.checked)} />
                    تضمين عناوين الجلسات والمهام</label>
                  <p className="text-xs leading-6 text-muted-foreground">التقرير موجز بالأرقام افتراضياً. لا يتضمّن أسماء الموكّلين أو ملاحظات القضايا. قد تحمل العناوين معلومات حسّاسة إذا أضفتها بنفسك.</p>
                  {downloadError && <p className="text-sm text-destructive" role="alert">تعذّر تنزيل الملف. جرّب من متصفح الجهاز.</p>}
                </div>
                <Button type="button" disabled={isPending} onClick={download}><Download aria-hidden size={16} /> تنزيل Word</Button>
              </section>
              <p className="px-1 text-xs leading-6 text-muted-foreground">حالة المهام الحالية، مجمّعة بحسب الاستحقاق. الدفعات بحسب تاريخ قبضها، دون جمع العملات المختلفة.</p>
            </>}
            <section className="mahdar-paper space-y-3 rounded-xl border bg-card p-4">
              <h2 className="font-bold">كشف الأتعاب الكامل</h2>
              <p className="text-sm text-muted-foreground">جميع القضايا حسب سجل الأتعاب والدفعات الفعلي، مع عمود العملة. لا يجمع العملات ولا المبالغ القديمة بلا عملة. يحتوي أسماء الموكلين؛ احفظه بأمان.</p>
              {feeError && <p role="alert" className="text-destructive">تعذر تحميل الكشف الكامل؛ لم يُنزّل كشف ناقص.</p>}
              <Button variant="outline" disabled={!cases.length || feeBusy} onClick={async () => {
                if (feeBusy) return
                setFeeBusy(true); setFeeError(false)
                try {
                  const rows = await readFinanceRows(cases)
                  const url = URL.createObjectURL(new Blob([feesCsv(rows)], { type: "text/csv;charset=utf-8" }))
                  const link = Object.assign(document.createElement("a"), { href: url, download: "Mahdar-fees.csv" })
                  document.body.appendChild(link)
                  try { link.click() } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 15_000) }
                } catch { setFeeError(true) } finally { setFeeBusy(false) }
              }}>{feeBusy ? "جارٍ جلب سجل الأتعاب…" : "تنزيل كشف الأتعاب (CSV)"}</Button>
            </section>
        </main>
        </div>
      </div>
    </div>
  )
}
