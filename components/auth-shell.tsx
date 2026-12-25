"use client"

import { useTheme } from "@/lib/theme-context"
import { Sun, Moon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"
import { MahdarMark } from "@/components/mahdar-mark"

/** مدخل موحّد لشاشات الحساب: النموذج أولاً على الهاتف، وغلاف ملف بجانبه على الشاشات الواسعة. */
export function AuthShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  const home = usePathname() === "/"
  const [started, setStarted] = useState(false)
  useEffect(() => { try { if (sessionStorage.getItem("mahdar-started")) setStarted(true) } catch {} }, [])
  const start = () => { setStarted(true); try { sessionStorage.setItem("mahdar-started", "1") } catch {} }
  return <main className="auth" data-intro={home && !started ? "" : undefined} data-home={home ? "" : undefined}>
    <aside className="auth-cover">
      <MahdarMark className="size-14" />
      <div>
        <p className="auth-brand">مَحضر</p>
        <p className="auth-line">ملفات القضايا، مواعيد الجلسات، ومهام المكتب في سجل واحد.</p>
      </div>
      <ul className="auth-features">
        {[["إدارة القضايا", "ملف لكل قضية: الموكّل والمحكمة والمرفقات والتسلسل الزمني."], ["الجلسات والمواعيد", "أجندة يومية وأسبوعية وشهرية مع التنبيهات."], ["حاسبة المهل", "احسب آخر يوم للمهلة وتابعه مع مهام المكتب."], ["الأتعاب والدفعات", "المتفق عليه والمقبوض والمتبقي لكل قضية."]].map(([name, text]) => <li key={name}><h2>{name}</h2><p>{text}</p></li>)}
      </ul>
      {home && <button type="button" className="auth-start" onClick={start}>ابدأ الآن</button>}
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
