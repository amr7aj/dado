"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { MahdarMark } from "@/components/mahdar-mark"
import { AuthBackground } from "@/components/auth-background"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Mail, Lock, AlertCircle, Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { login, user, configured, recovering, isLoading: checkingSession } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (recovering) router.replace("/reset-password")
    else if (user) router.replace("/dashboard")
  }, [user, router, recovering])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    if (!email || !password) {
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
    if (result === "confirm-email") setError("افتح رابط تأكيد البريد قبل تسجيل الدخول.")
    if (result === "failed") setError("تعذّر الدخول. تأكّد من البريد وكلمة المرور والاتصال.")

    setIsLoading(false)
  }

  return (
    <main className="grid min-h-screen items-center px-4 py-8 pb-24 md:px-8 lg:py-12">
      <AuthBackground />

      <div className="mx-auto grid w-full max-w-5xl items-stretch overflow-hidden rounded-2xl border bg-card lg:grid-cols-[1fr_1.04fr]">
      <section className="mahdar-cover hidden min-w-0 flex-col items-start justify-between px-10 py-10 lg:flex">
        <MahdarMark className="size-14 rounded-[11px] border border-[#57716b]" />
        <div>
          <p className="mb-3 text-sm font-semibold tracking-wide text-[#ecd4a7]">مساحة المكتب القانوني</p>
          <p className="text-5xl font-bold leading-tight">مَحضر</p>
          <p className="mt-4 max-w-sm text-base leading-8 text-[#d3e2dd]">ملفات القضايا، مواعيد الجلسات، ومهام المتابعة. كل ما يحتاجه يوم المكتب في مكان واحد.</p>
        </div>
        <p className="mt-8 border-t border-[#57716b] pt-4 text-sm text-[#d3e2dd]">مواعيدك وسجلاتك مرتبطة بحساب مكتبك.</p>
      </section>
      <Card className="w-full border-0 shadow-none sm:px-7 lg:rounded-none lg:py-5">
        <CardHeader className="space-y-2.5 text-start">
          <MahdarMark className="mb-2 size-12 lg:hidden" />
          <h1 className="text-3xl font-bold text-primary">الدخول إلى مَحضر</h1>
          <CardDescription className="text-base duration-700 delay-100">
            تابع مواعيد الجلسات والقضايا والمهام من مكان واحد
          </CardDescription>

        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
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
                  placeholder="lawyer@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.trim())}
                  className="pr-10 h-12 text-base transition-all duration-300 focus:scale-[1.02]"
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
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10 pl-10 h-12 text-base transition-all duration-300 focus:scale-[1.02]"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-all duration-300 hover:scale-110"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 text-base font-semibold bg-secondary hover:bg-secondary/90 text-secondary-foreground shadow-lg hover:shadow-xl transition-all duration-300 duration-500 delay-200"
              disabled={isLoading}
            >
              {isLoading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
            </Button>

            <div className="text-center pt-2 duration-500 delay-300">
              <p className="text-sm text-muted-foreground">
                ليس لديك حساب؟{" "}
                <Link
                  href="/signup"
                  className="text-secondary hover:text-secondary/80 font-semibold underline-offset-4 hover:underline transition-all duration-300"
                >
                  إنشاء حساب جديد
                </Link>
              </p>
            </div>
          </form>
          <Link href="/forgot-password" className="mt-4 block text-center text-sm underline">نسيت كلمة المرور؟</Link>
        </CardContent>
      </Card>
      </div>
    </main>
  )
}
