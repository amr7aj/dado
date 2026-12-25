"use client"

import { AuthShell } from "@/components/auth-shell"
import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function PasswordPage() {
  const { finishReset, recovering, isLoading } = useAuth()
  const [value, setValue] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const available = recovering

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!available || busy) return
    setBusy(true)
    const result = await finishReset(value)
    setBusy(false)
    if (result) {
      setValue("")
      setMessage("تم تغيير كلمة المرور.")
    } else setMessage("تعذّر إكمال الطلب. حاول مجدداً.")
  }

  return <AuthShell title="تعيين كلمة مرور جديدة" intro="اختر كلمة مرور لا تستخدمها في موقع آخر.">
    {!isLoading && !available && <p role="status">افتح رابط الاستعادة الصالح المرسل إلى بريدك أولاً.</p>}
    <form onSubmit={submit} className="space-y-4">
      <Label htmlFor="value">كلمة مرور جديدة (8 أحرف على الأقل)</Label>
      <Input required id="value" type="password" autoComplete="new-password" minLength={8} value={value} onChange={(e) => setValue(e.target.value)} />
      <Button disabled={!available || busy} type="submit">حفظ كلمة المرور</Button>
    </form>
    {message && <p role="status">{message}</p>}
    <Link href="/" className="block text-sm underline">العودة لتسجيل الدخول</Link>
  </AuthShell>
}
