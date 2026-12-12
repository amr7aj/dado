import { latinDigits } from "@/lib/display-numbers"
import { parseCalendarDate } from "@/lib/calendar-date"
import type { Notification } from "@/lib/notifications"
import { Card, CardContent } from "@/components/ui/card"
import { Bell, Clock, Calendar, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface NotificationCardProps {
  notification: Notification
}

export function NotificationCard({ notification }: NotificationCardProps) {
  const getIcon = () => {
    switch (notification.type) {
      case "today":
        return <Bell className="w-5 h-5" />
      case "tomorrow":
        return <Clock className="w-5 h-5" />
      case "upcoming":
        return <Calendar className="w-5 h-5" />
      case "overdue":
        return <AlertCircle className="w-5 h-5" />
      default:
        return <Bell className="w-5 h-5" />
    }
  }

  const getColor = () => {
    switch (notification.priority) {
      case "high":
        return "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300"
      case "medium":
        return "bg-secondary/12 border-secondary/35 text-secondary "
      case "low":
        return "bg-muted/45 border-border text-muted-foreground "
      default:
        return "bg-muted border-border text-muted-foreground"
    }
  }

  const getTypeLabel = () => {
    switch (notification.type) {
      case "today":
        return "اليوم"
      case "tomorrow":
        return "غداً"
      case "upcoming":
        return "قادم"
      case "overdue":
        return "فائت"
      default:
        return ""
    }
  }

  return (
    <Card
      className={cn(
        "border-s-4",
        notification.priority === "high" && "border-red-500/30 bg-red-500/5",
        notification.priority === "medium" && "border-secondary/35 bg-secondary/12",
        notification.priority === "low" && "border-border bg-muted/45",
      )}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start gap-4">
          <div className={cn("w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0", getColor())}>
            {getIcon()}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="font-semibold text-lg text-primary">{notification.title}</h3>
              <Badge variant="outline" className={getColor()}>
                {getTypeLabel()}
              </Badge>
            </div>

            <p className="text-muted-foreground">{notification.message}</p>

            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground sm:gap-4">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>
                  {parseCalendarDate(notification.date).toLocaleDateString("ar-SY-u-nu-latn", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <bdi>{latinDigits(notification.time)}</bdi>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
