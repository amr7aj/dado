"use client"

import { latinDigits } from "@/lib/display-numbers"
import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowDownLeft, BriefcaseBusiness, CalendarDays, CheckSquare, Clock, Users } from "lucide-react"
import { AnimatedNumber } from "@/components/animated-number"
import { EmptyAgendaArt } from "@/components/empty-agenda-art"

import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { Button } from "@/components/ui/button"
import { useAppointments } from "@/lib/appointments-context"
import { useData } from "@/lib/data-context"
import { dateKey, parseCalendarDate } from "@/lib/calendar-date"

const shortDate = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { weekday: "short", day: "numeric", month: "short" })
const fullDate = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
const appointmentTypes = {
  "court-session": "جلسة محكمة",
  consultation: "استشارة",
  meeting: "اجتماع",
  other: "موعد",
}

function Panel({ title, link, children }: { title: string; link: string; children: ReactNode }) {
  return (
    <section className="mahdar-paper min-w-0 overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3.5 sm:px-5">
        <h2 className="flex items-center gap-2.5 text-base font-bold"><span aria-hidden className="h-4 w-0.5 rounded-full bg-primary/65" />{title}</h2>
        <Link href={link} aria-label={`عرض الكل: ${title}`} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-transparent px-2.5 text-sm font-semibold text-primary hover:border-border hover:bg-card focus-visible:outline-2">
          عرض الكل <ArrowDownLeft size={14} aria-hidden />
        </Link>
      </div>
      {children}
    </section>
  )
}

function Empty({ title, description, href, action, agendaArt = false }: { title: string; description: string; href: string; action: string; agendaArt?: boolean }) {
  return (
    <div className="relative flex min-h-31 flex-wrap items-center justify-between gap-3 px-5 py-6 sm:py-8">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
      <Link href={href} className="mt-2 inline-flex min-h-11 items-center rounded-lg border border-border bg-background px-3 text-sm font-semibold text-primary hover:border-primary/50">{action}</Link>
      </div>
      {agendaArt && <EmptyAgendaArt />}
    </div>
  )
}

