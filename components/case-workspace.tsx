"use client"

import { latinDigits } from "@/lib/display-numbers"
import { useEffect, useState } from "react"
import { CalendarDays, Clock3, Files, FolderOpen, ReceiptText, ListChecks, NotebookPen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CaseTasks, CaseSessionForm, CaseNotes } from "@/components/case-quick"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CaseAttachments } from "@/components/case-attachments"
import { CasePayments } from "@/components/case-payments"
import { readCaseBilling } from "@/lib/case-workspace"
import { caseTimeline, exactCaseAppointments } from "@/lib/case-timeline"
import { deadlineDate, officeDate } from "@/lib/deadlines"
import { parseCalendarDate } from "@/lib/calendar-date"
import type { CaseAttachment } from "@/lib/case-attachments"
import type { Appointment, Case, CaseDecision, LawyerProfile, Task } from "@/lib/types"
import type { Billing, Payment } from "@/lib/case-money"

export type CaseTab = "overview" | "timeline" | "files" | "payments" | "tasks" | "notes"
const panel = "mt-2 min-w-0 data-[state=inactive]:hidden"
function showDate(date: string) { return parseCalendarDate(date).toLocaleDateString("ar-SY-u-nu-latn", { dateStyle: "medium" }) }

export function CaseWorkspace({ record, cases, appointments, tasks, profile, initialTab, onAddDecision }: {
  record: Case; cases: Case[]; appointments: Appointment[]; tasks: Task[]
  profile: LawyerProfile | null; initialTab: CaseTab; onAddDecision: (decision: CaseDecision) => Promise<boolean>
}) {
  const [files, setFiles] = useState<CaseAttachment[] | null>(null)
  const [ledger, setLedger] = useState<{ billing: Billing | null; payments: Payment[] } | null>(null)
  const [billingError, setBillingError] = useState("")
  const [request, setRequest] = useState(0)
  const [decision, setDecision] = useState({ date: officeDate(), title: "", notes: "" })
  const [decisionBusy, setDecisionBusy] = useState(false)
  const [decisionMsg, setDecisionMsg] = useState("")
  async function saveDecision(event: React.FormEvent) {
    event.preventDefault()
    if (decisionBusy || !decision.title.trim() || !deadlineDate({ start: decision.date, days: 1, includeStart: true })) return
    setDecisionBusy(true)
    try {
      const ok = await onAddDecision({ id: crypto.randomUUID(), date: decision.date, title: decision.title.trim(), notes: decision.notes.trim() })
      setDecisionMsg(ok ? "أُضيف القرار إلى الخط الزمني." : "تعذّر حفظ القرار.")
      if (ok) setDecision({ date: officeDate(), title: "", notes: "" })
    } finally { setDecisionBusy(false) }
  }
  useEffect(() => {
    let active = true
    setBillingError("")
    readCaseBilling(record.id).then((value) => { if (active) setLedger(value) })
      .catch((failure) => { if (active) setBillingError(failure instanceof Error ? failure.message : "تعذّر تحميل سجل الدفعات.") })
    return () => { active = false }
  }, [record.id,request])

  const timeline = caseTimeline(record,cases,appointments,tasks,files ?? [],ledger?.payments ?? [])
  const linked = exactCaseAppointments(record,cases,appointments)
  const next = [...linked].filter((e) => e.status === "scheduled" && e.date >= officeDate()).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))[0]
  return <article className="min-w-0">
      <header className="mb-4 border-b-2 border-primary pb-4">
        <p className="text-sm text-muted-foreground">ملف القضية <bdi>{latinDigits(record.caseNumber)}</bdi></p>
        <h1 className="break-words text-2xl font-bold">{record.name}</h1>
        <p className="break-words text-sm">الموكل: {record.clientName}، المحكمة: {record.court}</p>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><Badge variant="secondary">{record.status}</Badge>
          {next ? <span>الإجراء القادم: {next.title}، {showDate(next.date)} <bdi>{next.time}</bdi></span> : <span className="text-muted-foreground">لا يوجد موعد قادم مرتبط</span>}</p>
      </header>
      <Tabs defaultValue={initialTab} dir="rtl" activationMode="manual">
        <TabsList aria-label="أقسام ملف القضية" className="grid h-auto w-full grid-cols-2 sm:grid-cols-6">
          <TabsTrigger value="overview" className="min-h-11"><FolderOpen aria-hidden /> نظرة عامة</TabsTrigger>
          <TabsTrigger value="timeline" className="min-h-11"><Clock3 aria-hidden /> الجلسات</TabsTrigger>
          <TabsTrigger value="tasks" className="min-h-11"><ListChecks aria-hidden /> المهام والمهل</TabsTrigger>
          <TabsTrigger value="files" className="min-h-11"><Files aria-hidden /> المستندات</TabsTrigger>
          <TabsTrigger value="payments" className="min-h-11"><ReceiptText aria-hidden /> الأتعاب</TabsTrigger>
          <TabsTrigger value="notes" className="min-h-11"><NotebookPen aria-hidden /> الملاحظات</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className={panel}>
          <div className="grid gap-3 sm:grid-cols-3">
            <section className="rounded-lg border p-3"><h3 className="text-xs text-muted-foreground">الحالة</h3><Badge variant="secondary">{record.status}</Badge></section>
            <section className="rounded-lg border p-3"><h3 className="text-xs text-muted-foreground">نوع القضية</h3><p className="text-sm font-bold">{record.type}</p></section>
            <section className="rounded-lg border p-3"><h3 className="text-xs text-muted-foreground">الجلسة المحددة في الملف</h3><p className="text-sm font-bold">{record.nextSessionDate ? showDate(record.nextSessionDate) : "غير محددة"} <bdi>{record.nextSessionTime}</bdi></p></section>
          </div>
          <section className="mt-4 rounded-lg border p-3">
            <h3 className="mb-1 flex items-center gap-2 font-semibold"><CalendarDays className="size-4 text-primary" aria-hidden /> مواعيد الأجندة</h3>
            {linked.length ? <ul className="divide-y">
              {[...linked].sort((a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)).map((event) => <li className="flex flex-wrap justify-between gap-1 py-2 text-sm" key={event.id}>
                <span className="break-words">{event.title}</span><span className="text-muted-foreground">{showDate(event.date)} <bdi>{latinDigits(event.time ?? "")}</bdi></span>
              </li>)}
            </ul> : <p className="text-sm text-muted-foreground">لا توجد مواعيد مرتبطة بشكل مؤكّد. اربط الموعد بالقضية أو استخدم رقم القضية ذاته مع الموكّل نفسه.</p>}
          </section>
          {record.notes && <section className="mt-4 rounded-lg border p-3"><h3 className="font-semibold">ملاحظات الملف</h3><p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{record.notes}</p></section>}
        </TabsContent>
        <TabsContent value="timeline" className={panel}>
          <CaseSessionForm record={record} />
          <details className="mb-4 rounded-lg border p-3">
            <summary className="cursor-pointer font-semibold">تسجيل قرار</summary>
            <form onSubmit={saveDecision} className="mt-3 space-y-3">
              <label className="grid gap-1 text-sm">تاريخ القرار<input className="min-h-11 rounded border bg-background px-2" required type="date" lang="en-US" value={decision.date} onChange={e => setDecision({ ...decision, date: e.target.value })} /></label>
              <label className="grid gap-1 text-sm">عنوان القرار<input className="min-h-11 rounded border bg-background px-2" required maxLength={150} value={decision.title} onChange={e => setDecision({ ...decision, title: e.target.value })} /></label>
              <label className="grid gap-1 text-sm">ملاحظات القرار<textarea className="min-h-20 rounded border bg-background p-2" maxLength={2000} value={decision.notes} onChange={e => setDecision({ ...decision, notes: e.target.value })} /></label>
              <Button type="submit" disabled={decisionBusy}>حفظ القرار</Button>
              <p className="text-sm" role="status">{decisionMsg}</p>
            </form>
          </details>
          <p className="mb-3 text-xs text-muted-foreground">يستند إلى السجلات الحالية، وليس سجل تدقيق للتعديلات.</p>
          {(files === null || ledger === null) && <p className="mb-2 text-sm text-muted-foreground">قد لا تظهر المرفقات أو الدفعات حتى يكتمل تحميلها.</p>}
          {timeline.length ? <ol className="space-y-2 border-s-2 border-primary/25 ps-3">
            {timeline.map((event) => <li key={event.id} className="flex flex-wrap items-start justify-between gap-1 rounded-lg border border-border p-3">
              <div className="min-w-0"><span className="text-xs text-muted-foreground">{event.kind}</span><p className="break-all font-semibold">{event.title}</p>
                {event.description && <p className="break-words text-xs text-muted-foreground">{event.kind === "قضية" ? latinDigits(event.description) : event.description}</p>}</div>
              <time className="text-xs text-muted-foreground" dateTime={event.date}>{showDate(event.date)}</time>
            </li>)}
          </ol> : <p className="text-sm text-muted-foreground">لا توجد أحداث مؤرخة بعد.</p>}
        </TabsContent>
        <TabsContent value="files" forceMount className={panel}><CaseAttachments caseId={record.id} onChanged={setFiles} /></TabsContent>
        <TabsContent value="payments" forceMount className={panel}>
          {billingError ? <div role="alert" className="grid gap-2 rounded-lg border p-3 text-sm">{billingError}
            <Button className="justify-self-start" variant="outline" type="button" onClick={() => setRequest((v) => v+1)}>إعادة التحميل</Button></div> :
           ledger ? <CasePayments record={record} profile={profile} data={ledger} onChange={setLedger} /> :
            <p role="status" className="text-sm text-muted-foreground">تحميل سجل الدفعات…</p>}
        </TabsContent>
        <TabsContent value="tasks" className={panel}><CaseTasks record={record} /></TabsContent>
        <TabsContent value="notes" forceMount className={panel}><CaseNotes record={record} /></TabsContent>
      </Tabs>
  </article>
}
