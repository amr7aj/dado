"use client"

import { useAppointments } from "@/lib/appointments-context"
import { useData } from "@/lib/data-context"
import { deskSummary } from "@/lib/desk"
import { generateNotifications } from "@/lib/notifications"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"

export function NotificationBadge() {
  const { appointments } = useAppointments()
  const { tasks } = useData()
  const now = new Date()
  const notifications = generateNotifications(appointments, now)
  const desk = deskSummary(appointments, tasks, now)
  const unreadCount = notifications.length + desk.overdue.length + desk.dueSoon.length

  return (
    <Button asChild variant="ghost" size="icon" className="relative">
      <Link href="/dashboard/notifications" aria-label={`تنبيهات المكتب (${unreadCount})`}>
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <Badge
            variant="destructive"
            className="absolute -top-1 -left-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </Badge>
        )}
      </Link>
    </Button>
  )
}
