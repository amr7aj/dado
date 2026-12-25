"use client"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { CaseWorkspace, type CaseTab } from "@/components/case-workspace"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { useData } from "@/lib/data-context"
import { useAppointments } from "@/lib/appointments-context"

export default function CaseFilePage() {
  const { id } = useParams<{ id: string }>()
  const requested = useSearchParams().get("tab") ?? "overview"
  const tab = (["overview","timeline","files","payments","tasks","notes"].includes(requested) ? requested : "overview") as CaseTab
  const { cases, tasks, profile, updateCase } = useData()
  const { appointments } = useAppointments()
  const record = cases.find((row) => row.id === id)
  return <div className="flex min-h-screen">
    <DashboardSidebar />
    <div className="flex min-w-0 flex-1 flex-col">
      <DashboardHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 p-4 pb-24 md:p-8">
        <Link href="/dashboard/cases" className="mb-4 inline-block text-sm underline">العودة إلى سجل القضايا</Link>
        {record ? <CaseWorkspace key={record.id + ":" + tab} record={record} cases={cases} appointments={appointments} tasks={tasks} profile={profile} initialTab={tab}
          onAddDecision={(entry) => updateCase(record.id, { decisions: [...(record.decisions ?? []), entry] })} />
          : <p role="status" className="text-sm text-muted-foreground">لم يظهر هذا الملف. قد يكون قيد التحميل، أو محذوفاً، أو خارج صلاحيات حسابك.</p>}
      </main>
    </div>
  </div>
}
