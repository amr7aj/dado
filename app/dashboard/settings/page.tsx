"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Moon, Sun } from "lucide-react"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useAuth } from "@/lib/auth-context"
import { useTheme } from "@/lib/theme-context"

export default function SettingsPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    if (!isLoading && !user) router.replace("/")
  }, [isLoading, user, router])

  if (!user || isLoading) return <p role="status" className="p-6">جارٍ التحميل…</p>

  return (
    <div className="flex min-h-screen">
      <DashboardBackground />
      <DashboardSidebar />
      <div className="min-w-0 flex-1">
        <DashboardHeader />
        <main className="space-y-5 p-4 md:p-6">
          <h1 className="text-2xl font-bold text-primary">الإعدادات</h1>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>الحساب التجريبي</CardTitle>
                <CardDescription>الحساب وسجل العمل موجودان في هذا المتصفح فقط. لا توجد مزامنة أو نسخة احتياطية تلقائية.</CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-2 text-sm">
                  <div><dt className="text-muted-foreground">الاسم</dt><dd>{user.name}</dd></div>
                  <div><dt className="text-muted-foreground">البريد الإلكتروني</dt><dd className="break-all"><bdi>{user.email}</bdi></dd></div>
                </dl>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>المظهر</CardTitle></CardHeader>
              <CardContent className="flex items-center justify-between gap-4">
                <Label htmlFor="dark-mode" className="flex items-center gap-2">
                  {theme === "dark" ? <Moon size={18} /> : <Sun size={18} />} الوضع الداكن
                </Label>
                <Switch id="dark-mode" checked={theme === "dark"} onCheckedChange={toggleTheme} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>تنبيهات المواعيد</CardTitle>
                <CardDescription>تظهر التنبيهات داخل أجندة المحامي فقط. لا تُرسل رسائل أو إشعارات خارج الموقع.</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
