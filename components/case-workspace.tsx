"use client"

import { latinDigits } from "@/lib/display-numbers"
import { useEffect, useState } from "react"
import { CalendarDays, Clock3, Files, FolderOpen, ReceiptText, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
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

export type CaseTab = "overview" | "timeline" | "files" | "payments"
const panel = "mt-2 min-w-0 data-[state=inactive]:hidden"
function showDate(date: string) { return parseCalendarDate(date).toLocaleDateString("ar-SY-u-nu-latn", { dateStyle: "medium" }) }

export function CaseWorkspace({ record, cases, appointments, tasks, profile, initialTab, onAddDecision, onClose }: {
  record: Case; cases: Case[]; appointments: Appointment[]; tasks: Task[]
  profile: LawyerProfile | null; initialTab: CaseTab; onAddDecision: (decision: CaseDecision) => Promise<boolean>; onClose: () => void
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
  return <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
    <DialogContent dir="rtl" showCloseButton={false} className="max-h-[90dvh] w-full min-w-0 overflow-y-auto p-4 sm:max-w-4xl sm:p-6">
      <DialogHeader className="relative min-w-0 border-b pb-3 pe-12 text-start">
        <p className="text-xs font-medium text-muted-foreground">ملف القضية <bdi>{latinDigits(record.caseNumber)}</bdi></p>
        <DialogTitle className="break-words text-xl">{record.name}</DialogTitle>
        <DialogDescription className="break-words">{record.clientName} · {record.court}</DialogDescription>
        <Button type="button" variant="ghost" size="icon" className="absolute end-0 top-0 size-11" aria-label="إغلاق ملف القضية" onClick={onClose}><X aria-hidden className="size-4" /></Button>
      </DialogHeader>
      <Tabs defaultValue={initialTab} dir="rtl" activationMode="manual">
        <TabsList aria-label="أقسام ملف القضية" className="grid h-auto w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="overview" className="min-h-11"><FolderOpen aria-hidden /> الملف</TabsTrigger>
          <TabsTrigger value="timeline" className="min-h-11"><Clock3 aria-hidden /> التسلسل الزمني</TabsTrigger>
          <TabsTrigger value="files" className="min-h-11"><Files aria-hidden /> الأرشيف</TabsTrigger>
          <TabsTrigger value="payments" className="min-h-11"><ReceiptText aria-hidden /> الدفعات</TabsTrigger>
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
      </Tabs>
    </DialogContent>
  </Dialog>
}
