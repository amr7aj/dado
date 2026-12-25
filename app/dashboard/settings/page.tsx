"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Moon, Settings2, Sun } from "lucide-react"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardHeader } from "@/components/dashboard-header"
import { OfficePageHero } from "@/components/office-page-hero"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { useAuth } from "@/lib/auth-context"
import { PasskeyEnrollment } from "@/components/mahdar-passkeys"
import { PushSettings } from "@/components/push-settings"
import { useTheme } from "@/lib/theme-context"

export default function SettingsPage() {
  const { user, isLoading, sendReset } = useAuth()
  const [resetNote, setResetNote] = useState("")
  const [resetBusy, setResetBusy] = useState(false)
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
        <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
          <OfficePageHero title="الإعدادات" eyebrow="تخصيص مساحة العمل" description="اضبط المظهر وتنبيهات الجهاز وتحقق من حساب المكتب." icon={Settings2} tone="jade" />
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>حساب المكتب</CardTitle>
                <CardDescription>تُحفظ السجلات على الخادم وتظهر عند فتح حسابك على جهاز آخر.</CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-2 text-sm">
                  <div><dt className="text-muted-foreground">الاسم</dt><dd>{user.name}</dd></div>
                  <div><dt className="text-muted-foreground">البريد الإلكتروني</dt><dd className="break-all"><bdi>{user.email}</bdi></dd></div>
                </dl>
              </CardContent>
            </Card>
            <Card>
            <CardHeader><CardTitle>كلمة المرور</CardTitle><CardDescription>يصلك رابط التغيير على بريد الحساب.</CardDescription></CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" disabled={resetBusy || !user.email} onClick={async () => { if (resetBusy) return; setResetBusy(true); setResetNote(""); try { setResetNote(await sendReset(user.email) ? "أُرسل الرابط. تحقّق من بريدك." : "تعذّر الإرسال. حاول لاحقاً.") } catch { setResetNote("تعذّر الإرسال. حاول لاحقاً.") } finally { setResetBusy(false) } }}>{resetBusy ? "جارٍ الإرسال…" : "إرسال رابط التغيير"}</Button>
              <p role="status" className="text-sm">{resetNote}</p>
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
            <Card><CardHeader><CardTitle>تطبيق مَحضر</CardTitle><CardDescription>ثبّت التطبيق للوصول السريع من جهازك.</CardDescription></CardHeader><CardContent><div id="mahdar-install-slot" /></CardContent></Card>
            <PushSettings userId={user.id} />
            <PasskeyEnrollment />
          </div>
        </main>
      </div>
    </div>
  )
}
