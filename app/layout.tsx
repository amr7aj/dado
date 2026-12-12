import type React from "react"
import type { Metadata } from "next"
import { AuthProvider } from "@/lib/auth-context"
import { InstallApp } from "@/components/install-app"
import { ThemeProvider } from "@/lib/theme-context"
import "./globals.css"

export const metadata: Metadata = {
  title: "أجندة المحامي - Lawyer Agenda",
  appleWebApp: { capable: true, title: "دادو", statusBarStyle: "default" },
  icons: { apple: "/icons/192", icon: "/icons/192" },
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
            {children}
            <InstallApp />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
