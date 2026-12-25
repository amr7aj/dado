"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

type Item = [href: string, label: string]
const agenda: Item = ["/dashboard/agenda", "المواعيد"], cases: Item = ["/dashboard/cases", "ملفات القضايا"], clients: Item = ["/dashboard/clients", "العملاء"], tasks: Item = ["/dashboard/tasks", "المهام"], deadlines: Item = ["/dashboard/deadlines", "حاسبة المهل"], reports: Item = ["/dashboard/reports", "التقارير"], alerts: Item = ["/dashboard/notifications", "التنبيهات"], settings: Item = ["/dashboard/settings", "الإعدادات"], profile: Item = ["/dashboard/profile", "الملف الشخصي"], activity: Item = ["/dashboard/activity", "النشاط والنسخ"]

const menus: Record<string, Item[]> = {
  agenda: [agenda, deadlines, alerts], cases: [cases, clients, reports], clients: [clients, cases, reports],
  tasks: [tasks, agenda, deadlines], deadlines: [deadlines, agenda, tasks], reports: [reports, cases, clients],
  notifications: [alerts, agenda, settings], settings: [settings, profile, activity],
  profile: [profile, settings, activity], activity: [activity, settings, profile],
}

export function SectionNav({ section, onNavigate, className = "" }: { section?: string; onNavigate?: () => void; className?: string }) {
  const path = usePathname()
  const current = path.split("/")[2] ?? ""
  const key = section ?? current
  const items = menus[key]
  if (!items || (section && section !== current)) return null
  return <nav key={key} data-sec={key} className={`sub ${className}`} aria-label="القائمة الفرعية">
    {items.map(([href, label]) => <Link key={href} href={href} onClick={onNavigate} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
  </nav>
}
