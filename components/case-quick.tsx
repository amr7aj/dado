"use client"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/data-context"
import { useAppointments } from "@/lib/appointments-context"
import { caseTasks } from "@/lib/case-tasks"
import { officeDate } from "@/lib/deadlines"
import type { Case } from "@/lib/types"

const field = "min-h-11 w-full rounded-md border border-input bg-card px-3 text-sm"
const failed = "تعذّر الحفظ. تحقق من الاتصال وحاول مجدداً."

export function CaseTasks({ record }: { record: Case }) {
  const { tasks, addTask, updateTask } = useData()
  const [title, setTitle] = useState("")
  const [due, setDue] = useState(officeDate())
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  const rows = caseTasks(tasks, record.id)
  async function run(work: () => Promise<boolean>, done: string) {
    setBusy(true)
    try { const ok = await work(); setMsg(ok ? done : failed); return ok }
    catch { setMsg(failed); return false }
    finally { setBusy(false) }
  }
  return <div className="space-y-3">
    <form className="grid gap-2 sm:grid-cols-[1fr_auto_auto]" onSubmit={async (e) => {
      e.preventDefault()
      if (busy || !title.trim()) return
      if (await run(() => addTask({ title: title.trim(), dueDate: due, caseId: record.id, caseName: record.name, priority: "medium", status: "pending" }), "أُضيفت المهمة.")) setTitle("")
    }}>
      <input aria-label="عنوان المهمة" placeholder="مهمة جديدة" required className={field} value={title} onChange={(e) => setTitle(e.target.value)} />
      <input aria-label="تاريخ الاستحقاق" type="date" required className={field} value={due} onChange={(e) => setDue(e.target.value)} />
      <Button type="submit" className="min-h-11" disabled={busy}>إضافة مهمة</Button>
    </form>
    <p role="status" className="text-sm">{msg}</p>
    {rows.length ? <ul className="divide-y border-y">{rows.map((t) => <li key={t.id} className="flex items-center gap-3 py-2 text-sm">
      <input type="checkbox" className="size-5" aria-label={`إنجاز ${t.title}`} disabled={busy} checked={t.status === "completed"}
        onChange={(e) => run(() => updateTask(t.id, { status: e.target.checked ? "completed" : "pending" }), "حُدّثت المهمة.")} />
      <span className="min-w-0 flex-1 break-words">{t.title}{t.legalDeadline ? " (مهلة)" : ""}</span>
      <time className={t.status !== "completed" && t.dueDate < officeDate() ? "text-destructive" : "text-muted-foreground"}>{t.dueDate}</time>
    </li>)}</ul> : <p className="text-sm text-muted-foreground">لا توجد مهام أو مهل لهذه القضية. أضف أول مهمة من الحقل أعلاه.</p>}
  </div>
}

export function CaseSessionForm({ record }: { record: Case }) {
  const { addAppointment } = useAppointments()
  const [form, setForm] = useState({ title: "جلسة", date: officeDate(), time: "09:00" })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  return <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]" onSubmit={async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      const ok = await addAppointment({ ...form, caseId: record.id, caseNumber: record.caseNumber, clientId: record.clientId, clientName: record.clientName, location: record.court, type: "court-session", status: "scheduled" })
      setMsg(ok ? "أُضيفت الجلسة إلى الأجندة." : failed)
    } catch { setMsg(failed) } finally { setBusy(false) }
  }}>
    <input aria-label="عنوان الجلسة" required className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
    <input aria-label="تاريخ الجلسة" type="date" required className={field} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
    <input aria-label="وقت الجلسة" type="time" required className={field} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
    <Button type="submit" className="min-h-11" disabled={busy}>إضافة جلسة</Button>
    <p role="status" className="text-sm sm:col-span-4">{msg}</p>
  </form>
}

export function CaseNotes({ record }: { record: Case }) {
  const { updateCase } = useData()
  const [text, setText] = useState(record.notes ?? "")
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState("")
  const dirty = text !== (record.notes ?? "")
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }
    const guardLink = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return
      const destination = new URL(link.href, window.location.href)
      if (destination.origin === window.location.origin && destination.href !== window.location.href &&
        !window.confirm("هناك ملاحظات غير محفوظة. هل تريد مغادرة الملف دون حفظها؟")) {
        e.preventDefault(); e.stopPropagation()
      }
    }
    window.addEventListener("beforeunload", warn)
    document.addEventListener("click", guardLink, true)
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", guardLink, true) }
  }, [dirty])
  return <div className="space-y-2">
    <textarea aria-label="ملاحظات القضية" className={`${field} min-h-48 py-2`} value={text} onChange={(e) => setText(e.target.value)} />
    <Button className="min-h-11" disabled={busy || !dirty} onClick={async () => {
      setBusy(true)
      try { setMsg((await updateCase(record.id, { notes: text })) ? "حُفظت الملاحظات." : failed) }
      catch { setMsg(failed) } finally { setBusy(false) }
    }}>حفظ الملاحظات</Button>
    <p role="status" className="text-sm">{dirty ? "تعديلات غير محفوظة" : msg}</p>
  </div>
}
