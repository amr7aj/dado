"use client"

import { officeDate } from "@/lib/deadlines"

import { useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useAppointments } from "@/lib/appointments-context"
import { dateKey, parseCalendarDate } from "@/lib/calendar-date"

interface CalendarViewProps {
  onDateSelect: (date: string) => void
  selectedDate: string
}

const titleFormat = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { month: "long", year: "numeric" })
const labelFormat = new Intl.DateTimeFormat("ar-SY-u-nu-latn", { dateStyle: "full" })
const weekdays = ["أحد", "اثن", "ثلا", "أرب", "خمي", "جمع", "سبت"]

export function CalendarView({ onDateSelect, selectedDate }: CalendarViewProps) {
  const [month, setMonth] = useState(() => parseCalendarDate(selectedDate))
  const { appointments } = useAppointments()
  const counts = useMemo(() => {
    const byDate = new Map<string, number>()
    for (const appt of appointments) if (appt.status === "scheduled") byDate.set(appt.date, (byDate.get(appt.date) ?? 0) + 1)
    return byDate
  }, [appointments])
  const y = month.getFullYear(), m = month.getMonth()
  const today = officeDate()
  const offset = new Date(y, m, 1).getDay()
  const size = new Date(y, m + 1, 0).getDate()

  useEffect(() => setMonth(parseCalendarDate(selectedDate)), [selectedDate])

  return <Card className="gap-4 p-3 sm:p-4">
    <div className="flex items-center justify-between gap-2">
      <Button variant="ghost" size="icon" aria-label="الشهر السابق" onClick={() => setMonth(new Date(y, m - 1, 1))}><ChevronRight size={18} /></Button>
      <h2 className="font-semibold text-primary" aria-live="polite">{titleFormat.format(month)}</h2>
      <Button variant="ghost" size="icon" aria-label="الشهر التالي" onClick={() => setMonth(new Date(y, m + 1, 1))}><ChevronLeft size={18} /></Button>
    </div>
    <div className="grid grid-cols-7 gap-1 text-center">
      {weekdays.map((day) => <span key={day} className="pb-1 text-xs text-muted-foreground">{day}</span>)}
      {Array.from({ length: offset }, (_, i) => <span key={`gap-${i}`} />)}
      {Array.from({ length: size }, (_, i) => {
        const day = new Date(y, m, i + 1, 12)
        const key = dateKey(day), count = counts.get(key) ?? 0
        return <button type="button" key={key} aria-label={labelFormat.format(day) + (count ? `؛ عدد المواعيد ${count}` : "")} aria-pressed={key === selectedDate} aria-current={key === today ? "date" : undefined} onClick={() => onDateSelect(key)} className={cn("relative flex min-h-9 items-center justify-center rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", key === selectedDate ? "bg-primary text-primary-foreground" : "hover:bg-muted", key === today && key !== selectedDate && "ring-1 ring-inset ring-primary")}>
          {i + 1}{count > 0 && <span aria-hidden="true" className="absolute bottom-1 h-1 w-1 rounded-full bg-current" />}
        </button>
      })}
    </div>
  </Card>
}
