import type React from "react"
import type { Metadata } from "next"
import { AuthProvider } from "@/lib/auth-context"
import { AppointmentsProvider } from "@/lib/appointments-context"
import { DataProvider } from "@/lib/data-context"
import { ThemeProvider } from "@/lib/theme-context"
import "./globals.css"

export const metadata: Metadata = {
  title: "أجندة المحامي - Lawyer Agenda",
  description: "نظام إدارة المواعيد والجلسات القانونية",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          <AuthProvider>
            <AppointmentsProvider>
              <DataProvider>{children}</DataProvider>
            </AppointmentsProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
