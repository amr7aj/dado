"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowDown, RefreshCw } from "lucide-react"

const reach = 78
export function WorkspacePullRefresh({ onRefresh, loading }: { onRefresh: () => void; loading: boolean }) {
  const latest = useRef({ onRefresh, loading })
  latest.current = { onRefresh, loading }
  const [progress,setProgress] = useState(0)
  useEffect(() => {
    let start: { x:number; y:number } | null = null
    let amount = 0
    const reset = () => { start = null; amount = 0; setProgress(0) }
    const begin = (e: TouchEvent) => {
      if (window.scrollY > 1 || latest.current.loading || e.touches.length !== 1) return
      const target = e.target instanceof Element ? e.target : null
      if (!target || target.closest("input,textarea,select,button,a,[role=dialog],[contenteditable], [data-no-pull-refresh]") || document.querySelector('[role=dialog][data-state=open]')) return
      // Only a gesture at the top of the document, never mid-way through a nested scroller.
      for (let parent = target.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
        if (parent.scrollTop > 1) return
      }
      start = {x:e.touches[0].clientX,y:e.touches[0].clientY}
    }
    const move = (e: TouchEvent) => {
      if (!start) return
      if (e.touches.length !== 1 || window.scrollY > 1) { reset(); return }
      const dx = Math.abs(e.touches[0].clientX - start.x)
      const dy = e.touches[0].clientY - start.y
      if (dy < -10 || (dx > 20 && dx > dy)) { reset(); return }
      amount = Math.max(0, dy)
      if (amount > 18) setProgress(Math.min(amount/reach,1))
    }
    const end = () => {
      if (start && amount >= reach && !latest.current.loading && navigator.onLine) latest.current.onRefresh()
      reset()
    }
    const options = { passive: true } as const
    window.addEventListener("touchstart",begin,options)
    window.addEventListener("touchmove",move,options)
    window.addEventListener("touchend",end,options)
    window.addEventListener("touchcancel",reset,options)
    return () => {
      window.removeEventListener("touchstart",begin)
      window.removeEventListener("touchmove",move)
      window.removeEventListener("touchend",end)
      window.removeEventListener("touchcancel",reset)
    }
  },[])
  if (!progress) return null
  return <div aria-hidden="true" className="mahdar-pull-indicator">{progress >= 1 ? <RefreshCw size={17}/> : <ArrowDown size={17}/>} {progress >= 1 ? "اترك للتحديث" : "اسحب للتحديث"}</div>
}
