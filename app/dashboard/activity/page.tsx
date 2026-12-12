"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Archive, History } from "lucide-react"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { OfficePageHero } from "@/components/office-page-hero"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/lib/auth-context"
import { getSupabase } from "@/lib/supabase"

const entityLabels = {
  client: "موكّل", appointment: "موعد", case: "قضية", task: "مهمة",
  profile: "ملف المكتب", attachment: "بيانات مرفق", billing: "أتعاب", payment: "دفعة",
} as const
const actionLabels = { insert: "إضافة", update: "تعديل", delete: "حذف" } as const
type Activity = { id: number; entity: keyof typeof entityLabels; action: keyof typeof actionLabels; occurred_at: string }
const pageSize = 25
const dateTime = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { dateStyle: "medium", timeStyle: "short" })

export default function ActivityPage() {
  const { user } = useAuth()
  if (!user) return <p role="status" className="p-6">جارٍ تحميل السجل…</p>
  // Never reuse another account’s rendered data or in-flight requests.
  return <WorkspaceActivity key={user.id} ownerId={user.id} />
}

function WorkspaceActivity({ ownerId }: { ownerId: string }) {
  const [rows, setRows] = useState<Activity[]>([])
  const [cursor, setCursor] = useState<number>()
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [readError, setReadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [backupStatus, setBackupStatus] = useState<"idle" | "running" | "saved" | "error">("idle")
  const [understood, setUnderstood] = useState(false)
  const backupRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const db = getSupabase()
        if (!db) throw new Error()
        let query = db.from("mahdar_workspace_activity")
          .select("id,entity,action,occurred_at").eq("user_id", ownerId)
          .order("id", { ascending: false }).limit(pageSize + 1)
        if (cursor !== undefined) query = query.lt("id", cursor)
        const { data, error } = await query.abortSignal(controller.signal)
        if (controller.signal.aborted) return
        if (error || !data) throw new Error()
        setRows(data.slice(0, pageSize) as Activity[])
        setHasMore(data.length > pageSize)
      } catch {
        if (!controller.signal.aborted) setReadError(true)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })()
    return () => controller.abort()
  }, [cursor, ownerId, retry])

  useEffect(() => () => backupRequest.current?.abort(), [])

  function showPage(nextCursor?: number) {
    setLoading(true)
    setReadError(false)
    setRows([])
    setHasMore(false)
    if (cursor === nextCursor) setRetry((previous) => previous + 1)
    else setCursor(nextCursor)
  }

  async function exportBackup() {
    if (!understood || backupRequest.current) return
    const controller = backupRequest.current = new AbortController()
    setBackupStatus("running")
    try {
      const db = getSupabase()
      if (!db) throw new Error()
      const { data, error } = await db.rpc("mahdar_export_workspace").abortSignal(controller.signal)
      if (controller.signal.aborted) return
      if (error || !data || data.format !== "mahdar-workspace-v1") throw new Error()
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }))
      const link = document.createElement("a")
      link.href = url
      link.download = `mahdar-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.append(link)
      try { link.click() } finally {
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
      }
      setBackupStatus("saved")
      setUnderstood(false)
    } catch {
      if (!controller.signal.aborted) setBackupStatus("error")
    } finally {
      if (backupRequest.current === controller) backupRequest.current = null
    }
  }

  return (
    <div className="flex min-h-screen">
      <DashboardBackground />
      <DashboardSidebar />
      <div className="min-w-0 flex-1">
        <DashboardHeader />
        <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
          <OfficePageHero title="النشاط والنسخ الاحتياطي" eyebrow="مساحة المكتب" description="راجع تغييرات حسابك أو نزّل نسخة من بياناته." icon={History} tone="jade" />
          <Button variant="outline" asChild><Link href="/dashboard/settings">العودة إلى الإعدادات</Link></Button>
          <Card>
            <CardHeader>
              <CardTitle>سجل النشاط</CardTitle>
              <CardDescription>يعرض التغييرات التي ينجزها حسابك بعد تفعيل السجل، من دون أسماء الموكلين أو تفاصيل السجلات.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? <p role="status">جارٍ تحميل النشاط…</p> : readError ? (
                <div className="space-y-2"><p role="alert">ما قدرنا نحمّل سجل النشاط.</p><Button variant="outline" onClick={() => showPage(cursor)}>إعادة المحاولة</Button></div>
              ) : rows.length ? (
                <ul role="list" className="divide-y rounded-lg border">
                  {rows.map((event) => (
                    <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                      <span>{actionLabels[event.action]}: {entityLabels[event.entity]}</span>
                      <time className="text-muted-foreground" dateTime={event.occurred_at}>{dateTime.format(new Date(event.occurred_at))}</time>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-muted-foreground">لا يوجد نشاط مسجّل هنا حتى الآن.</p>}
              <div className="flex flex-wrap gap-2">
                {cursor !== undefined && <Button variant="outline" disabled={loading} onClick={() => showPage()}>أحدث النشاطات</Button>}
                {!loading && hasMore && rows.length > 0 && <Button variant="outline" onClick={() => showPage(rows[rows.length - 1].id)}>نشاطات أقدم</Button>}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Archive size={19} /> نسخة احتياطية للبيانات</CardTitle>
              <CardDescription>تنزّل ملف JSON يضم سجلات حسابك والأتعاب والدفعات وسجل النشاط. يتضمن بيانات المرفقات فقط، وليس ملفات PDF أو الصور المرفقة. ما في استيراد تلقائي من هالصفحة.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm">الملف غير مشفّر وقد يحتوي معلومات خاصة بالموكلين والقضايا. احفظه بمكان آمن، ولا ترسله لبريد أو جهاز مشترك.</p>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-primary" checked={understood} disabled={backupStatus === "running"} onChange={(event) => setUnderstood(event.target.checked)} /> فهمت أن النسخة تحتوي بيانات خاصة</label>
              <Button disabled={!understood || backupStatus === "running"} onClick={exportBackup}>{backupStatus === "running" ? "جارٍ تجهيز النسخة…" : "تنزيل نسخة JSON"}</Button>
              {backupStatus === "saved" && <p role="status" className="text-sm">طُلب تنزيل النسخة. راجع مجلد التنزيلات.</p>}
              {backupStatus === "error" && <p role="alert" className="text-sm">ما قدرنا نجهّز النسخة. لم يُنزّل أي ملف. جرّب مرة تانية.</p>}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}
