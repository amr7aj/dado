"use client"

import { useEffect, Suspense, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { AppointmentsProvider } from "@/lib/appointments-context"
import { DataProvider } from "@/lib/data-context"

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, isLoading, recovering } = useAuth()
  const router = useRouter()
  useEffect(() => {
    if (recovering) router.replace("/reset-password")
    else if (!isLoading && !user) router.replace("/")
  }, [router, user, isLoading, recovering])
  if (isLoading || !user || recovering) return <p role="status" className="p-6">جارٍ فتح أجندة المكتب…</p>
  return <Suspense fallback={<p role="status" className="p-6">جارٍ تحميل الصفحة…</p>}>
    <AppointmentsProvider><DataProvider>{children}</DataProvider></AppointmentsProvider>
  </Suspense>
}
