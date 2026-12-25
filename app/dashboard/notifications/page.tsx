"use client"

import { deskSummary } from "@/lib/desk"
import { useData } from "@/lib/data-context"
import Link from "next/link"
import { useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { OfficePageHero } from "@/components/office-page-hero"
import { NotificationCard } from "@/components/notification-card"
import { useAppointments } from "@/lib/appointments-context"
import { generateNotifications } from "@/lib/notifications"
import { Bell } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function NotificationsPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const { appointments } = useAppointments()
  const { tasks } = useData()

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/")
    }
  }, [user, isLoading, router])

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    )
  }

  const now = new Date()
  const desk = deskSummary(appointments, tasks, now)
  const allNotifications = generateNotifications(appointments, now)
  const todayNotifications = allNotifications.filter((n) => n.type === "today")
  const tomorrowNotifications = allNotifications.filter((n) => n.type === "tomorrow")
  const upcomingNotifications = allNotifications.filter((n) => n.type === "upcoming")
  const overdueNotifications = allNotifications.filter((n) => n.type === "overdue")

  return (
    <div className="min-h-screen">
      <DashboardBackground />

      <div className="flex min-h-screen">
        <DashboardSidebar />

        <div className="min-w-0 flex-1 flex flex-col">
          <DashboardHeader />

          <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
            <OfficePageHero title="التنبيهات" eyebrow="مواعيد تستدعي انتباهك" description="راجع المواعيد والمهام والمهل المتأخرة أو القريبة." icon={Bell} tone="rose" />

            {allNotifications.length === 0 ? (desk.overdue.length || desk.dueSoon.length ? null :
              <EmptyState icon={Bell} title="لا توجد تنبيهات" description="لا توجد مواعيد أو مهام أو مهل تستدعي التنبيه الآن." />
            ) : (
              <Tabs defaultValue="all" className="space-y-6">
                <TabsList className="h-auto max-w-full flex-wrap justify-start gap-1 bg-card border border-border">
                  <TabsTrigger value="all" className="gap-2">
                    <Bell className="w-4 h-4" />
                    الكل ({allNotifications.length})
                  </TabsTrigger>
                  {overdueNotifications.length > 0 && (
                    <TabsTrigger value="overdue" className="gap-2 text-destructive">
                      فائت ({overdueNotifications.length})
                    </TabsTrigger>
                  )}
                  {todayNotifications.length > 0 && (
                    <TabsTrigger value="today" className="gap-2">
                      اليوم ({todayNotifications.length})
                    </TabsTrigger>
                  )}
                  {tomorrowNotifications.length > 0 && (
                    <TabsTrigger value="tomorrow" className="gap-2">
                      غداً ({tomorrowNotifications.length})
                    </TabsTrigger>
                  )}
                  {upcomingNotifications.length > 0 && (
                    <TabsTrigger value="upcoming" className="gap-2">
                      قادم ({upcomingNotifications.length})
                    </TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="all" className="space-y-4">
                  {allNotifications.map((notification) => (
                    <NotificationCard key={notification.id} notification={notification} />
                  ))}
                </TabsContent>

                {overdueNotifications.length > 0 && (
                  <TabsContent value="overdue" className="space-y-4">
                    {overdueNotifications.map((notification) => (
                      <NotificationCard key={notification.id} notification={notification} />
                    ))}
                  </TabsContent>
                )}

                {todayNotifications.length > 0 && (
                  <TabsContent value="today" className="space-y-4">
                    {todayNotifications.map((notification) => (
                      <NotificationCard key={notification.id} notification={notification} />
                    ))}
                  </TabsContent>
                )}

                {tomorrowNotifications.length > 0 && (
                  <TabsContent value="tomorrow" className="space-y-4">
                    {tomorrowNotifications.map((notification) => (
                      <NotificationCard key={notification.id} notification={notification} />
                    ))}
                  </TabsContent>
                )}

                {upcomingNotifications.length > 0 && (
                  <TabsContent value="upcoming" className="space-y-4">
                    {upcomingNotifications.map((notification) => (
                      <NotificationCard key={notification.id} notification={notification} />
                    ))}
                  </TabsContent>
                )}
              </Tabs>
            )}
            {[desk.overdue, desk.dueSoon].map((list, i) => list.length > 0 && <section key={i} className="mt-6">
            <h2 className="mb-2 font-semibold text-primary">{i ? "مهام ومهل خلال سبعة أيام" : "مهام ومهل متأخرة"}</h2>
            <ul className="divide-y rounded-lg border">{list.map((t) => <li key={t.id}><Link href={`/dashboard/tasks?focus=${t.id}`} className="flex min-h-11 flex-wrap justify-between gap-2 p-3 hover:bg-muted"><span className="break-words">{t.title}</span><span className="text-sm text-muted-foreground">{t.dueDate}</span></Link></li>)}</ul>
          </section>)}
        </main>
        </div>
      </div>
    </div>
  )
}
