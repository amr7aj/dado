"use client"

import { useEffect, useRef, useState } from "react"
import { CalendarDays, FolderOpen, Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MahdarMark } from "@/components/mahdar-mark"
import styles from "./mahdar-opening.module.css"

const remembered = new Set<string>()
const steps = [
  {
    title: "ابدأ بملف قضية",
    description: "أضف الموكّل ثم افتح ملف القضية. تحت كل ملف بتلاقي التسلسل الزمني والأرشيف والأتعاب، وما بتحتاج توزّع الشغل بين الشاشات.",
    nextTip: "من العملاء أضِف الموكّل، ثم «القضايا ← إضافة قضية».",
    Icon: FolderOpen,
  },
  {
    title: "رتّب يوم المكتب",
    description: "سجّل الجلسة أو الموعد بالأجندة، وحدّد الموعد النهائي للمهام المهمة. عرض اليوم والأسبوع بيخلّيك تشوف الأقرب أولاً.",
    nextTip: "اعمل أول موعد من «الأجندة ← موعد جديد».",
    Icon: CalendarDays,
  },
  {
    title: "خلّي التذكير على اختيارك",
    description: "إذا بدك تنبيه عالجهاز، فعّله من الإعدادات بعد ما تثبّت مَحضر. ما منطلب إذن الإشعارات إلا إذا انت اخترت تفعيلها.",
    nextTip: "من الإعدادات، راجع خيارات الإشعارات حسب جهازك.",
    Icon: Bell,
  },
] as const

async function completionKey(accountId: string) {
  // Persist the completion bit under an opaque key; never put the account ID itself in storage.
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("mahdar-onboarding-v1:" + accountId))
  return "mahdar.onboarding.v1." + Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("")
}

export function MahdarOnboarding({ accountId }: { accountId: string }) {
  // Key the inner component so an account switch never reuses a previous account's visible step.
  return <OnboardingGate key={accountId} accountId={accountId} />
}

function OnboardingGate({ accountId }: { accountId: string }) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const storageKey = useRef<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!accountId || remembered.has(accountId)) return
    let active = true
    async function read() {
      try {
        const key = await completionKey(accountId)
        if (!active) return
        storageKey.current = key
        if (localStorage.getItem(key) === "1") {
          remembered.add(accountId)
          return
        }
      } catch { /* Safe fallback: don't persist, but allow a tour in this app session. */ }
      if (active && !remembered.has(accountId)) setOpen(true)
    }
    void read()
    return () => { active = false }
  }, [accountId])

  function finish() {
    remembered.add(accountId)
    try { if (storageKey.current) localStorage.setItem(storageKey.current, "1") } catch { /* Session fallback. */ }
    setOpen(false)
  }

  function go(next: number) {
    setStep(next)
    window.requestAnimationFrame(() => heading.current?.focus())
  }

  const item = steps[step]
  const Icon = item.Icon
  return <Dialog open={open} onOpenChange={(value) => { if (!value) finish() }}>
    <DialogContent dir="rtl" showCloseButton={false}
      className="max-h-[90dvh] w-full min-w-0 overflow-y-auto rounded-2xl p-4 sm:max-w-lg sm:p-6"
      onOpenAutoFocus={(event) => { event.preventDefault(); heading.current?.focus() }}>
      <DialogHeader className="gap-1 border-b pb-3 text-start">
        <MahdarMark className="size-11" />
        <DialogTitle>جولة سريعة في مَحضر</DialogTitle>
        <DialogDescription>3 خطوات لتبدأ يوم المكتب، بدون تغيير أي إعدادات.</DialogDescription>
      </DialogHeader>
      <ol aria-label="تقدّم الجولة" className="grid grid-cols-3 gap-1">
        {steps.map((entry, index) => <li key={entry.title} aria-current={index === step ? "step" : undefined}
          className={"rounded-md border px-1 py-2 text-center text-xs " + (index === step ? "bg-primary font-bold text-primary-foreground" : "text-muted-foreground")}>
          {index + 1} <span className="hidden sm:inline">{["القضايا","الأجندة","التذكير"][index]}</span>
        </li>)}
      </ol>
      <section key={step} className={styles.stepContent + " min-h-40 space-y-3 rounded-xl border bg-muted/35 p-3 sm:p-4"}>
        <Icon className="size-6 text-primary" aria-hidden />
        <h3 ref={heading} tabIndex={-1} className="text-xl font-bold focus:outline-none">{item.title}</h3>
        <p className="text-sm leading-7 text-muted-foreground">{item.description}</p>
        <p className="text-sm font-semibold text-foreground">{item.nextTip}</p>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" className="min-h-11" variant="ghost" onClick={finish}>تخطّي الجولة</Button>
        <div className="flex gap-2">
          {step > 0 && <Button type="button" className="min-h-11" variant="outline" onClick={() => go(step - 1)}>السابق</Button>}
          {step < 2 ? <Button type="button" className="min-h-11" onClick={() => go(step + 1)}>التالي</Button> :
            <Button type="button" className="min-h-11" onClick={finish}>ابدأ العمل</Button>}
        </div>
      </div>
    </DialogContent>
  </Dialog>
}
