"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { MahdarContour } from "@/components/mahdar-contour"
import { PasskeySignIn } from "@/components/mahdar-passkeys"
import { MahdarMark } from "@/components/mahdar-mark"
import { AuthBackground } from "@/components/auth-background"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Mail, Lock, AlertCircle, Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import styles from "@/components/mahdar-opening.module.css"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [passkeyPending, setPasskeyPending] = useState(false)
  const [enteringOffice, setEnteringOffice] = useState(false)
  const { login, user, configured, recovering, isLoading: checkingSession } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (recovering) router.replace("/reset-password")
    else if (user) router.replace("/dashboard")
  }, [user, router, recovering])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading || passkeyPending || enteringOffice || checkingSession) return
    setError("")
    setIsLoading(true)

    if (!email.trim() || !password) {
      setError("يرجى ملء جميع الحقول")
      setIsLoading(false)
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email.trim())) {
      setError("يرجى إدخال بريد إلكتروني صحيح")
      setIsLoading(false)
      return
    }

    const result = await login(email.trim(), password)
    if (result === "signed-in") {
      setEnteringOffice(true)
      return
    }
    if (result === "confirm-email") setError("افتح رابط تأكيد البريد قبل تسجيل الدخول.")
    if (result === "failed") setError("تعذّر الدخول. تأكّد من البريد وكلمة المرور والاتصال.")

    setIsLoading(false)
  }

  return (
    <main className="grid min-h-screen items-center px-4 py-8 pb-24 md:px-8 lg:py-12">
      <AuthBackground />

      <div className="mx-auto grid w-full mahdar-auth-paper max-w-6xl items-stretch overflow-hidden rounded-2xl border bg-card lg:min-h-[36rem] lg:grid-cols-[1.05fr_1fr]">
      <section className="mahdar-cover relative hidden min-w-0 overflow-hidden flex-col items-start justify-between px-10 py-10 lg:flex xl:px-12">
        <MahdarContour />
        <MahdarMark className="size-14 rounded-xl border border-[#91bd9f]/55" />
        <div>
          <p className="mb-3 text-sm font-semibold text-[#f4d8a2]">مساحة المكتب القانوني</p>
          <p className="text-[clamp(3.2rem,7vw,5.25rem)] font-bold leading-tight">مَحضر</p>
          <p className="mt-4 max-w-sm text-base font-medium leading-8 text-[#deeee2]">ملفات القضايا، مواعيد الجلسات، ومهام المتابعة. كل ما يحتاجه يوم المكتب في مكان واحد.</p>
        </div>
        <div className="mt-8 flex w-full flex-wrap gap-2 border-t border-[#8cb59d]/45 pt-5 text-xs font-semibold text-[#f9f2d9]">
          <span className="rounded-full border border-[#8cb59d]/45 bg-[#0a332b]/70 px-3 py-2">ملفات القضايا</span>
          <span className="rounded-full border border-[#8cb59d]/45 bg-[#0a332b]/70 px-3 py-2">جلسات المحكمة</span>
          <span className="rounded-full border border-[#8cb59d]/45 bg-[#0a332b]/70 px-3 py-2">متابعة المكتب</span>
        </div>
      </section>
      <Card className="w-full justify-center rounded-none border-0 !shadow-none px-2 py-7 sm:px-7 lg:py-8">
        <CardHeader className="gap-3 text-start">
          <MahdarMark className="mb-1 size-13 lg:hidden" />
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground"><span className="size-1.5 rounded-full bg-current" aria-hidden /> بوابة المكتب</p>
          <h1 className="text-(length:--mahdar-headline) font-bold leading-tight text-foreground">الدخول إلى مَحضر</h1>
          <CardDescription className="text-sm leading-6 sm:text-base">
            تابع مواعيد الجلسات والقضايا والمهام من مكان واحد
          </CardDescription>

        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} aria-busy={isLoading || enteringOffice} className={styles.signInForm + " space-y-4 sm:space-y-5"}>
            {!checkingSession && !configured && <p role="status" className="rounded border border-border p-3 text-sm">لم يكتمل ربط قاعدة البيانات بعد.</p>}
            {error && (
              <div role="alert" className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 duration-300">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            <div className="space-y-2 duration-500">
              <Label htmlFor="email" className="text-base">
                البريد الإلكتروني
              </Label>
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground transition-colors" />
                <Input
                  id="email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.trim())}
                  className="pr-10 h-12 text-base transition-colors "
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2 duration-500 delay-100">
              <Label htmlFor="password" className="text-base">
                كلمة المرور
              </Label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground transition-colors" />
                <Input
                  id="password"
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10 pl-10 h-12 text-base transition-colors "
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground rounded p-1 transition-colors focus-visible:outline-2 focus-visible:outline-ring"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className={styles.submit + " w-full text-base"}
              disabled={passkeyPending || isLoading || enteringOffice || checkingSession || !configured}
            >
              <span className={styles.submitStatus}>
                {(isLoading || enteringOffice) && <span className={styles.spinner} aria-hidden="true" />}
                {enteringOffice ? "فتح لوحة المكتب…" : isLoading ? "التحقق من بيانات الدخول…" : "تسجيل الدخول"}
              </span>
            </Button>

            <div className="text-center pt-2 duration-500 delay-300">
              <p className="text-sm text-muted-foreground">
                ليس لديك حساب؟{" "}
                <Link
                  href="/signup"
                  className="text-primary hover:text-primary/85 font-semibold underline-offset-4 hover:underline transition-colors"
                >
                  إنشاء حساب جديد
                </Link>
              </p>
            </div>
          </form>
          <PasskeySignIn disabled={isLoading || enteringOffice || checkingSession || recovering || !configured} onPendingChange={setPasskeyPending} />
          <p role="status" className="sr-only">{enteringOffice ? "تم تسجيل الدخول. جارٍ فتح لوحة المكتب." : isLoading ? "جارٍ التحقق من بيانات الدخول." : ""}</p>
          <Link href="/forgot-password" className="mt-4 block text-center text-sm underline">نسيت كلمة المرور؟</Link>
        </CardContent>
      </Card>
      </div>
    </main>
  )
}
