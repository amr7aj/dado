"use client"

import { officeDate } from "@/lib/deadlines"

import { addCalendarDays, dateKey, parseCalendarDate } from "@/lib/calendar-date"
import { agendaMonth, agendaWeek, conflictIds, groupAgenda } from "@/lib/agenda-view"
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
import { WorkspaceFilters } from "@/components/workspace-filters"
import { useData } from "@/lib/data-context"
import { clientOptions, countDeskFilters, courtOptions, emptyDeskFilters, filterAppointments, type DeskFilters } from "@/lib/workspace-filters"
import { useWorkspaceFilters } from "@/lib/use-workspace-filters"
import { useAppointments } from "@/lib/appointments-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Search } from "lucide-react"

const shortDate = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { day: "numeric", month: "short" })
const railDay = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { weekday: "short" })
const railNumber = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { day: "numeric" })
const fullDate = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

export default function AgendaPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const { appointments, clients, cloudSources } = useAppointments()
  const { cases } = useData()
  const { filters, setFilters } = useWorkspaceFilters(user?.id, "agenda")
  const [dismissedFocus, setDismissedFocus] = useState<string | null>(null)
  const courts = useMemo(() => courtOptions(cases), [cases])
  const clientChoices = useMemo(() => clientOptions(clients), [clients])
  const searchParams = useSearchParams()
  const focusId = searchParams.get("focus")
  const focusDate = focusId && dismissedFocus !== focusId ? appointments.find((row) => row.id === focusId)?.date : undefined
  const [selectedDate, setSelectedDate] = useState(officeDate)
  const [view, setView] = useState<"day" | "week" | "month">("day")
  const [caseId, setCaseId] = useState("")
  const [query, setQuery] = useState("")
  const [formDate, setFormDate] = useState<string>()
  const shownFilters = focusDate ? emptyDeskFilters : filters
  const explicitRange = !!(shownFilters.from || shownFilters.to)
  const groups = useMemo(() => groupAgenda(filterAppointments(appointments, shownFilters, cases).filter((a) => !caseId || focusDate || a.caseId === caseId), query, "all"), [appointments, shownFilters, cases, query, caseId, focusDate])
  const conflicts = useMemo(() => conflictIds(appointments), [appointments])
  const today = officeDate()
  const dates = explicitRange ? [...groups.keys()].sort() : view === "day" ? [selectedDate] : view === "month" ? agendaMonth(selectedDate) : agendaWeek(selectedDate)
  const visibleCount = dates.reduce((total, date) => total + (groups.get(date)?.length ?? 0), 0)
  const loadingRows = cloudSources.some((source) => source.loading)
  const hasFilters = !!query.trim() || countDeskFilters(shownFilters) > 0 || !!caseId

  function dismissFocus() {
    if (!focusId || dismissedFocus === focusId) return
    setDismissedFocus(focusId)
    const next = new URLSearchParams(searchParams.toString())
    next.delete("focus")
    router.replace(`/dashboard/agenda${next.size ? `?${next}` : ""}`, { scroll: false })
  }
  useEffect(() => { if (!focusId) setDismissedFocus(null) }, [focusId])
  function applyFilters(value: DeskFilters) {
    dismissFocus()
    setFilters(value)
  }
  function clearFilters() {
    setQuery("")
    setCaseId("")
    applyFilters(emptyDeskFilters)
  }
  function chooseCalendarDate(key: string) {
    if (explicitRange) applyFilters({ ...shownFilters, from: "", to: "" })
    dismissFocus()
    setSelectedDate(key)
  }
  function chooseView(value: "day" | "week" | "month") {
    if (explicitRange) applyFilters({ ...shownFilters, from: "", to: "" })
    dismissFocus()
    setView(value)
  }

  useEffect(() => {
    if (!isLoading && !user) router.replace("/")
  }, [user, isLoading, router])

  useEffect(() => {
    if (!focusDate) return
    setSelectedDate(focusDate)
    setQuery("")
    setCaseId("")
    setView("day")
  }, [focusId, focusDate])
  useRecordFocus(focusId, !!focusDate && dates.includes(focusDate) && !hasFilters && !loadingRows)

  if (isLoading || !user) return <p role="status" className="p-6">جارٍ التحميل…</p>

  function move(direction: number) {
    const d = parseCalendarDate(selectedDate)
    chooseCalendarDate(dateKey(view === "month" ? new Date(d.getFullYear(), d.getMonth() + direction, 1, 12) : addCalendarDays(d, direction * (view === "week" ? 7 : 1))))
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
                    onClick={() => chooseCalendarDate(date)}>
                    <span className="text-[0.61rem] leading-tight">{railDay.format(parsed)}</span>
                    <span className="text-base font-bold leading-none">{railNumber.format(parsed)}</span>
                    <span className="text-[.62rem] tabular-nums opacity-85" aria-label={`عدد المواعيد: ${count}`}>{new Intl.NumberFormat("en-US").format(count)}</span>
                  </button>
                })}
              </div>
              <details className="group rounded-xl border bg-card lg:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium marker:content-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><CalendarDays size={16} aria-hidden="true" /> عرض الشهر <ChevronLeft size={15} aria-hidden="true" className="ms-auto group-open:-rotate-90" /></summary>
                <div className="p-2"><CalendarView selectedDate={selectedDate} onDateSelect={chooseCalendarDate} /></div>
              </details>
              <div className="hidden lg:block"><CalendarView selectedDate={selectedDate} onDateSelect={chooseCalendarDate} /></div>
            </div>

            <section aria-label="قائمة المواعيد" className="min-w-0 space-y-4">
              <div className="space-y-3 rounded-xl border bg-card p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="ghost" aria-label="الفترة السابقة" onClick={() => move(-1)}><ChevronRight size={17} /></Button>
                    <Button size="sm" variant="outline" onClick={() => chooseCalendarDate(today)}>اليوم</Button>
                    <Button size="icon" variant="ghost" aria-label="الفترة التالية" onClick={() => move(1)}><ChevronLeft size={17} /></Button>
                  </div>
                  <div role="group" aria-label="طريقة عرض الأجندة" className="flex rounded-lg border p-1">
                    <Button size="sm" variant={view === "day" ? "default" : "ghost"} aria-pressed={view === "day"} onClick={() => chooseView("day")}>يوم</Button>
                    <Button size="sm" variant={view === "week" ? "default" : "ghost"} aria-pressed={view === "week"} onClick={() => chooseView("week")}>أسبوع</Button>
                    <Button size="sm" variant={view === "month" ? "default" : "ghost"} aria-pressed={view === "month"} onClick={() => chooseView("month")}>شهر</Button>
                  </div>
                </div>
                <div className="grid gap-2">
                  <div className="relative min-w-0">
                    <Search aria-hidden="true" size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input className="ps-9" aria-label="بحث في المواعيد" placeholder="ابحث بالموكّل أو رقم القضية" value={query} onChange={(event) => { dismissFocus(); setQuery(event.target.value) }} />
                  </div>
                  {focusDate && <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><span>عرض الموعد من نتيجة البحث.</span><Button variant="link" className="h-auto p-0" onClick={() => dismissFocus()}>العودة للتصفية المحفوظة</Button></div>}
                  <WorkspaceFilters scope="agenda" filters={shownFilters} onChange={applyFilters} courts={courts} clients={clientChoices} />
                  <select aria-label="تصفية حسب القضية" className="min-h-11 w-full rounded-md border bg-background px-3 text-sm" value={caseId} onChange={(e) => { dismissFocus(); setCaseId(e.target.value) }}>
                    <option value="">كل القضايا</option>
                    {cases.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-primary">
                  {explicitRange ? "المواعيد ضمن الفترة المحددة" : view === "day" ? fullDate.format(parseCalendarDate(selectedDate)) : view === "month" ? new Intl.DateTimeFormat("ar", { month: "long", year: "numeric" }).format(parseCalendarDate(selectedDate)) : `من ${shortDate.format(parseCalendarDate(dates[0]))} إلى ${shortDate.format(parseCalendarDate(dates[6]))}`}
                </h2>
                <div className="flex items-center gap-2">
                  {!loadingRows && <p aria-live="polite" className="text-sm text-muted-foreground">عدد المواعيد: {visibleCount}</p>}
                  {hasFilters && <Button variant="link" size="sm" onClick={clearFilters}>مسح التصفية</Button>}
                </div>
              </div>

              {dates.some((d) => groups.get(d)?.some((a) => conflicts.has(a.id))) && <p role="alert" className="rounded-md border border-destructive/50 p-3 text-sm text-destructive">
                تعارض في التوقيت: {dates.flatMap((d) => groups.get(d) ?? []).filter((a) => conflicts.has(a.id)).map((a) => `${a.title} (${a.date}، ${a.time})`).join("، ")}
              </p>}

              {view === "month" && !explicitRange && !loadingRows && <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"].map((d) => <span key={d} className="truncate text-muted-foreground">{d}</span>)}
                {dates.map((d, i) => {
                  const rows = groups.get(d) ?? []
                  return <button key={d} type="button" style={i ? undefined : { gridColumnStart: parseCalendarDate(d).getDay() + 1 }}
                    aria-label={`${fullDate.format(parseCalendarDate(d))}، عدد المواعيد ${rows.length}`}
                    onClick={() => { chooseCalendarDate(d); chooseView("day") }}
                    className={`flex min-h-14 flex-col items-center gap-1 rounded-md border p-1 ${d === today ? "border-primary bg-primary/10" : ""}`}>
                    <span>{Number(d.slice(8))}</span>
                    {rows.length > 0 && <span className={`rounded-full px-1.5 ${rows.some((a) => conflicts.has(a.id)) ? "bg-destructive text-white" : "bg-primary text-primary-foreground"}`}>{rows.length}</span>}
                  </button>
                })}
              </div>}

              {loadingRows ? <p role="status" className="rounded-xl border bg-card p-5 text-muted-foreground">جارٍ استرجاع المواعيد…</p>
                : visibleCount === 0 ? <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-6 text-center">
                  <EmptyAgendaArt />
                  <p className="font-medium">{hasFilters ? "ما في مواعيد بتطابق البحث" : "ما في مواعيد مجدولة بهالفترة"}</p>
                  <Button variant={hasFilters ? "outline" : "default"} onClick={() => hasFilters ? clearFilters() : setFormDate(selectedDate)}>{hasFilters ? "مسح التصفية" : "إضافة موعد"}</Button>
                </div> : dates.filter((date) => groups.has(date)).map((date) => (
                  <section key={date} aria-label={fullDate.format(parseCalendarDate(date))} className="space-y-2">
                    {(view !== "day" || explicitRange) && <h3 className="font-medium text-primary">{fullDate.format(parseCalendarDate(date))}</h3>}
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
