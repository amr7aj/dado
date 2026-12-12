"use client"

import { useEffect, useState } from "react"
import { AlarmClock } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useData } from "@/lib/data-context"
import { deadlineRemaining, officeDate } from "@/lib/deadlines"

export function DeadlineAlert() {
  const { tasks } = useData()
  const path = usePathname()
  const [today, setToday] = useState(officeDate)
  useEffect(() => {
    const interval = window.setInterval(() => setToday(officeDate()), 30_000)
    return () => window.clearInterval(interval)
  }, [])
  if (path !== "/dashboard" && path !== "/dashboard/notifications") return null
  const count = tasks.filter(task => task.status !== "completed" && task.legalDeadline && deadlineRemaining(today, task.dueDate) <= task.legalDeadline.noticeDays).length
  if (!count) return null
  return <div className="relative z-10 mx-auto max-w-7xl px-4 pt-3 sm:px-8" role="status"><Link className="flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground" href="/dashboard/deadlines"><AlarmClock className="size-4 text-primary" /> مهل قريبة أو فائتة تحتاج متابعة: {new Intl.NumberFormat("en-US").format(count)}. عرض المهل</Link></div>
}
