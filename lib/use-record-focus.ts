"use client"

import { useEffect } from "react"

export function useRecordFocus(id: string | null, visible = true) {
  useEffect(() => {
    if (!id || !visible) return
    const frame = window.requestAnimationFrame(() => {
      const element = document.getElementById(`record-${id}`)
      if (!element) return
      element.focus({ preventScroll: true })
      element.scrollIntoView({ block: "center" })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [id, visible])
}
