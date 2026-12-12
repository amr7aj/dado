"use client"

import { useEffect, Suspense, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { AppointmentsProvider } from "@/lib/appointments-context"
import { DataProvider } from "@/lib/data-context"
import { WorkspaceSkeleton } from "@/components/workspace-skeleton"
import { MahdarOnboarding } from "@/components/mahdar-onboarding"
import { DeadlineAlert } from "@/components/deadline-alert"

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, isLoading, recovering } = useAuth()
  const router = useRouter()
  useEffect(() => {
    if (recovering) router.replace("/reset-password")
    else if (!isLoading && !user) router.replace("/")
  }, [router, user, isLoading, recovering])
  if (isLoading || !user || recovering) return <WorkspaceSkeleton />
  return <Suspense fallback={<WorkspaceSkeleton />}>
    <AppointmentsProvider><DataProvider><DeadlineAlert />{children}<MahdarOnboarding accountId={user.id} /></DataProvider></AppointmentsProvider>
  </Suspense>
}
