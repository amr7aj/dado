"use client"

import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Download, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface InstallEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export function InstallApp() {
  const pathname = usePathname()
  const [install, setInstall] = useState<InstallEvent | null>(null)
  const [standalone, setStandalone] = useState(true)
  const [instructions, setInstructions] = useState(false)

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)")
    const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone
    const refresh = () => setStandalone(mode.matches || iosStandalone === true)
    const capture = (event: Event) => {
      event.preventDefault()
      setInstall(event as InstallEvent)
    }
    const installed = () => {
      setInstall(null)
      setInstructions(false)
      setStandalone(true)
    }
    window.addEventListener("beforeinstallprompt", capture)
    window.addEventListener("appinstalled", installed)
    mode.addEventListener("change", refresh)
    refresh()
    if ("serviceWorker" in navigator && window.isSecureContext) {
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => undefined)
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", capture)
      window.removeEventListener("appinstalled", installed)
      mode.removeEventListener("change", refresh)
    }
  }, [])

  async function showInstall() {
    if (!install) {
      setInstructions((open) => !open)
      return
    }
    try {
      await install.prompt()
      const result = await install.userChoice
      if (result.outcome === "accepted") setStandalone(true)
    } catch { setInstructions(true) }
    finally { setInstall(null) }
  }

  if (standalone) return null
  return <aside className={"fixed left-3 z-30 max-w-[calc(100%-1.5rem)] " + (pathname.startsWith("/dashboard") ? "mahdar-install-workspace" : "bottom-3")}>
    {instructions && <div className="relative mb-2 max-w-xs space-y-2 rounded-lg border bg-card p-4 text-sm shadow-lg">
      <Button type="button" aria-label="إغلاق" variant="ghost" size="icon" className="absolute left-1 top-1" onClick={() => setInstructions(false)}><X size={15} /></Button>
      <p className="font-semibold">تثبيت مَحضر</p>
      <p>على iPhone: افتح في Safari، ثم مشاركة ← إضافة إلى الشاشة الرئيسية.</p>
      <p>على Android أو الكمبيوتر: افتح قائمة Chrome أو Edge واختر تثبيت التطبيق أو إضافته للشاشة الرئيسية.</p>
      <p className="text-muted-foreground">عرض السجلات وتعديلها يتطلبان اتصالاً بالإنترنت.</p>
    </div>}
    <Button type="button" variant="outline" className="shadow-sm" onClick={showInstall} aria-expanded={!install ? instructions : undefined}>
      <Download size={16} aria-hidden="true" /> تثبيت التطبيق
    </Button>
  </aside>
}
