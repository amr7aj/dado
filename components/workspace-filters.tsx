"use client"

import { useId, useState } from "react"
import { SlidersHorizontal, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { countDeskFilters, emptyDeskFilters, statusOptions, typeOptions, type DeskFilters, type FilterOption, type FilterScope } from "@/lib/workspace-filters"

type Props = {
  scope: FilterScope; filters: DeskFilters; onChange: (value: DeskFilters) => void; courts: FilterOption[]; clients: FilterOption[]
}

export function WorkspaceFilters({ scope, filters, onChange, courts, clients }: Props) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(filters)
  const [field, setField] = useState<"type" | "court" | "client" | "from">("type")
  const uid = useId()
  const advancedCount = countDeskFilters({ ...filters, status: "" })
  const invalidRange = !!(draft.from && draft.to && draft.from > draft.to)
  const options = { type: typeOptions[scope], court: courts, client: clients }
  const labels = { type: "النوع", court: "المحكمة", client: "الموكّل" }
  const keys = ["type", "court", "client"] as const

  return <div className="min-w-0 space-y-2">
    <div className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain px-1 py-1" role="group" aria-label="تصفية حسب الحالة">
      {[{ value:"", label:"كل الحالات" }, ...statusOptions[scope]].map((option) =>
        <Button key={option.value} type="button" className="min-h-10 shrink-0 rounded-full" size="sm"
          aria-pressed={filters.status === option.value}
          variant={filters.status === option.value ? "default" : "outline"}
          onClick={() => onChange({ ...filters, status:option.value })}>{option.label}</Button>)}
      <Dialog open={open} onOpenChange={(next) => {
        if (next) setDraft(filters)
        setOpen(next)
      }}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="min-h-10 shrink-0 rounded-full" onClick={() => setField("type")}>
            <SlidersHorizontal size={16} aria-hidden="true" /> تصفية متقدمة{advancedCount ? ` (${advancedCount})` : ""}
          </Button>
        </DialogTrigger>
        <DialogContent dir="rtl" showCloseButton={false} onOpenAutoFocus={(event) => {
          const control = document.getElementById(`${uid}-${field}`)
          if (control) { event.preventDefault(); control.focus() }
        }}
          className="max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:rounded-t-2xl max-sm:pb-[max(1.25rem,env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto">
          <DialogHeader className="text-start sm:text-start">
            <div className="flex justify-between gap-3">
              <DialogTitle>تصفية {scope === "cases" ? "القضايا" : "الأجندة"}</DialogTitle>
              <DialogClose asChild><Button type="button" size="icon" variant="ghost" aria-label="إغلاق التصفية"><X size={18} /></Button></DialogClose>
            </div>
            <DialogDescription>حدّد الفلاتر، ثم اضغط تطبيق.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault()
            if (!invalidRange) { onChange(draft); setOpen(false) }
          }}>
            <div className="grid gap-3 sm:grid-cols-2">
              {keys.map((key) => <div key={key} className="space-y-1">
                <Label htmlFor={`${uid}-${key}`}>{labels[key]}</Label>
                <select id={`${uid}-${key}`} className="min-h-11 w-full rounded-md border bg-background px-2 text-sm"
                  value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]:event.target.value })}>
                  <option value="">الكل</option>
                  {draft[key] && !options[key].some((option) => option.value === draft[key]) && <option value={draft[key]}>اختيار غير متاح</option>}
                  {options[key].map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </div>)}
            </div>
            <fieldset className="grid grid-cols-2 gap-3">
              <legend className="mb-2 text-sm font-medium">{scope === "cases" ? "تاريخ الجلسة القادمة" : "تاريخ الموعد"}</legend>
              {[["from","من"],["to","إلى"]].map(([key,label]) => <div className="min-w-0" key={key}>
                <Label htmlFor={`${uid}-${key}`}>{label}</Label>
                <Input id={`${uid}-${key}`} className="mt-1 min-h-11 min-w-0" type="date" lang="en-US"
                  value={draft[key as "from" | "to"]} onChange={(event) => setDraft({ ...draft,[key]:event.target.value })} />
              </div>)}
            </fieldset>
            {invalidRange && <p role="alert" className="text-sm text-destructive">تاريخ النهاية لازم يكون بعد البداية أو بنفس اليوم.</p>}
            <div className="flex gap-2">
              <Button type="submit" className="flex-1" disabled={invalidRange}>تطبيق التصفية</Button>
              <Button type="button" variant="outline" onClick={() => setDraft(emptyDeskFilters)}>مسح الاختيارات</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
    <div className="flex min-w-0 gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="فلاتر النوع والمحكمة والموكّل والتاريخ">
      {keys.filter((key) => !filters[key]).map((key) => <Button key={key} type="button" size="sm" className="shrink-0 rounded-full" variant="outline"
        onClick={() => { setField(key); setDraft(filters); setOpen(true) }}>{labels[key]}</Button>)}
      {!filters.from && !filters.to && <Button type="button" size="sm" className="shrink-0 rounded-full" variant="outline"
        onClick={() => { setField("from"); setDraft(filters); setOpen(true) }}>التاريخ</Button>}
      {keys.filter((key) => filters[key]).map((key) => <Button key={key} size="sm" variant="outline" type="button" className="shrink-0 rounded-full"
        aria-label={`إزالة فلتر ${labels[key]}`}
        onClick={() => onChange({ ...filters,[key]:"" })}>
        <span className="max-w-40 truncate">{options[key].find((option) => option.value === filters[key])?.label ?? labels[key]}</span><X size={14} aria-hidden="true" />
      </Button>)}
      {(filters.from || filters.to) && <Button size="sm" variant="outline" type="button" className="shrink-0 rounded-full"
        onClick={() => onChange({ ...filters,from:"",to:"" })}>إزالة فلتر التاريخ <X size={14} aria-hidden="true" /></Button>}
    </div>
  </div>
}
