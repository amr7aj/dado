"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Download, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface InstallEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

declare global {
  interface Window { __mahdarInstallPrompt?: InstallEvent | null }
}

export function InstallApp() {
  const pathname = usePathname()
  const [install, setInstall] = useState<InstallEvent | null>(null)
  const [standalone, setStandalone] = useState<boolean | null>(null)
  const [instructions, setInstructions] = useState(false)
  const requesting = useRef(false)
  const [settingsSlot, setSettingsSlot] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (pathname !== "/dashboard/settings") { setSettingsSlot(null); setInstructions(false); return }
    const refresh = () => setSettingsSlot(document.getElementById("mahdar-install-slot"))
    refresh()
    const observer = new MutationObserver(refresh)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [pathname])

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)")
    const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone
    const refresh = () => setStandalone(mode.matches || iosStandalone === true || window.matchMedia("(display-mode: window-controls-overlay)").matches)
    const capture = () => setInstall(window.__mahdarInstallPrompt ?? null)
    const installed = () => {
      setInstall(null)
      setInstructions(false)
      setStandalone(true)
    }
    window.addEventListener("mahdar-install-ready", capture)
    window.addEventListener("appinstalled", installed)
    mode.addEventListener("change", refresh)
    refresh()
    capture()
    if ("serviceWorker" in navigator && window.isSecureContext) {
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then(registration => registration.active ? registration.update() : undefined).catch(() => undefined)
    }
    return () => {
      window.removeEventListener("mahdar-install-ready", capture)
      window.removeEventListener("appinstalled", installed)
      mode.removeEventListener("change", refresh)
    }
  }, [])

  async function showInstall() {
    if (requesting.current) return
    const prompt = window.__mahdarInstallPrompt ?? install
    if (!prompt) {
      setInstructions((open) => !open)
      return
    }
    requesting.current = true
    try {
      // A native prompt can be used only once; retain the event until the click.
      window.__mahdarInstallPrompt = null
      await prompt.prompt()
      const result = await prompt.userChoice
      if (result.outcome === "accepted") { setStandalone(true); setInstructions(false) }
      else setInstructions(true)
    } catch { setInstructions(true) }
    finally { requesting.current = false; setInstall(window.__mahdarInstallPrompt ?? null) }
  }

  const inWorkspace = pathname.startsWith("/dashboard")
  if (inWorkspace && (pathname !== "/dashboard/settings" || !settingsSlot)) return null
  if (standalone === null) return null
  if (standalone) return inWorkspace && settingsSlot ? createPortal(<p role="status" className="text-sm text-muted-foreground">مَحضر مفتوح كتطبيق مثبت على هذا الجهاز.</p>, settingsSlot) : null
  const content = <aside className={inWorkspace ? "space-y-2" : "mx-auto max-w-xs px-4 pb-4 text-center"}>
    {instructions && <div className="relative mb-2 max-w-xs space-y-2 rounded-lg border bg-card p-4 text-sm shadow-lg">
      <Button type="button" aria-label="إغلاق" variant="ghost" size="icon" className="absolute left-1 top-1" onClick={() => setInstructions(false)}><X size={15} /></Button>
      <p className="font-semibold">تثبيت مَحضر</p>
      <p>على iPhone: افتح في Safari، ثم مشاركة ← إضافة إلى الشاشة الرئيسية.</p>
      <p>على Android: افتح الرابط مباشرةً في Chrome، ثم من قائمة ⋮ اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» ثم «تثبيت».</p>
      <p>على الكمبيوتر: من قائمة Chrome أو Edge اختر تثبيت مَحضر، أو أيقونة التثبيت في شريط العنوان. إذا كنت داخل متصفح تطبيق آخر، افتح الرابط في Chrome أولاً.</p>
      <p className="text-muted-foreground">إذا سبق تثبيته، ابحث عن مَحضر ضمن التطبيقات. لا تمسح بيانات الموقع لتعيد التثبيت.</p>
      <p className="text-muted-foreground">عرض السجلات وتعديلها يتطلبان اتصالاً بالإنترنت.</p>
    </div>}
    <Button type="button" variant="outline" className="shadow-sm" onClick={showInstall} aria-expanded={!install ? instructions : undefined}>
      <Download size={16} aria-hidden="true" /> تثبيت التطبيق
    </Button>
  </aside>
  return inWorkspace && settingsSlot ? createPortal(content, settingsSlot) : content
}
