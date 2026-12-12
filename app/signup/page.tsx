"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { MahdarContour } from "@/components/mahdar-contour"
import { MahdarMark } from "@/components/mahdar-mark"
import { AuthBackground } from "@/components/auth-background"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Mail, Lock, User, AlertCircle, Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

export default function SignupPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { signup, user, configured, isLoading: checkingSession, recovering } = useAuth()
  const [submitted, setSubmitted] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (recovering) router.replace("/reset-password")
    else if (user) router.replace("/dashboard")
  }, [user, router, recovering])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("يرجى ملء جميع الحقول")
      setIsLoading(false)
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email.trim())) {
      setError("يرجى إدخال بريد إلكتروني صحيح (مثال: name@gmail.com)")
      setIsLoading(false)
      return
    }

    if (password !== confirmPassword) {
      setError("كلمة المرور غير متطابقة")
      setIsLoading(false)
      return
    }

    if (password.length < 8) {
      setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل")
      setIsLoading(false)
      return
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("كلمة المرور طويلة جداً. جرّب كلمة أقصر.")
      setIsLoading(false)
      return
    }

    const result = await signup(name.trim(), email.trim(), password)
    if (result === "confirm-email") {
      setSubmitted(true)
      setPassword("")
      setConfirmPassword("")
    }
    if (result === "email-invalid") setError("لم يقبل النظام هذا البريد. أدخل عنوان بريدك الكامل الذي يمكنك فتحه واستلام رسالة التأكيد عليه.")
    if (result === "email-not-authorized") setError("التسجيل التجريبي متاح حالياً بالبريد الموثّق لصاحب المشروع. استخدم هذا البريد أو تواصل مع المسؤول.")
    if (result === "rate-limited") setError("حاولت التسجيل عدة مرات. انتظر قليلاً ثم جرّب من جديد.")
    if (result === "password-invalid") setError("كلمة المرور لا تستوفي الشروط. اختر كلمة جديدة من 8 أحرف على الأقل.")
    if (result === "failed") setError("تعذّر إنشاء الحساب الآن. حاول لاحقاً.")

    setIsLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 pb-24 md:px-8">
      <AuthBackground />

      <Card className="mahdar-auth-paper w-full max-w-xl overflow-hidden rounded-[1.4rem] p-0">
        <CardHeader className="mahdar-cover relative overflow-hidden gap-2.5 px-5 py-5 text-start sm:px-7 sm:py-6">
          <MahdarContour />
          <MahdarMark className="mb-1 size-11 rounded-xl border border-[#91bd9f]/55" />
          <p className="text-xs font-bold text-[#f4d8a2]">مَحضر | المكتب القانوني</p>
          <h1 className="text-[clamp(1.6rem,4vw,2.25rem)] font-bold leading-tight text-[#fff9eb]">إنشاء حساب جديد</h1>
          <CardDescription className="text-sm leading-6 text-[#deeee2]">
            استخدم بريداً تملك الوصول إليه لتأكيد حسابك.
          </CardDescription>
        </CardHeader>

        <CardContent className="px-5 pt-1 pb-6 sm:px-7">
          {submitted ? <p role="status" className="rounded border border-border p-3 text-sm">إذا كان البريد صالحاً للتسجيل، ستصلك رسالة التأكيد. افتح الرابط فيها لإكمال إنشاء الحساب.</p> : <form onSubmit={handleSubmit} className="space-y-4">
            {!checkingSession && !configured && <p role="status" className="rounded border p-3 text-sm">لم يكتمل ربط قاعدة البيانات بعد.</p>}
            {error && (
              <div role="alert" className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 duration-300">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            <div className="space-y-2 duration-500 delay-75">
              <Label htmlFor="name" className="text-base">
                الاسم الكامل
              </Label>
              <div className="relative">
                <User className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground transition-colors" />
                <Input
                  id="name"
                  autoComplete="name"
                  type="text"
                  placeholder="أحمد محمد"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pr-10 h-11 text-base transition-colors "
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2 duration-500 delay-150">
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
                  className="pr-10 h-11 text-base transition-colors "
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2 duration-500 delay-200">
              <Label htmlFor="password" className="text-base">
                كلمة المرور
              </Label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground transition-colors" />
                <Input
                  id="password"
                  autoComplete="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10 pl-10 h-11 text-base transition-colors "
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="إظهار أو إخفاء كلمة المرور"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground rounded p-1 transition-colors focus-visible:outline-2 focus-visible:outline-ring"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-2 duration-500 delay-250">
              <Label htmlFor="confirmPassword" className="text-base">
                تأكيد كلمة المرور
              </Label>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground transition-colors" />
                <Input
                  id="confirmPassword"
                  autoComplete="new-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pr-10 pl-10 h-11 text-base transition-colors "
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label="إظهار أو إخفاء كلمة المرور"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground rounded p-1 transition-colors focus-visible:outline-2 focus-visible:outline-ring"
                  disabled={isLoading}
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full text-base"
              disabled={isLoading}
            >
              {isLoading ? "جاري إنشاء الحساب..." : "إنشاء حساب"}
            </Button>

            <div className="text-center pt-2 duration-500 delay-400">
              <p className="text-sm text-muted-foreground">
                لديك حساب بالفعل؟{" "}
                <Link
                  href="/"
                  className="text-primary hover:text-primary/85 font-semibold underline-offset-4 hover:underline transition-colors"
                >
                  تسجيل الدخول
                </Link>
              </p>
            </div>
          </form>}
        </CardContent>
      </Card>
    </div>
  )
}
