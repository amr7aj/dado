"use client"

import { AuthShell } from "@/components/auth-shell"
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
    <AuthShell title="الدخول إلى مَحضر" intro="أدخل بريدك وكلمة المرور لمتابعة عمل المكتب.">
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
        </AuthShell>
  )
}
