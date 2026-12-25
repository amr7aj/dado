import type React from "react"
import type { Metadata } from "next"
import { AuthProvider } from "@/lib/auth-context"
import { InstallApp } from "@/components/install-app"
import { ThemeProvider } from "@/lib/theme-context"
import "./globals.css"
import "./motion.css"
import "./redesign.css"
import "./atelier.css"
import { MahdarOpening } from "@/components/mahdar-opening"
import { SaveFeedbackLayer } from "@/components/save-feedback"

export const metadata: Metadata = {
  title: { default: "مَحضر | المكتب القانوني", template: "%s | مَحضر" },
  applicationName: "مَحضر",
  appleWebApp: { capable: true, title: "مَحضر", statusBarStyle: "default" },
  icons: {
    apple: [{ url: "/assets/brand/icons-v2/apple-180.png", sizes: "180x180", type: "image/png" }],
    icon: [{ url: "/assets/brand/icons-v2/favicon-32.png", sizes: "32x32", type: "image/png" }, { url: "/assets/brand/icons-v2/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/assets/brand/icons-v2/favicon-32.png",
  },
  description: "مساحة عمل عربية لإدارة القضايا والجلسات والمهام اليومية للمكتب القانوني",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Reem+Kufi:wght@500;700&display=swap" />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <AuthProvider>
            {children}
            <InstallApp />
            <SaveFeedbackLayer />
            <MahdarOpening />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
