import type React from "react"
import type { Metadata, Viewport } from "next"
import { INSTALL_BOOTSTRAP } from "@/lib/pwa-install"
import { AuthProvider } from "@/lib/auth-context"
import { InstallApp } from "@/components/install-app"
import { ThemeProvider } from "@/lib/theme-context"
import "./globals.css"
import "./motion.css"
import "./redesign.css"
import "./atelier.css"
import { MahdarOpening } from "@/components/mahdar-opening"
import { SaveFeedbackLayer } from "@/components/save-feedback"

export const viewport: Viewport = { themeColor: "#064e46" }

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
  metadataBase: new URL("https://mahdar-office.vercel.app"),
  openGraph: {
    title: "مَحضر | المكتب القانوني",
    description: "قضاياك وجلساتك ومهامك في مكان واحد. مساحة عمل عربية للمكتب القانوني.",
    url: "/",
    siteName: "مَحضر",
    locale: "ar_SY",
    type: "website",
    images: [{ url: "/assets/brand/mahdar-share-v1.png", width: 1200, height: 630, alt: "شعار مَحضر — مساحة المكتب القانوني" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "مَحضر | المكتب القانوني",
    description: "قضاياك وجلساتك ومهامك في مكان واحد.",
    images: ["/assets/brand/mahdar-share-v1.png"],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script id="mahdar-install-bootstrap" dangerouslySetInnerHTML={{ __html: INSTALL_BOOTSTRAP }} />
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
