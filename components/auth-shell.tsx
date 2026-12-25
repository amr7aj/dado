"use client"

import { useTheme } from "@/lib/theme-context"
import { Sun, Moon } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { MahdarMark } from "@/components/mahdar-mark"

/** مدخل موحّد لشاشات الحساب: النموذج أولاً على الهاتف، وغلاف ملف بجانبه على الشاشات الواسعة. */
export function AuthShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  return <main className="auth">
    <aside className="auth-cover">
      <MahdarMark className="size-14" />
      <div>
        <p className="auth-brand">مَحضر</p>
        <p className="auth-line">ملفات القضايا، مواعيد الجلسات، ومهام المكتب في سجل واحد.</p>
      </div>
    </aside>
    <section className="auth-form">
      <div className="w-full max-w-sm space-y-5">
        <div className="flex justify-end"><button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm focus-visible:outline-2" onClick={toggleTheme} aria-label={theme === "dark" ? "تفعيل المظهر الفاتح" : "تفعيل المظهر الداكن"}>{theme === "dark" ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}{theme === "dark" ? "فاتح" : "داكن"}</button></div>
        <Link href="/" className="flex items-center gap-2 font-bold lg:hidden"><MahdarMark className="size-10" /> مَحضر</Link>
        <header><h1 className="text-2xl font-bold">{title}</h1><p className="mt-1 text-sm leading-7 text-muted-foreground">{intro}</p></header>
        {children}
      </div>
    </section>
  </main>
}
