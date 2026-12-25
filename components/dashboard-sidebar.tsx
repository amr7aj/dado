"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { AlarmClock, Bell, BriefcaseBusiness, CalendarDays, CheckSquare, FileChartColumn, History, LayoutDashboard, Menu, Settings, User, Users } from "lucide-react"
import { MahdarMark } from "@/components/mahdar-mark"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { SectionNav } from "@/components/section-nav"
import { cn } from "@/lib/utils"

const mobileTabs = [
  { href: "/dashboard", title: "المكتب", icon: LayoutDashboard },
  { href: "/dashboard/agenda", title: "الأجندة", icon: CalendarDays },
  { href: "/dashboard/cases", title: "القضايا", icon: BriefcaseBusiness },
  { href: "/dashboard/tasks", title: "المهام", icon: CheckSquare },
] as const

const routeIsActive = (path: string, href: string) => path === href || (href !== "/dashboard" && path.startsWith(href + "/"))

const groups = [
  { title: "مساحة العمل", items: [
    { label: "لوحة التحكم", href: "/dashboard", icon: LayoutDashboard },
    { label: "الأجندة", href: "/dashboard/agenda", icon: CalendarDays },
    { label: "القضايا", href: "/dashboard/cases", icon: BriefcaseBusiness },
    { label: "العملاء", href: "/dashboard/clients", icon: Users },
    { label: "المهام", href: "/dashboard/tasks", icon: CheckSquare },
    { label: "حاسبة المهل", href: "/dashboard/deadlines", icon: AlarmClock },
    { label: "التقارير", href: "/dashboard/reports", icon: FileChartColumn },
  ]},
  { title: "حساب المكتب", items: [
    { label: "التنبيهات", href: "/dashboard/notifications", icon: Bell },
    { label: "النشاط والنسخ الاحتياطي", href: "/dashboard/activity", icon: History },
    { label: "الملف الشخصي", href: "/dashboard/profile", icon: User },
    { label: "الإعدادات", href: "/dashboard/settings", icon: Settings },
  ]},
]

function WorkspaceNav({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname()
  return (
    <>
      <Link href="/dashboard" onClick={onNavigate} className="flex min-h-16 items-center gap-3 border-b border-sidebar-border px-5 py-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sidebar-ring" aria-label="مَحضر، لوحة التحكم">
        <MahdarMark className="size-11 shrink-0 rounded-xl border border-sidebar-border" />
        <div><p className="text-xl font-bold leading-tight text-sidebar-foreground">مَحضر</p><p className="mt-1 text-xs text-[#bdd5ca]">مساحة المكتب القانوني</p></div>
      </Link>
      <nav aria-label="التنقّل في المكتب" className="flex-1 space-y-6 overflow-y-auto px-3.5 py-5">
        {groups.map((group) => (
          <section key={group.title}>
            <p className="mb-2 flex items-center gap-2 px-3 text-[.7rem] font-semibold text-[#bccec5] before:h-px before:w-3 before:bg-[#9ebcb0]/65">{group.title}</p>
            <ul className="space-y-1">
              {group.items.map(({ label, href, icon: Icon }) => {
                const active = routeIsActive(path, href)
                return <li key={href}><Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg border border-transparent px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sidebar-ring",
                  active ? "border-[#579482] bg-sidebar-accent font-bold text-sidebar-accent-foreground shadow-sm" : "text-sidebar-foreground hover:bg-[#18483e]",
                )}><Icon size={19} strokeWidth={1.5} aria-hidden /><span className="flex-1">{label}</span>{active && <span aria-hidden className="size-1.5 rounded-full bg-sidebar-primary" />}</Link><SectionNav section={href.split("/")[2] ?? "home"} onNavigate={onNavigate} /></li>
              })}
            </ul>
          </section>
        ))}
      </nav>
      <div className="border-t border-sidebar-border px-5 py-4 text-xs text-[#bdd5ca]"><span className="text-sidebar-primary">مَحضر</span> · إدارة يوم المكتب</div>
    </>
  )
}

export function DashboardSidebar() {
  const [open, setOpen] = useState(false)
  const path = usePathname()
  const moreActive = !mobileTabs.some(({ href }) => routeIsActive(path, href))
  return <>
    <aside className="mahdar-nav mahdar-rail"><WorkspaceNav /></aside>
    <div className="mahdar-mobile-tabs-root">
      <Dialog open={open} onOpenChange={setOpen}>
        <nav className="mahdar-mobile-tabs fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/98" aria-label="التنقل السريع">
          <div className="mx-auto grid max-w-3xl grid-cols-5 gap-1 px-2 py-1.5 sm:gap-3">
            {mobileTabs.map(({ href, title, icon: Icon }) => {
              const active = routeIsActive(path, href)
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(
                  "mahdar-tab flex min-h-13 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[.68rem] font-semibold leading-4 text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring",
                  active && "bg-accent text-accent-foreground",
                )}>
                  <Icon aria-hidden size={21} strokeWidth={1.55} /><span className="w-full truncate text-center">{title}</span>
                </Link>
              )
            })}
            <DialogTrigger asChild>
              <button type="button" className={cn("mahdar-tab flex min-h-13 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[.68rem] font-semibold leading-4 text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring", (open || moreActive) && "bg-accent text-accent-foreground")} aria-label="المزيد من أقسام المكتب">
                <Menu size={21} strokeWidth={1.55} aria-hidden /> المزيد
              </button>
            </DialogTrigger>
          </div>
        </nav>
        <DialogContent showCloseButton={false} className="mahdar-nav fixed inset-y-0 right-0 left-auto top-0 flex h-dvh w-[min(84vw,19rem)] max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-[#375357] p-0 bg-sidebar text-sidebar-foreground sm:max-w-none">
          <DialogTitle className="sr-only">قائمة مَحضر</DialogTitle>
          <DialogDescription className="sr-only">انتقل إلى أحد أقسام المكتب القانوني</DialogDescription>
          <DialogClose className="absolute top-3 left-3 z-10 rounded-md border border-sidebar-border bg-sidebar px-2.5 py-1.5 text-xs font-semibold text-[#f4f4ed]"><span aria-hidden>×</span><span className="sr-only">إغلاق القائمة</span></DialogClose>
          <WorkspaceNav onNavigate={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  </>
}
