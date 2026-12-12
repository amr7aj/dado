"use client"

import { useEffect, useState } from "react"
import { BellRing } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { disablePush, enablePush, pushReady, savedPush, standaloneRequired } from "@/lib/push-browser"

export function PushSettings({ userId }: { userId: string }) {
  const [status, setStatus] = useState<"loading" | "unavailable" | "install-first" | "blocked" | "on" | "off">("loading")
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  useEffect(() => {
    let current = true
    if (standaloneRequired()) setStatus("install-first")
    else if (!pushReady()) setStatus("unavailable")
    else if (Notification.permission === "denied") setStatus("blocked")
    else void savedPush(userId).then(on => { if (current) setStatus(on ? "on" : "off") })
      .catch(() => { if (current) { setMessage("تعذّر فحص حالة التنبيهات. جرّب تحديث الصفحة."); setStatus("unavailable") } })
    return () => { current = false }
  }, [userId])

  async function toggle() {
    if (pending) return
    setPending(true)
    setMessage("")
    try {
      if (status === "on") { await disablePush(userId); setStatus("off"); return }
      // Must be invoked from the user's direct click, before a network round trip.
      const permission = await Notification.requestPermission()
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "blocked" : "off")
        setMessage("لم تُمنح صلاحية التنبيهات لهذا الجهاز.")
        return
      }
      await enablePush(userId, permission)
      setStatus("on")
    } catch { setMessage("تعذّر تحديث التنبيهات. تحقّق من الاتصال وجرّب مرة أخرى.") }
    finally { setPending(false) }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><BellRing size={18} /> تنبيهات المواعيد على الجهاز</CardTitle>
        <CardDescription>تذكير قبل الموعد بنحو 30 دقيقة حسب توقيت هذا الجهاز. ما بيظهر اسم الموكّل أو القضية على شاشة القفل.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {status === "loading" && <p role="status" className="text-sm text-muted-foreground">جارٍ التحقق من إعدادات الجهاز…</p>}
        {status === "unavailable" && <p className="text-sm text-muted-foreground">التنبيهات على الجهاز غير متاحة حالياً. تنبيهات الأجندة داخل التطبيق تظل متاحة.</p>}
        {status === "install-first" && <p className="text-sm text-muted-foreground">على iPhone أو iPad: افتح الموقع في Safari، ثم شارك ← إضافة إلى الشاشة الرئيسية وافتح التطبيق منها.</p>}
        {status === "blocked" && <p className="text-sm text-muted-foreground">التنبيهات محظورة. اسمح بها من إعدادات الموقع في المتصفح، ثم حدّث الصفحة.</p>}
        {(status === "on" || status === "off") &&
          <Button type="button" disabled={pending} onClick={toggle} variant={status === "on" ? "outline" : "default"}>
            {pending ? "جارٍ الحفظ…" : status === "on" ? "إيقاف تنبيهات هذا الجهاز" : "تفعيل التنبيهات على هذا الجهاز"}
          </Button>}
        {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
      </CardContent>
    </Card>
  )
}