export default function DashboardPage() {
  const { clients, getTodayAppointments, getUpcomingAppointments } = useAppointments()
  const { cases, tasks } = useData()
  const today = dateKey()
  const todays = getTodayAppointments()
  const upcoming = getUpcomingAppointments().filter((appointment) => appointment.date > today)
  const openTasks = tasks.filter((task) => task.status !== "completed")
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
  const due = openTasks.filter((task) => task.dueDate && task.dueDate <= today)
  const tiles = [
    { tone: "jade", label: "مواعيد اليوم", count: todays.length, href: "/dashboard/agenda", icon: CalendarDays },
    { tone: "brass", label: "القضايا النشطة", count: cases.filter((record) => record.status === "نشطة").length, href: "/dashboard/cases", icon: BriefcaseBusiness },
    { tone: "berry", label: "مهام تستحق المتابعة", count: due.length, href: "/dashboard/tasks", icon: CheckSquare },
    { tone: "blue", label: "الموكّلون", count: clients.length, href: "/dashboard/clients", icon: Users },
  ]
  return (
    <div className="min-h-screen">
      <DashboardBackground />
      <div className="flex min-h-screen">
        <DashboardSidebar />
        <div className="min-w-0 flex-1">
          <DashboardHeader />
          <main className="mx-auto max-w-[87rem] space-y-5 px-4 pt-4 pb-24 md:space-y-6 md:px-7 md:pt-7 xl:px-9">
            <section className="mahdar-cover relative overflow-hidden rounded-2xl border px-5 py-6 sm:flex sm:min-h-56 sm:items-end sm:justify-between sm:gap-6 sm:px-8 sm:py-8 xl:min-h-64 xl:p-10">
              <div className="relative min-w-0">
                <p className="mb-3 text-xs font-semibold tracking-wide text-[#f4d8a2]">لوحة تحكم المكتب</p>
                <h1 className="mahdar-date text-(length:--mahdar-headline) leading-[1.25]">{fullDate.format(parseCalendarDate(today))}</h1>
                <p className="mt-3 max-w-lg text-sm leading-7 text-[#deeee2] sm:text-base">تابع الجلسات والمواعيد والمهام المستحقة، من مساحة عمل واحدة.</p>
              </div>
              <Button asChild className="relative mt-5 min-h-11 w-full border border-[#f3d9a1] bg-[#f3d9a1] text-[#0c3329] hover:bg-[#fff0c8] focus-visible:outline-[#f3d9a1] sm:mt-0 sm:w-auto">
                <Link href="/dashboard/agenda"><CalendarDays aria-hidden size={18} /> فتح الأجندة</Link>
              </Button>
            </section>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {tiles.map(({ tone, label, count, href, icon: Icon }) => (
                <Link key={href} href={href} data-tone={tone} className="mahdar-metric mahdar-paper group min-w-0 rounded-xl border bg-card p-3.5 transition-[box-shadow,border-color] hover:border-primary/45 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="mahdar-metric-icon inline-flex size-8 shrink-0 items-center justify-start"><Icon size={17} aria-hidden /></span>
                    <span className="rounded px-1 pt-0.5 text-[1.7rem] font-bold leading-none tabular-nums"><AnimatedNumber value={count} /></span>
                  </div>
                  <p className="mt-4 text-sm font-semibold leading-5 text-muted-foreground group-hover:text-foreground">{label}</p>
                </Link>
              ))}
            </div>
            <div className="grid items-start gap-4 xl:grid-cols-[1.25fr_1fr]">
              <Panel title="جدول اليوم" link="/dashboard/agenda">
                {todays.length ? (
                  <ul className="divide-y">
                    {todays.slice(0, 6).map((appointment) => (
                      <li key={appointment.id} className="grid grid-cols-[auto_1fr] items-start gap-3 px-4 py-3.5 sm:px-5">
                        <bdi dir="ltr" className="rounded-md border bg-muted px-2.5 py-1 text-sm font-semibold tabular-nums">{latinDigits(appointment.time)}</bdi>
                        <div className="min-w-0">
                          <p className="break-words font-semibold">{appointment.title}</p>
                          <p className="mt-1 break-words text-sm text-muted-foreground">{[appointmentTypes[appointment.type], appointment.clientName, appointment.location].filter(Boolean).join(" · ")}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <Empty agendaArt title="لا مواعيد مسجّلة اليوم" description="تظهر هنا جلسات المحكمة والاستشارات حسب وقتها." href="/dashboard/agenda" action="افتح الأجندة لإضافة موعد" />}
              </Panel>
              <Panel title="مهام للمتابعة" link="/dashboard/tasks">
                {openTasks.length ? (
                  <ul className="divide-y">
                    {openTasks.slice(0, 5).map((task) => (
                      <li key={task.id} className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5">
                        <div className="min-w-0">
                          <p className="break-words font-semibold">{task.title}</p>
                          {task.caseName && <p className="mt-1 break-words text-sm text-muted-foreground">{task.caseName}</p>}
                        </div>
                        {task.dueDate && <span className={task.dueDate < today ? "shrink-0 rounded-md bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive" : "shrink-0 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"}>
                          {task.dueDate < today ? "متأخرة" : task.dueDate === today ? "اليوم" : shortDate.format(parseCalendarDate(task.dueDate))}
                        </span>}
                      </li>
                    ))}
                  </ul>
                ) : <Empty title="لا مهام مفتوحة" description="أضف مهلة أو متابعة جديدة حتى تبقى أمامك عند فتح المكتب." href="/dashboard/tasks" action="انتقل إلى المهام" />}
              </Panel>
            </div>
            <Panel title="المواعيد القادمة" link="/dashboard/agenda">
              {upcoming.length ? <ul className="divide-y">
                {upcoming.slice(0, 5).map((appointment) => <li key={appointment.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                  <span className="inline-flex size-8 shrink-0 items-center justify-start bg-muted text-muted-foreground"><Clock size={17} aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold">{appointment.title}</p>
                    <p className="mt-1 break-words text-sm text-muted-foreground">{shortDate.format(parseCalendarDate(appointment.date))} · <bdi dir="ltr">{latinDigits(appointment.time)}</bdi>{appointment.clientName ? ` · ${appointment.clientName}` : ""}</p>
                  </div>
                </li>)}
              </ul> : <Empty title="لا مواعيد قادمة" description="أي جلسة أو استشارة مجدولة ليوم لاحق ستظهر هنا." href="/dashboard/agenda" action="عرض التقويم" />}
            </Panel>
          </main>
        </div>
      </div>
    </div>
  )
}
