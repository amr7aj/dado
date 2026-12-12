"use client"

import { KeyRound } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/lib/auth-context"
import { getSupabase, passkeysEnabled } from "@/lib/supabase"

type State = "idle" | "running" | "success" | "failed" | "unavailable"
type Mode = "signin" | "enroll"

function useWebAuthn(mode: Mode) {
  const [supported, setSupported] = useState(false)
  const [state, setState] = useState<State>("idle")
  const inFlight = useRef<AbortController | null>(null)

  useEffect(() => {
    if (passkeysEnabled && window.isSecureContext && typeof PublicKeyCredential !== "undefined" &&
      typeof navigator.credentials?.get === "function" && typeof navigator.credentials?.create === "function") {
      setSupported(true)
    }
    return () => inFlight.current?.abort()
  }, [])

  async function run(onPendingChange?: (pending: boolean) => void) {
    if (!passkeysEnabled || !supported || inFlight.current) return
    const db = getSupabase()
    if (!db) {
      setState("unavailable")
      return
    }
    const controller = inFlight.current = new AbortController()
    setState("running")
    onPendingChange?.(true)
    try {
      // Only Supabase's verified ceremony can enroll a credential or create a login session.
      const options = { signal: controller.signal }
      if (mode === "signin") {
        const { data, error } = await db.auth.signInWithPasskey({ options })
        if (controller.signal.aborted) return
        if (error?.code === "passkey_disabled") setState("unavailable")
        else if (error || !data?.session) setState("failed")
        // AuthProvider observes the genuine session; LoginPage handles dashboard routing.
        else setState("success")
      } else {
        const { data, error } = await db.auth.registerPasskey({ options })
        if (controller.signal.aborted) return
        if (error?.code === "passkey_disabled") setState("unavailable")
        else if (error || !data) setState("failed")
        else setState("success")
      }
    } catch {
      if (!controller.signal.aborted) setState("failed")
    } finally {
      if (inFlight.current === controller) inFlight.current = null
      onPendingChange?.(false)
    }
  }

  return { supported, state, run }
}

export function PasskeySignIn({ disabled = false, onPendingChange }: {
  disabled?: boolean
  onPendingChange?: (pending: boolean) => void
}) {
  const { supported, state, run } = useWebAuthn("signin")
  if (!passkeysEnabled || !supported) return null

  return (
    <div className="space-y-2">
      <Button type="button" className="w-full" variant="outline" onClick={() => void run(onPendingChange)}
        disabled={disabled || state === "running" || state === "success"}>
        <KeyRound aria-hidden="true" size={18} />
        {state === "running" ? "جارٍ التحقق…" : "الدخول بمفتاح مرور"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">قد يطلب جهازك بصمة أو تعرّفاً على الوجه أو رمز قفل الجهاز.</p>
      {state === "success" && <p role="status" className="text-center text-sm">جارٍ فتح مساحة المكتب…</p>}
      {state === "unavailable" && <p role="alert" className="text-sm">مفاتيح المرور غير مفعّلة هنا. سجّل الدخول بكلمة المرور.</p>}
      {state === "failed" && <p role="alert" className="text-sm">لم يكتمل الدخول بمفتاح المرور. جرّب مجدداً أو استخدم كلمة المرور.</p>}
    </div>
  )
}

export function PasskeyEnrollment() {
  const { user, recovering } = useAuth()
  if (!passkeysEnabled || !user || recovering) return null
  return <EnrollmentForCurrentAccount key={user.id} />
}

function EnrollmentForCurrentAccount() {
  const { supported, state, run } = useWebAuthn("enroll")
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><KeyRound aria-hidden="true" size={18} /> مفاتيح المرور</CardTitle>
        <CardDescription>يمكنك إضافة طريقة دخول اختيارية. يختار الجهاز التحقق بالبصمة أو الوجه أو رمز القفل أو مفتاح أمان، حسب إعداداته. تبقى كلمة المرور متاحة.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {!supported ? <p role="status" className="text-sm">مفتاح المرور غير متاح في هذا المتصفح أو على هذا الاتصال.</p> : (
          <Button type="button" variant="outline" onClick={() => void run()} disabled={state === "running"}>
            {state === "running" ? "جارٍ التحقق…" : "إضافة مفتاح مرور"}
          </Button>
        )}
        {state === "success" && <p role="status" className="text-sm">أُضيف مفتاح المرور إلى حسابك.</p>}
        {state === "unavailable" && <p role="alert" className="text-sm">مفاتيح المرور غير مفعّلة في خدمة تسجيل الدخول.</p>}
        {state === "failed" && <p role="alert" className="text-sm">لم تكتمل الإضافة. تأكد من تسجيل دخولك وتأكيد بريدك، ثم حاول مجدداً.</p>}
      </CardContent>
    </Card>
  )
}
