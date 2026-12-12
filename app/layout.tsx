import type React from "react"
import type { Metadata } from "next"
import { AuthProvider } from "@/lib/auth-context"
import { InstallApp } from "@/components/install-app"
import { ThemeProvider } from "@/lib/theme-context"
import "./globals.css"

export const metadata: Metadata = {
  title: { default: "مَحضر | المكتب القانوني", template: "%s | مَحضر" },
  applicationName: "مَحضر",
  appleWebApp: { capable: true, title: "مَحضر", statusBarStyle: "default" },
  icons: { apple: "/icons/192?v=jade-1", icon: "/icons/192?v=jade-1" },
  description: "مساحة عمل عربية لإدارة القضايا والجلسات والمهام اليومية للمكتب القانوني",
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
