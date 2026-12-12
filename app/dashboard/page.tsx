"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowDownLeft, BriefcaseBusiness, CalendarDays, CheckSquare, Clock, Users } from "lucide-react"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { Button } from "@/components/ui/button"
import { useAppointments } from "@/lib/appointments-context"
import { useData } from "@/lib/data-context"
import { dateKey, parseCalendarDate } from "@/lib/calendar-date"

const shortDate = new Intl.DateTimeFormat("ar-SY", { weekday: "short", day: "numeric", month: "short" })
const fullDate = new Intl.DateTimeFormat("ar-SY", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
const number = new Intl.NumberFormat("ar-SY")
const appointmentTypes = {
  "court-session": "جلسة محكمة",
  consultation: "استشارة",
  meeting: "اجتماع",
  other: "موعد",
}

function Panel({ title, link, children }: { title: string; link: string; children: ReactNode }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-4 sm:px-5">
        <h2 className="text-base font-bold">{title}</h2>
        <Link href={link} aria-label={`عرض الكل: ${title}`} className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded px-1 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2">
          عرض الكل <ArrowDownLeft size={14} aria-hidden />
        </Link>
      </div>
      {children}
    </section>
  )
}

function Empty({ title, description, href, action }: { title: string; description: string; href: string; action: string }) {
  return (
    <div className="px-5 py-7">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
      <Link href={href} className="mt-2 inline-flex min-h-10 items-center text-sm font-semibold text-primary underline decoration-primary/35 underline-offset-4">{action}</Link>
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
    { label: "مواعيد اليوم", count: todays.length, href: "/dashboard/agenda", icon: CalendarDays },
    { label: "القضايا النشطة", count: cases.filter((record) => record.status === "نشطة").length, href: "/dashboard/cases", icon: BriefcaseBusiness },
    { label: "مهام تستحق المتابعة", count: due.length, href: "/dashboard/tasks", icon: CheckSquare },
    { label: "الموكّلون", count: clients.length, href: "/dashboard/clients", icon: Users },
  ]
  return (
    <div className="min-h-screen">
      <DashboardBackground />
      <div className="flex min-h-screen">
        <DashboardSidebar />
        <div className="min-w-0 flex-1">
          <DashboardHeader />
          <main className="mx-auto max-w-[87rem] space-y-5 px-4 pt-5 pb-24 md:px-7 md:pt-7 xl:px-9">
            <section className="mahdar-cover relative overflow-hidden rounded-xl border px-5 py-6 sm:flex sm:items-end sm:justify-between sm:gap-6 sm:px-7 sm:py-8">
              <div className="relative">
                <p className="mb-2 flex items-center gap-2 text-sm font-medium text-[#ecd4a7]"><span className="h-px w-5 bg-current" /> {fullDate.format(parseCalendarDate(today))}</p>
                <h1 className="text-3xl font-bold leading-tight md:text-4xl">يوم المكتب</h1>
                <p className="mt-2 max-w-lg text-sm leading-7 text-[#d3e2dd]">تابع الجلسات والمواعيد والمهام المستحقة، من مساحة عمل واحدة.</p>
              </div>
              <Button asChild className="relative mt-5 min-h-11 w-full border border-[#ecd4a7] bg-[#ecd4a7] text-[#162f32] hover:bg-[#fae8c9] sm:mt-0 sm:w-auto">
                <Link href="/dashboard/agenda"><CalendarDays aria-hidden size={18} /> فتح الأجندة</Link>
              </Button>
            </section>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {tiles.map(({ label, count, href, icon: Icon }) => (
                <Link key={href} href={href} className="group min-w-0 rounded-xl border bg-card p-3.5 outline-offset-2 hover:border-primary/45 focus-visible:outline-2 sm:p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon size={17} aria-hidden /></span>
                    <span className="rounded px-1 pt-1 text-2xl font-bold tabular-nums">{number.format(count)}</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold leading-5 text-muted-foreground group-hover:text-foreground">{label}</p>
                </Link>
              ))}
            </div>
            <div className="grid items-start gap-4 xl:grid-cols-[1.25fr_1fr]">
              <Panel title="جدول اليوم" link="/dashboard/agenda">
                {todays.length ? (
                  <ul className="divide-y">
                    {todays.slice(0, 6).map((appointment) => (
                      <li key={appointment.id} className="grid grid-cols-[auto_1fr] items-start gap-3 px-4 py-3.5 sm:px-5">
                        <bdi dir="ltr" className="rounded-md border bg-muted px-2.5 py-1 text-sm font-semibold tabular-nums">{appointment.time}</bdi>
                        <div className="min-w-0">
                          <p className="break-words font-semibold">{appointment.title}</p>
                          <p className="mt-1 break-words text-sm text-muted-foreground">{[appointmentTypes[appointment.type], appointment.clientName, appointment.location].filter(Boolean).join(" · ")}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <Empty title="لا مواعيد مسجّلة اليوم" description="تظهر هنا جلسات المحكمة والاستشارات حسب وقتها." href="/dashboard/agenda" action="افتح الأجندة لإضافة موعد" />}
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
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Clock size={17} aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold">{appointment.title}</p>
                    <p className="mt-1 break-words text-sm text-muted-foreground">{shortDate.format(parseCalendarDate(appointment.date))} · <bdi dir="ltr">{appointment.time}</bdi>{appointment.clientName ? ` · ${appointment.clientName}` : ""}</p>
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
