"use client"

import { AuthShell } from "@/components/auth-shell"
import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function PasswordPage() {
  const { sendReset, configured, isLoading } = useAuth()
  const [value, setValue] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const available = configured

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!available || busy) return
    setBusy(true)
    const result = await sendReset(value)
    setBusy(false)
    if (result) {
      setValue("")
      setMessage("إذا كان البريد مسجلاً، سيصلك رابط لتعيين كلمة مرور جديدة.")
    } else setMessage("تعذّر إكمال الطلب. حاول مجدداً.")
  }

  return <AuthShell title="استعادة الحساب" intro="أدخل بريدك لنرسل رابط تعيين كلمة مرور جديدة.">
    {!isLoading && !available && <p role="status">الربط بقاعدة البيانات غير متاح حالياً.</p>}
    <form onSubmit={submit} className="space-y-4">
      <Label htmlFor="value">البريد الإلكتروني</Label>
      <Input required id="value" type="email" autoComplete="email"  value={value} onChange={(e) => setValue(e.target.value)} />
      <Button disabled={!available || busy} type="submit">إرسال رابط الاستعادة</Button>
    </form>
    {message && <p role="status">{message}</p>}
    <Link href="/" className="block text-sm underline">العودة لتسجيل الدخول</Link>
  </AuthShell>
}
