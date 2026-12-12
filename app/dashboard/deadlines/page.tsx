"use client"

import { useEffect, useState } from "react"
import { AlarmClock, CalendarClock, ChevronLeft, Scale } from "lucide-react"
import Link from "next/link"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { OfficePageHero } from "@/components/office-page-hero"
import { Button } from "@/components/ui/button"
import { deadlineDate, deadlineLabel, deadlineRemaining, officeDate } from "@/lib/deadlines"
import { useData } from "@/lib/data-context"

const input = "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-foreground"
export default function DeadlinesPage() {
  const { cases, tasks, addTask, updateTask } = useData()
  const [start, setStart] = useState("")
  const [length, setLength] = useState("")
  const [includeStart, setIncludeStart] = useState(false)
  const [reference, setReference] = useState("")
  const [title, setTitle] = useState("")
  const [caseId, setCaseId] = useState("")
  const [notice, setNotice] = useState("3")
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [today, setToday] = useState(() => officeDate())
  useEffect(() => {
    const sync = () => setToday(officeDate())
    const timer = window.setInterval(sync, 30_000)
    window.addEventListener("focus", sync)
    const draft = new URLSearchParams(location.hash.slice(1))
    const candidate = { start: draft.get("start") ?? "", days: Number(draft.get("days")), includeStart: draft.get("include") === "1" }
    if (deadlineDate(candidate)) {
      setStart(candidate.start)
      setLength(String(candidate.days))
      setIncludeStart(candidate.includeStart)
      setMessage("تم فتح الحساب الذي حضّرته بدون إنترنت. راجع القاعدة قبل الحفظ.")
      history.replaceState(null, "", location.pathname + location.search)
    }
    return () => { window.clearInterval(timer); window.removeEventListener("focus", sync) }
  }, [])

  const rule = { start, days: Number(length), includeStart }
  const due = deadlineDate(rule)
  const noticeDays = Number(notice)
  const selectedCase = cases.find(item => item.id === caseId)
  const saved = tasks.filter(task => task.legalDeadline).sort((a,b) => a.dueDate.localeCompare(b.dueDate))
  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!due || saving || !title.trim() || !reference.trim() || !Number.isInteger(noticeDays) || noticeDays < 0 || noticeDays > 365) return
    setSaving(true)
    setMessage("")
    try {
      const ok = await addTask({ title: title.trim(), dueDate: due, legalDeadline: { ...rule, reference: reference.trim(), noticeDays }, priority: "high", status: "pending", ...(selectedCase ? { caseId: selectedCase.id, caseName: selectedCase.name } : {}) })
      if (ok) { setTitle(""); setMessage("حُفظت المهلة في سجلات المكتب."); }
      else setMessage("تعذّر حفظ المهلة. جرّب مجدداً عند عودة الاتصال.")
    } finally { setSaving(false) }
  }
  return <div className="min-h-screen">
    <DashboardBackground />
    <div className="flex min-h-screen">
    <DashboardSidebar />
    <div className="min-w-0 flex-1">
    <DashboardHeader />
    <main className="mx-auto max-w-7xl space-y-6 p-4 pb-32 sm:p-8">
      <OfficePageHero title="حاسبة المهل" eyebrow="متابعة المواعيد الإجرائية" description="احسب على أساس القاعدة التي تحقّقت منها واحفظ المهلة مع القضية." icon={Scale} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <form onSubmit={save} className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-7">
          <h2 className="flex items-center gap-2 text-xl font-bold"><CalendarClock strokeWidth={1.5} className="size-5 text-primary" /> احتساب مهلة</h2>
          <p className="rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground">الحساب بالأيام التقويمية فقط. لا يحدّد مدة الطعن من نوع القرار، ولا يستبعد العطل أو يعدّل تاريخ المباشرة. راجع القاعدة وتاريخ التبليغ أو القرار قبل الاعتماد.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">تاريخ بدء احتساب المهلة<input type="date" lang="en-US" min="1900-01-01" max="9999-12-31" required className={input} value={start} onChange={e => setStart(e.target.value)} /></label>
            <label className="grid gap-1 text-sm">مدة المهلة بالأيام<input type="number" lang="en-US" inputMode="numeric" min="1" max="3650" required className={input} value={length} onChange={e => setLength(e.target.value)} /></label>
          </div>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={includeStart} onChange={e => setIncludeStart(e.target.checked)} /> احتسب تاريخ البدء كأول يوم</label>
          {due && <output aria-live="polite" className="block rounded-lg border border-border bg-muted/40 p-4"><span className="text-sm">آخر يوم حسب المدخلات</span><strong dir="ltr" className="mt-1 block w-fit text-2xl tabular-nums">{due}</strong><span className="text-sm">{deadlineLabel(deadlineRemaining(today, due))}</span></output>}
          <label className="grid gap-1 text-sm">عنوان المهلة<input value={title} required maxLength={150} className={input} onChange={e => setTitle(e.target.value)} placeholder="مثال: طعن في القرار" /></label>
          <label className="grid gap-1 text-sm">مرجع القاعدة أو مصدرها<input value={reference} required maxLength={250} className={input} onChange={e => setReference(e.target.value)} placeholder="اسم النص والمادة أو المرجع المعتمد" /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">ربط بقضية (اختياري)<select className={input} value={caseId} onChange={e => setCaseId(e.target.value)}><option value="">من دون قضية</option>{cases.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
            <label className="grid gap-1 text-sm">التنبيه داخل التطبيق قبل (بالأيام)<input value={notice} required type="number" lang="en-US" min="0" max="365" className={input} onChange={e => setNotice(e.target.value)} /></label>
          </div>
          <Button type="submit" disabled={!due || saving}>{saving ? "جارٍ الحفظ…" : "حفظ المهلة والتنبيه"}</Button>
          <p role="status" className="text-sm">{message}</p>
          <a className="inline-flex min-h-11 items-center text-sm text-primary underline" href="/mahdar-offline.html">فتح الدفتر بدون اتصال</a>
        </form>
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-7">
          <h2 className="flex items-center gap-2 text-xl font-bold"><AlarmClock strokeWidth={1.5} className="size-5 text-primary" /> المهل المحفوظة</h2>
          {!saved.length && <p className="text-sm text-muted-foreground">بعد حفظ أول مهلة، يظهر تاريخها وعدّادها هون.</p>}
          {saved.map(task => {
            const remaining = deadlineRemaining(today, task.dueDate)
            const rule = task.legalDeadline!
            return <article key={task.id} className="space-y-2 rounded-lg border border-border p-3">
              <h3 className="font-bold">{task.title}</h3>
              <p className="text-sm text-muted-foreground">{task.caseName && `${task.caseName} · `}<bdi>{task.dueDate}</bdi> · {task.status === "completed" ? "تمت المتابعة" : deadlineLabel(remaining)}</p>
              <p className="break-words text-sm text-muted-foreground">{rule.reference}</p>
              {task.status !== "completed" && <button className="min-h-11 text-sm font-bold text-primary underline" onClick={async () => { if (!await updateTask(task.id, { status: "completed" })) setMessage("تعذّر تحديث المهلة.") }}>تحديد كمنجزة</button>}
            </article>
          })}
          <Link className="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline" href="/dashboard/tasks">عرض المهام <ChevronLeft className="size-4" /></Link>
        </section>
      </div>
    </main>
    </div>
    </div>
  </div>
}
