"use client"

import { officeDate } from "@/lib/deadlines"

import { deskSummary } from "@/lib/desk"
import { latinDigits } from "@/lib/display-numbers"
import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowDownLeft, CalendarDays, Clock } from "lucide-react"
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
  const today = officeDate()
  const todays = getTodayAppointments()
  const desk = deskSummary(useAppointments().appointments, tasks)
  const upcoming = getUpcomingAppointments().filter((appointment) => appointment.date > today)
  const openTasks = tasks.filter((task) => task.status !== "completed")
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
  const due = openTasks.filter((task) => task.dueDate && task.dueDate <= today)
  const overdue = openTasks.filter((task) => task.dueDate && task.dueDate < today).length
  const legal = openTasks.filter((task) => task.legalDeadline).length
  const tiles = [
    { label: "مواعيد اليوم", count: todays.length, href: "/dashboard/agenda" },
    { label: "القضايا النشطة", count: cases.filter((record) => record.status === "نشطة").length, href: "/dashboard/cases" },
    { label: "مهام تستحق المتابعة", count: due.length, href: "/dashboard/tasks" },
    { label: "الموكّلون", count: clients.length, href: "/dashboard/clients" },
  ]
  return (
    <div className="min-h-screen">
      <DashboardBackground />
      <div className="flex min-h-screen">
        <DashboardSidebar />
        <div className="min-w-0 flex-1">
          <DashboardHeader />
          <main className="mx-auto max-w-[87rem] space-y-5 px-4 pt-4 pb-24 md:space-y-6 md:px-7 md:pt-7 xl:px-9">
            <section className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--mahdar-gold)] pb-4">
              <div className="min-w-0">
                <h1 className="text-2xl leading-snug">مكتبك اليوم</h1>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {fullDate.format(parseCalendarDate(today))}. مواعيد اليوم: {todays.length}، مهام متأخرة: {overdue}، مهل قانونية مفتوحة: {legal}.
                </p>
              </div>
              <Button asChild className="min-h-11"><Link href="/dashboard/agenda"><CalendarDays aria-hidden size={18} /> فتح الأجندة</Link></Button>
            </section>
            <section aria-label="مكتب اليوم" className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2">
              {[
                { q: "ماذا لدي اليوم؟", a: `مواعيد: ${desk.todayCount}، مهام مستحقة حتى اليوم: ${due.length}`, href: "/dashboard/agenda" },
                { q: "الجلسة القادمة", a: desk.nextSession ? `${desk.nextSession.title}، ${desk.nextSession.date} ${desk.nextSession.time}` : "لا جلسات قادمة", href: desk.nextSession ? `/dashboard/agenda?focus=${desk.nextSession.id}` : "/dashboard/agenda" },
                { q: "المهلة القريبة", a: desk.nextDeadline ? `${desk.nextDeadline.title}، ${desk.nextDeadline.dueDate}` : "لا مهل قادمة", href: desk.nextDeadline ? `/dashboard/tasks?focus=${desk.nextDeadline.id}` : "/dashboard/deadlines" },
                { q: "المهمة المتأخرة", a: desk.overdue[0] ? `${desk.overdue[0].title}، ${desk.overdue[0].dueDate} (العدد: ${desk.overdue.length})` : "لا مهام متأخرة", href: desk.overdue[0] ? `/dashboard/tasks?focus=${desk.overdue[0].id}` : "/dashboard/tasks" },
              ].map(({ q, a, href }) => <Link key={q} href={href} className="min-w-0 bg-card p-4 hover:bg-muted">
                <span className="block text-sm text-muted-foreground">{q}</span>
                <span className="block break-words font-semibold">{a}</span>
              </Link>)}
            </section>
            <div className="mahdar-ledger">
              {tiles.map(({ label, count, href }) => (
                <Link key={href} href={href}>
                  <span className="text-sm text-muted-foreground">{label}</span>
                  <span className="text-2xl font-bold tabular-nums"><AnimatedNumber value={count} /></span>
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
                          <Link href={`/dashboard/agenda?focus=${encodeURIComponent(appointment.id)}`} className="break-words font-semibold hover:underline">{appointment.title}</Link>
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
                          <Link href={`/dashboard/tasks?focus=${encodeURIComponent(task.id)}`} className="break-words font-semibold hover:underline">{task.title}</Link>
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
                    <Link href={`/dashboard/agenda?focus=${encodeURIComponent(appointment.id)}`} className="break-words font-semibold hover:underline">{appointment.title}</Link>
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
