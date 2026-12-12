"use client"

import { useEffect, useState } from "react"
const format = new Intl.NumberFormat("en-US")
export function AnimatedNumber({ value }: { value: number }) {
  const [rendered,setRendered] = useState(value)
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (!value || motion.matches) { setRendered(value); return }
    let frame = 0, start: number | undefined
    function step(now: number) {
      start ??= now
      if (motion.matches) { setRendered(value); return }
      const elapsed = Math.min(1,(now-start)/430)
      setRendered(Math.round(value*(1-(1-elapsed)**3)))
      if (elapsed < 1) frame = requestAnimationFrame(step)
    }
    setRendered(0)
    frame=requestAnimationFrame(step)
    return ()=>cancelAnimationFrame(frame)
  },[value])
  return <><bdi aria-hidden="true">{format.format(rendered)}</bdi><span className="sr-only">{format.format(value)}</span></>
}
