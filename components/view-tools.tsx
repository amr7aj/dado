"use client"

import { useEffect, useState } from "react"
import { EyeOff, Maximize2 } from "lucide-react"
import { DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu"

function read(key: string) {
  try { return localStorage.getItem(key) === "1" } catch { return false }
}

/** Display preferences only. Blurring is not a security control. */
export function useViewTools() {
  const [blur, setBlur] = useState(false)
  const [focus, setFocus] = useState(false)
  useEffect(() => { setBlur(read("mahdar.privacy")); setFocus(read("mahdar.focus")) }, [])
  const apply = (key: string, attribute: "privacy" | "focus", value: boolean) => {
    try { localStorage.setItem(key, value ? "1" : "0") } catch {}
    document.documentElement.dataset[attribute] = value ? "on" : "off"
  }
  useEffect(() => {
    document.documentElement.dataset.privacy = read("mahdar.privacy") ? "on" : "off"
    document.documentElement.dataset.focus = read("mahdar.focus") ? "on" : "off"
    return () => { delete document.documentElement.dataset.privacy; delete document.documentElement.dataset.focus }
  }, [])
  return {
    blur, focus,
    setBlur: (value: boolean) => { setBlur(value); apply("mahdar.privacy", "privacy", value) },
    setFocus: (value: boolean) => { setFocus(value); apply("mahdar.focus", "focus", value) },
  }
}

export function ViewToolItems({ tools }: { tools: ReturnType<typeof useViewTools> }) {
  return <>
    <DropdownMenuCheckboxItem checked={tools.blur} onCheckedChange={tools.setBlur}><EyeOff className="size-4" aria-hidden />تمويه العرض (ليس حمايةً)</DropdownMenuCheckboxItem>
    <DropdownMenuCheckboxItem checked={tools.focus} onCheckedChange={tools.setFocus}><Maximize2 className="size-4" aria-hidden />وضع التركيز</DropdownMenuCheckboxItem>
  </>
}
