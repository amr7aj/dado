"use client"

import { addCalendarDays, dateKey, parseCalendarDate } from "@/lib/calendar-date"
import { agendaWeek, groupAgenda } from "@/lib/agenda-view"
import type { Appointment } from "@/lib/types"
import { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRecordFocus } from "@/lib/use-record-focus"
import { useRouter, useSearchParams } from "next/navigation"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { OfficePageHero } from "@/components/office-page-hero"
import { EmptyAgendaArt } from "@/components/empty-agenda-art"
import { CalendarView } from "@/components/calendar-view"
import { AppointmentForm } from "@/components/appointment-form"
import { AppointmentList } from "@/components/appointment-list"
import { useAppointments } from "@/lib/appointments-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react"

const shortDate = new Intl.DateTimeFormat("ar-SY", { day: "numeric", month: "short" })
const railDay = new Intl.DateTimeFormat("ar-SY", { weekday: "short" })
const railNumber = new Intl.DateTimeFormat("ar-SY", { day: "numeric" })
const fullDate = new Intl.DateTimeFormat("ar-SY", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
const dateFilters: ReadonlyArray<{value: Appointment["status"] | "all"; label: string}> = [
  {value: "all", label: "كل الحالات"}, {value: "scheduled", label: "مجدولة"},
  {value: "completed", label: "مكتملة"}, {value: "cancelled", label: "ملغاة"},
]

export default function AgendaPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const { appointments, cloudSources } = useAppointments()
  const focusId = useSearchParams().get("focus")
  const focusDate = focusId ? appointments.find((row) => row.id === focusId)?.date : undefined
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

  useEffect(() => {
    if (!focusDate) return
    setSelectedDate(focusDate)
    setQuery("")
    setStatus("all")
  }, [focusId, focusDate])
  useRecordFocus(focusId, !!focusDate && dates.includes(focusDate) && !hasFilters && !loadingRows)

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
          <OfficePageHero title="الأجندة" eyebrow="رزنامة المكتب" description="الجلسات والاستشارات والمتابعة، من يومك إلى بقية الأسبوع." icon={CalendarDays} tone="jade">
            <Button className="gap-2" onClick={() => setFormDate(selectedDate)}><Plus size={18} /> موعد جديد</Button>
          </OfficePageHero>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(17rem,0.8fr)_minmax(0,1.8fr)]">
            <div className="space-y-3">
              <div className="grid grid-cols-7 gap-1 rounded-xl border bg-card p-2 lg:hidden" role="group" aria-label="أيام الأسبوع">
                {agendaWeek(selectedDate).map((date) => {
                  const parsed = parseCalendarDate(date)
                  const count = groups.get(date)?.length ?? 0
                  return <button type="button" key={date} aria-label={fullDate.format(parsed)} aria-pressed={date === selectedDate}
                    className={date === selectedDate ? "relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg bg-primary px-0.5 pb-1 text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" : "relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 pb-1 text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"}
                    onClick={() => setSelectedDate(date)}>
                    <span className="text-[0.61rem] leading-tight">{railDay.format(parsed)}</span>
                    <span className="text-base font-bold leading-none">{railNumber.format(parsed)}</span>
                    <span className="text-[.62rem] tabular-nums opacity-85" aria-label={`عدد المواعيد: ${count}`}>{new Intl.NumberFormat("ar-SY").format(count)}</span>
                  </button>
                })}
              </div>
              <details className="group rounded-xl border bg-card lg:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium marker:content-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><CalendarDays size={16} aria-hidden="true" /> عرض الشهر <ChevronLeft size={15} aria-hidden="true" className="ms-auto group-open:-rotate-90" /></summary>
                <div className="p-2"><CalendarView selectedDate={selectedDate} onDateSelect={setSelectedDate} /></div>
              </details>
              <div className="hidden lg:block"><CalendarView selectedDate={selectedDate} onDateSelect={setSelectedDate} /></div>
            </div>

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
                : visibleCount === 0 ? <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-6 text-center">
                  <EmptyAgendaArt />
                  <p className="font-medium">{hasFilters ? "ما في مواعيد بتطابق البحث" : "ما في مواعيد مجدولة بهالفترة"}</p>
                  <Button variant={hasFilters ? "outline" : "default"} onClick={() => hasFilters ? (setQuery(""), setStatus("all")) : setFormDate(selectedDate)}>{hasFilters ? "مسح التصفية" : "إضافة موعد"}</Button>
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
