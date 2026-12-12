"use client"

import { useEffect, useState } from "react"
import { MahdarMark } from "@/components/mahdar-mark"
import styles from "./mahdar-opening.module.css"

const STARTED_KEY = "mahdar.intro.seen.v1"
let startedInDocument = false

/** The theme layer paints first; the opening is decorative and never blocks input. */
export function MahdarOpening() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (startedInDocument) return
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
    if (navigation?.type === "reload" || navigation?.type === "back_forward") return
    if (document.visibilityState !== "visible" || performance.now() > 900) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    try {
      if (sessionStorage.getItem(STARTED_KEY)) return
    } catch { /* The in-document guard still covers Next.js navigation. */ }
    let frame = window.requestAnimationFrame(() => {
      frame = 0
      if (startedInDocument) return
      startedInDocument = true
      try { sessionStorage.setItem(STARTED_KEY, "1") } catch { /* Optional, not a prerequisite. */ }
      setVisible(true)
    })
    function dismiss() {
      if (frame) { window.cancelAnimationFrame(frame); frame = 0 }
      setVisible(false)
    }
    const timer = window.setTimeout(dismiss, 1_300)
    window.addEventListener("pointerdown", dismiss, { capture: true, passive: true })
    window.addEventListener("keydown", dismiss, { capture: true })
    window.addEventListener("focusin", dismiss, { capture: true })
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.removeEventListener("pointerdown", dismiss, true)
      window.removeEventListener("keydown", dismiss, true)
      window.removeEventListener("focusin", dismiss, true)
    }
  }, [])

  if (!visible) return null
  return <div aria-hidden="true" className={styles.overlay}>
    <div className={styles.cover}>
      <div className={styles.mark}><MahdarMark className={styles.symbol} /></div>
      <p className={styles.word}>مَحضر</p>
      <p className={styles.caption}>مساحة المكتب القانوني</p>
    </div>
  </div>
}
