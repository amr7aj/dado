"use client"

import { addCalendarDays, dateKey, parseCalendarDate } from "@/lib/calendar-date"
import { agendaWeek, groupAgenda } from "@/lib/agenda-view"
import type { Appointment } from "@/lib/types"
import { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { CalendarView } from "@/components/calendar-view"
import { AppointmentForm } from "@/components/appointment-form"
import { AppointmentList } from "@/components/appointment-list"
import { useAppointments } from "@/lib/appointments-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react"

const shortDate = new Intl.DateTimeFormat("ar-SY", { day: "numeric", month: "short" })
const fullDate = new Intl.DateTimeFormat("ar-SY", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
const dateFilters: ReadonlyArray<{value: Appointment["status"] | "all"; label: string}> = [
  {value: "all", label: "كل الحالات"}, {value: "scheduled", label: "مجدولة"},
  {value: "completed", label: "مكتملة"}, {value: "cancelled", label: "ملغاة"},
]

export default function AgendaPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const { appointments, cloudSources } = useAppointments()
  const [selectedDate, setSelectedDate] = useState(dateKey)
  const [view, setView] = useState<"day" | "week">("day")
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<Appointment["status"] | "all">("all")
  const [formDate, setFormDate] = useState<string>()
  const groups = useMemo(() => groupAgenda(appointments, query, status), [appointments, query, status])
  const today = dateKey()
  const dates = view === "day" ? [selectedDate] : agendaWeek(selectedDate)
  const visibleCount = dates.reduce((total, date) => total + (groups.get(date)?.length ?? 0), 0)
  const loadingRows = cloudSources.some((source) => source.loading)
  const hasFilters = !!query.trim() || status !== "all"

  useEffect(() => {
    if (!isLoading && !user) router.replace("/")
  }, [user, isLoading, router])

  if (isLoading || !user) return <p role="status" className="p-6">جارٍ التحميل…</p>

  function move(direction: number) {
    setSelectedDate((current) => dateKey(addCalendarDays(parseCalendarDate(current), direction * (view === "week" ? 7 : 1))))
  }

  return (
    <div className="flex min-h-screen">
      <DashboardBackground />
      <DashboardSidebar />
      <div className="min-w-0 flex-1">
        <DashboardHeader />
        <main className="mx-auto max-w-7xl space-y-5 p-4 md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">إدارة المكتب</p>
              <h1 className="text-3xl font-semibold text-primary">الأجندة</h1>
              <p className="text-sm text-muted-foreground">نظّم الجلسات والاستشارات وتابع مواعيدك من مكان واحد.</p>
            </div>
            <Button className="gap-2" onClick={() => setFormDate(selectedDate)}><Plus size={18} /> موعد جديد</Button>
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(17rem,0.8fr)_minmax(0,1.8fr)]">
            <CalendarView selectedDate={selectedDate} onDateSelect={setSelectedDate} />

            <section aria-label="قائمة المواعيد" className="min-w-0 space-y-4">
              <div className="space-y-3 rounded-xl border bg-card p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" aria-label="الفترة السابقة" onClick={() => move(-1)}><ChevronRight size={17} /></Button>
                    <Button size="sm" variant="outline" onClick={() => setSelectedDate(today)}>اليوم</Button>
                    <Button size="icon" variant="ghost" aria-label="الفترة التالية" onClick={() => move(1)}><ChevronLeft size={17} /></Button>
                  </div>
                  <div role="group" aria-label="طريقة عرض الأجندة" className="flex rounded-lg border p-1">
                    <Button size="sm" variant={view === "day" ? "default" : "ghost"} aria-pressed={view === "day"} onClick={() => setView("day")}>يوم</Button>
                    <Button size="sm" variant={view === "week" ? "default" : "ghost"} aria-pressed={view === "week"} onClick={() => setView("week")}>أسبوع</Button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8.5rem]">
                  <div className="relative min-w-0">
                    <Search aria-hidden="true" size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input className="ps-9" aria-label="بحث في المواعيد" placeholder="ابحث بالموكّل أو رقم القضية" value={query} onChange={(event) => setQuery(event.target.value)} />
                  </div>
                  <select value={status} aria-label="حالة الموعد" className="h-9 w-full rounded-md border bg-background px-2 text-sm" onChange={(event) => setStatus(event.target.value as typeof status)}>
                    {dateFilters.map((filter) => <option key={filter.value} value={filter.value}>{filter.label}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-primary">
                  {view === "day" ? fullDate.format(parseCalendarDate(selectedDate)) : `من ${shortDate.format(parseCalendarDate(dates[0]))} إلى ${shortDate.format(parseCalendarDate(dates[6]))}`}
                </h2>
                {!loadingRows && <p aria-live="polite" className="text-sm text-muted-foreground">عدد المواعيد: {visibleCount}</p>}
              </div>

              {loadingRows ? <p role="status" className="rounded-xl border bg-card p-5 text-muted-foreground">جارٍ استرجاع المواعيد…</p>
                : visibleCount === 0 ? <div className="rounded-xl border border-dashed bg-card p-6 text-center">
                  <CalendarDays aria-hidden="true" className="mx-auto mb-2 text-muted-foreground" />
                  <p className="font-medium">{hasFilters ? "ما في مواعيد بتطابق البحث" : "ما في مواعيد مجدولة بهالفترة"}</p>
                  <Button variant="link" onClick={() => hasFilters ? (setQuery(""), setStatus("all")) : setFormDate(selectedDate)}>{hasFilters ? "مسح التصفية" : "إضافة موعد"}</Button>
                </div> : dates.filter((date) => groups.has(date)).map((date) => (
                  <section key={date} aria-label={fullDate.format(parseCalendarDate(date))} className="space-y-2">
                    {view === "week" && <h3 className="font-medium text-primary">{fullDate.format(parseCalendarDate(date))}</h3>}
                    <AppointmentList appointments={groups.get(date) ?? []} selectedDate={date} />
                  </section>
                ))}
            </section>
          </div>
        </main>
      </div>
      {formDate && <AppointmentForm open onOpenChange={(open) => { if (!open) setFormDate(undefined) }} selectedDate={formDate} />}
    </div>
  )
}
