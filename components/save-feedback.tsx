"use client"

import { useEffect, useRef, useState } from "react"
import { Check, X } from "lucide-react"
import { SAVE_EVENT, type SaveFeedback } from "@/lib/save-feedback"

export function SaveFeedbackLayer() {
  const count = useRef(0)
  const [notice,setNotice] = useState<(SaveFeedback & { n: number }) | null>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const handle = (event: Event) => {
      const detail = (event as CustomEvent<SaveFeedback>).detail
      if (!detail?.label) return
      setNotice({ ...detail, n: ++count.current })
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => setNotice(null), 4200)
    }
    window.addEventListener(SAVE_EVENT, handle)
    return () => { window.removeEventListener(SAVE_EVENT, handle); if (timer) clearTimeout(timer) }
  },[])
  return <>
    <div role="status" aria-atomic="true" className="sr-only">{notice?.label}</div>
    {notice && <div key={notice.n} className="mahdar-save-notice" data-tone={notice.tone}>
      <span className="mahdar-save-check" aria-hidden="true"><Check size={18}/></span>
      <span aria-hidden="true">{notice.label}</span>
      <button type="button" aria-label="إغلاق رسالة الحفظ" onClick={()=>setNotice(null)}><X size={16}/></button>
    </div>}
  </>
}
