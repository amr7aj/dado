"use client"

import { latinDigits } from "@/lib/display-numbers"
import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { BriefcaseBusiness, CalendarDays, CheckSquare, Search, Users } from "lucide-react"
import { useData } from "@/lib/data-context"
import { useAppointments } from "@/lib/appointments-context"
import { buildWorkspaceIndex, searchWorkspace } from "@/lib/workspace-search"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

const kinds = {
  cases: { label: "قضية", icon: BriefcaseBusiness },
  clients: { label: "موكّل", icon: Users },
  agenda: { label: "موعد", icon: CalendarDays },
  tasks: { label: "مهمة", icon: CheckSquare },
}

export function WorkspaceSearch() {
  const router = useRouter()
  const { cases, tasks } = useData()
  const { clients, appointments } = useAppointments()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [cursor, setCursor] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = "workspace-search-results"
  const index = useMemo(() => open ? buildWorkspaceIndex(cases, clients, appointments, tasks) : [], [open, cases, clients, appointments, tasks])
  const results = useMemo(() => searchWorkspace(index, query), [index, query])
  const active = Math.min(cursor, Math.max(0, results.length - 1))

  function changeOpen(next: boolean) {
    setOpen(next)
    if (!next) { setQuery(""); setCursor(0) }
  }
  function visit(result: (typeof results)[number]) {
    changeOpen(false)
    router.push(`/dashboard/${result.kind}?focus=${encodeURIComponent(result.id)}`)
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      const slash = event.key === "/" && !(event.target as Element).closest?.("input,textarea,select,[contenteditable=true],[role=dialog]")
      const commandK = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k"
      if (!slash && !commandK) return
      event.preventDefault()
      setOpen(true)
    }
    window.addEventListener("keydown", shortcut)
    return () => window.removeEventListener("keydown", shortcut)
  }, [])

  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" })
  }, [active, results.length])

  return <Dialog open={open} onOpenChange={changeOpen}>
    <DialogTrigger asChild>
      <Button type="button" aria-label="البحث في المكتب" variant="outline" className="gap-2">
        <Search className="size-4" aria-hidden="true" /><span className="hidden sm:inline">بحث</span>
        <kbd dir="ltr" className="hidden text-[.68rem] text-muted-foreground lg:inline">Ctrl/⌘ K</kbd>
      </Button>
    </DialogTrigger>
    <DialogContent className="gap-4 sm:max-w-lg" dir="rtl" onOpenAutoFocus={(event) => {
      event.preventDefault()
      inputRef.current?.focus()
    }}>
      <DialogHeader className="text-start sm:text-start">
        <DialogTitle>البحث في المكتب</DialogTitle>
        <DialogDescription>ابحث عن قضية أو موكّل أو موعد أو مهمة.</DialogDescription>
      </DialogHeader>
      <Input
        ref={inputRef}
        role="combobox"
        aria-label="اكتب للبحث في سجلات المكتب"
        aria-expanded={results.length > 0}
        aria-controls={listId}
        aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="اسم أو رقم قضية…"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setCursor(0) }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || !results.length) return
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault()
            setCursor((active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length)
          } else if (event.key === "Enter") {
            event.preventDefault()
            visit(results[active])
          }
        }}
      />
      <ul id={listId} role="listbox" aria-label="نتائج البحث" className="max-h-[min(55dvh,23rem)] space-y-1 overflow-y-auto" hidden={!results.length}>
        {results.map((result, position) => {
          const { icon: Icon, label } = kinds[result.kind]
          return <li key={`${result.kind}-${result.id}`} id={`${listId}-${position}`} role="option"
            aria-selected={position === active}
            className={`flex cursor-pointer items-center gap-3 rounded-md p-2.5 text-sm ${position === active ? "bg-muted" : ""}`}
            onMouseEnter={() => setCursor(position)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => visit(result)}>
            <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{result.title}</span>
              <span className="block truncate text-xs text-muted-foreground"><bdi>{result.kind === "agenda" ? result.context : latinDigits(result.context)}</bdi></span></span>
            <span className="text-xs text-muted-foreground">{label}</span>
          </li>
        })}
      </ul>
      {query.trim() && !results.length && <p role="status" className="text-sm text-muted-foreground">ما في نتائج بتطابق البحث.</p>}
    </DialogContent>
  </Dialog>
}
