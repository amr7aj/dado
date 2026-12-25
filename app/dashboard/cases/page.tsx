"use client"

import { officeDate } from "@/lib/deadlines"
import { latinDigits } from "@/lib/display-numbers"
import { parseCalendarDate } from "@/lib/calendar-date"
import type React from "react"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { WorkspaceFilters } from "@/components/workspace-filters"
import { useAuth } from "@/lib/auth-context"
import { clientOptions, countDeskFilters, courtOptions, emptyDeskFilters, filterCases, type DeskFilters } from "@/lib/workspace-filters"
import { useWorkspaceFilters } from "@/lib/use-workspace-filters"
import { useRecordFocus } from "@/lib/use-record-focus"
import { Plus, Briefcase, Calendar, FolderOpen, Paperclip, Pencil, Trash2, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { OfficePageHero } from "@/components/office-page-hero"
import { DashboardBackground } from "@/components/dashboard-background"
import { useData } from "@/lib/data-context"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAppointments } from "@/lib/appointments-context"
import { sortCases, type CaseSort } from "@/lib/case-sort"
import type { Case } from "@/lib/types"

export default function CasesPage() {
  const { cases, tasks, profile, addCase, updateCase, deleteCase } = useData()
  const { clients, appointments } = useAppointments()

  const { user } = useAuth()
  const { filters, setFilters } = useWorkspaceFilters(user?.id, "cases")
  const [query, setQuery] = useState("")
  const [dismissedFocus, setDismissedFocus] = useState<string | null>(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const focusId = searchParams.get("focus")
  const focused = !!focusId && dismissedFocus !== focusId && cases.some((row) => row.id === focusId)
  const shownFilters = focused ? emptyDeskFilters : filters
  const shownQuery = focused ? "" : query
  const [sort, setSort] = useState<CaseSort>("saved")
  const [view, setView] = useState<"cards" | "list">("cards")
  useEffect(() => { try { if (localStorage.getItem("mahdar-cases-view") === "list") setView("list") } catch {} }, [])
  const chooseView = (next: "cards" | "list") => { setView(next); try { localStorage.setItem("mahdar-cases-view", next) } catch {} }
  const visibleCases = useMemo(() => {
    const today = officeDate()
    return sortCases(filterCases(cases, shownFilters, shownQuery), sort, today)
  }, [cases, shownFilters, shownQuery, sort])
  const optionCourts = useMemo(() => courtOptions(cases), [cases])
  const optionClients = useMemo(() => clientOptions(clients), [clients])
  const hasFilters = !!shownQuery.trim() || countDeskFilters(shownFilters) > 0
  useRecordFocus(focused ? focusId : null, visibleCases.some((row) => row.id === focusId))
  function dismissFocus() {
    if (!focusId || dismissedFocus === focusId) return
    setDismissedFocus(focusId)
    const next = new URLSearchParams(searchParams.toString())
    next.delete("focus")
    router.replace(`/dashboard/cases${next.size ? `?${next}` : ""}`, { scroll: false })
  }
  useEffect(() => { if (!focusId) setDismissedFocus(null) }, [focusId])
  function applyFilters(value: DeskFilters) {
    dismissFocus()
    setFilters(value)
  }
  function clearFilters() {
    setQuery("")
    applyFilters(emptyDeskFilters)
  }
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const openId = useSearchParams().get("open")
  const knownOpen = !!openId && cases.some(row => row.id === openId)
  useEffect(() => {
    if (knownOpen && openId) router.replace(`/dashboard/cases/${openId}`)
  }, [openId, knownOpen, router])
  const [deleteError, setDeleteError] = useState("")
  const [editingCase, setEditingCase] = useState<Case | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    caseNumber: "",
    type: "مدني" as Case["type"],
    clientId: "",
    clientName: "",
    court: "",
    nextSessionDate: "",
    nextSessionTime: "",
    status: "نشطة" as Case["status"],
    fees: 0,
    paidAmount: 0,
    notes: "",
  })

  const newClientId = searchParams.get("newClient")
  useEffect(() => {
    if (!newClientId) return
    const selected = clients.find(c => c.id === newClientId)
    if (!selected) return
    setEditingCase(null)
    setFormData(previous => ({ ...previous, clientId: selected.id, clientName: selected.name }))
    setIsAddDialogOpen(true)
    const params = new URLSearchParams(searchParams.toString())
    params.delete("newClient")
    router.replace(`/dashboard/cases${params.size ? `?${params}` : ""}`, {scroll:false})
  }, [newClientId, clients, router, searchParams])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaveError("")
    if (!formData.clientId || !formData.name.trim() || !formData.caseNumber.trim() || !formData.court.trim()) {
      setSaveError("أدخل اسم القضية ورقمها والمحكمة واختر الموكّل.")
      return
    }
    setSaving(true)
    const saved = editingCase ? await updateCase(editingCase.id, formData) : await addCase(formData)
    setSaving(false)
    if (!saved) { setSaveError("لم تُحفظ القضية. تحقّق من الاتصال وحاول مجدداً."); return }
    setEditingCase(null)
    setIsAddDialogOpen(false)
    resetForm()
  }

  const resetForm = () => {
    setFormData({
      name: "",
      caseNumber: "",
      type: "مدني",
      clientId: "",
      clientName: "",
      court: "",
      nextSessionDate: "",
      nextSessionTime: "",
      status: "نشطة",
      fees: 0,
      paidAmount: 0,
      notes: "",
    })
  }

  const handleEdit = (caseItem: Case) => {
    setEditingCase(caseItem)
    setFormData({
      name: caseItem.name,
      caseNumber: caseItem.caseNumber,
      type: caseItem.type,
      clientId: caseItem.clientId,
      clientName: caseItem.clientName,
      court: caseItem.court,
      nextSessionDate: caseItem.nextSessionDate || "",
      nextSessionTime: caseItem.nextSessionTime || "",
      status: caseItem.status,
      fees: caseItem.fees,
      paidAmount: caseItem.paidAmount,
      notes: caseItem.notes || "",
    })
    setIsAddDialogOpen(true)
  }

  const getStatusColor = (status: Case["status"]) => {
    switch (status) {
      case "نشطة":
        return "bg-primary/8 text-primary border-primary/22"
      case "معلقة":
        return "bg-secondary/12 text-secondary border-secondary/35"
      case "مغلقة":
        return "bg-muted/45 text-muted-foreground border-border"
      case "مؤجلة":
        return "bg-muted/45 text-muted-foreground border-border"
    }
  }

  const activeCases = cases.filter((c) => c.status === "نشطة").length
  const scheduledCases = cases.filter((record) => record.nextSessionDate).length

  return (
    <div className="min-h-screen flex">
      <DashboardBackground />
      <DashboardSidebar />
      <div className="min-w-0 flex-1 flex flex-col">
        <DashboardHeader />
        <main className="flex-1 p-4 md:p-8 overflow-auto">
          <div className="max-w-7xl mx-auto space-y-6">
            <OfficePageHero title="القضايا" eyebrow="سجل القضايا" description="تابع حالة القضية ومرفقاتها وأتعابها من ملف واحد." icon={Briefcase} tone="iris">
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2" onClick={() => { setEditingCase(null); setSaveError(""); resetForm() }}>
                    <Plus className="w-4 h-4" />
                    إضافة قضية
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[88dvh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingCase ? "تعديل القضية" : "إضافة قضية جديدة"}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="case-title">اسم القضية</Label>
                        <Input id="case-title"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="case-number">رقم القضية</Label>
                        <Input id="case-number"
                          required
                          value={formData.caseNumber}
                          onChange={(e) => setFormData({ ...formData, caseNumber: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="case-type">نوع القضية</Label>
                        <Select
                          value={formData.type}
                          onValueChange={(value: Case["type"]) => setFormData({ ...formData, type: value })}
                        >
                          <SelectTrigger id="case-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="مدني">مدني</SelectItem>
                            <SelectItem value="جزائي">جزائي</SelectItem>
                            <SelectItem value="إداري">إداري</SelectItem>
                            <SelectItem value="تجاري">تجاري</SelectItem>
                            <SelectItem value="أحوال شخصية">أحوال شخصية</SelectItem>
                            <SelectItem value="عمالي">عمالي</SelectItem>
                            <SelectItem value="أخرى">أخرى</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="case-status">الحالة</Label>
                        <Select
                          value={formData.status}
                          onValueChange={(value: Case["status"]) => setFormData({ ...formData, status: value })}
                        >
                          <SelectTrigger id="case-status">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="نشطة">نشطة</SelectItem>
                            <SelectItem value="معلقة">معلقة</SelectItem>
                            <SelectItem value="مغلقة">مغلقة</SelectItem>
                            <SelectItem value="مؤجلة">مؤجلة</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="case-client">العميل</Label>
                      <Select
                        value={formData.clientId}
                        onValueChange={(value) => {
                          const client = clients.find((c) => c.id === value)
                          setFormData({ ...formData, clientId: value, clientName: client?.name || "" })
                        }}
                      >
                        <SelectTrigger id="case-client">
                          <SelectValue placeholder="اختر العميل" />
                        </SelectTrigger>
                        <SelectContent>
                          {clients.map((client) => (
                            <SelectItem key={client.id} value={client.id}>
                              {client.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="case-court">المحكمة</Label>
                      <Input id="case-court"
                        required
                        value={formData.court}
                        onChange={(e) => setFormData({ ...formData, court: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="case-next-date">تاريخ الجلسة القادمة</Label>
                        <Input id="case-next-date"
                          type="date" lang="en-US"
                          value={formData.nextSessionDate}
                          onChange={(e) => setFormData({ ...formData, nextSessionDate: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="case-next-time">وقت الجلسة</Label>
                        <Input id="case-next-time"
                          type="time" lang="en-US"
                          value={formData.nextSessionTime}
                          onChange={(e) => setFormData({ ...formData, nextSessionTime: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="case-notes">ملاحظات</Label>
                      <Textarea id="case-notes"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        rows={3}
                      />
                    </div>

                    <div className="flex gap-2 justify-end">
                      <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                        إلغاء
                      </Button>
                      <Button disabled={saving} type="submit">{editingCase ? "تحديث" : "إضافة"}</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </OfficePageHero>

            <div className="mahdar-kpis grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
              <Card className="p-6 bg-primary/8 border-primary/22">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">القضايا النشطة</p>
                    <p className="text-xl font-bold sm:text-3xl text-primary">{activeCases}</p>
                  </div>
                  <Briefcase className="hidden size-10 sm:block text-primary" />
                </div>
              </Card>

              <Card className="p-6 bg-muted/45 border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">إجمالي القضايا</p>
                    <p className="text-xl font-bold sm:text-3xl text-muted-foreground">{cases.length}</p>
                  </div>
                  <FolderOpen className="hidden size-10 sm:block text-primary/65" />
                </div>
              </Card>

              <Card className="p-6 bg-muted/45 border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">قضايا لها جلسة محددة</p>
                    <p className="text-xl font-bold sm:text-3xl text-muted-foreground">{scheduledCases}</p>
                  </div>
                  <Calendar className="hidden size-10 sm:block text-primary/65" />
                </div>
              </Card>
            </div>


            <section aria-label="تصفية سجل القضايا" className="min-w-0 space-y-3 rounded-xl border bg-card p-3 sm:p-4">
              <Input aria-label="بحث في القضايا" placeholder="اسم القضية أو رقم الملف أو الموكّل…" value={shownQuery}
                onChange={(event) => { dismissFocus(); setQuery(event.target.value) }} />
              {focused && <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><span>عرض القضية من نتيجة البحث.</span><Button variant="link" className="h-auto p-0" onClick={() => dismissFocus()}>العودة للتصفية المحفوظة</Button></div>}
              <WorkspaceFilters scope="cases" filters={shownFilters} onChange={applyFilters} courts={optionCourts} clients={optionClients} />
              <div className="flex flex-wrap items-center gap-2">
                <p aria-live="polite" className="text-sm text-muted-foreground">عدد النتائج: {visibleCases.length}</p>
                {hasFilters && <Button variant="link" size="sm" onClick={clearFilters}>مسح التصفية</Button>}
                <div className="ms-auto flex flex-wrap items-center gap-2">
                  <select aria-label="ترتيب القضايا" value={sort} onChange={(e) => setSort(e.target.value as CaseSort)} className="min-h-11 rounded-md border border-input bg-card px-3 text-sm">
                    <option value="saved">الترتيب المحفوظ</option>
                    <option value="session">أقرب جلسة</option>
                    <option value="name">اسم القضية</option>
                  </select>
                  {(["cards", "list"] as const).map((v) => (
                    <Button key={v} type="button" size="sm" className="min-h-11" variant={view === v ? "default" : "outline"} aria-pressed={view === v} onClick={() => chooseView(v)}>{v === "cards" ? "بطاقات" : "قائمة"}</Button>
                  ))}
                </div>
              </div>
            </section>
            <div className={view === "list" ? "mahdar-cases mahdar-ledger grid grid-cols-1" : "mahdar-cases grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"}>
              {visibleCases.map((caseItem) => (
                <Card
                  key={caseItem.id}
                  id={`record-${caseItem.id}`}
                  tabIndex={-1}
                  className="focus-visible:ring-2 focus-visible:ring-ring h-full border-t-2 border-t-primary/30 p-4 sm:p-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="mb-1 break-words text-lg font-bold">{caseItem.name}</h3>
                        <p className="text-sm text-muted-foreground">رقم الملف: <bdi>{latinDigits(caseItem.caseNumber)}</bdi></p>
                      </div>
                      <Badge className={getStatusColor(caseItem.status)}>{caseItem.status}</Badge>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-muted-foreground" />
                        <span>{caseItem.type}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span>{caseItem.clientName}</span>
                      </div>
                      {caseItem.nextSessionDate && (
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span>
                            {parseCalendarDate(caseItem.nextSessionDate).toLocaleDateString("ar-SY-u-nu-latn")}
                            {caseItem.nextSessionTime && ` - ${caseItem.nextSessionTime}`}
                          </span>
                        </div>
                      )}
                    </div>

                    <Button type="button" className="min-h-11 w-full"
                      onClick={() => router.push(`/dashboard/cases/${caseItem.id}`)}>
                      <FolderOpen aria-hidden className="size-4" /> فتح ملف القضية
                    </Button>
                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <Button type="button" variant="outline" className="min-h-10 flex-1"
                      onClick={() => handleEdit(caseItem)}>
                      <Pencil aria-hidden className="size-4" /> تعديل
                    </Button>
                    <Button type="button" variant="outline" className="min-h-10 flex-1"
                      onClick={() => router.push(`/dashboard/cases/${caseItem.id}?tab=files`)}>
                      <Paperclip aria-hidden className="size-4" /> المرفقات
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="حذف القضية"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={async (e) => {
                        e.stopPropagation()
                        if (confirm("هل أنت متأكد من حذف هذه القضية؟")) {
                          setDeleteError("")
                          if (!(await deleteCase(caseItem.id))) setDeleteError("تعذّر حذف القضية. تأكد من الاتصال وراجع المرفقات أو المهام أو الدفعات المرتبطة؛ الملفات ذات الدفعات المسجّلة لا تُحذف.")
                        }
                      }}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {deleteError && <p role="alert" className="rounded border border-destructive/30 p-3 text-sm text-destructive">{deleteError}</p>}

            {!visibleCases.length && !!cases.length && <Card className="space-y-3 p-6 text-center">
              <p>ما في قضايا بتطابق البحث والتصفية.</p>
              <Button variant="outline" onClick={clearFilters}>مسح التصفية</Button>
            </Card>}
            {cases.length === 0 && (
              <Card className="p-12 text-center">
                <Briefcase className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">لا توجد قضايا بعد</h3>
                <p className="text-muted-foreground mb-4">ابدأ بإضافة قضية جديدة لتتبع القضايا القانونية</p>
                <Button onClick={() => { setEditingCase(null); setSaveError(""); resetForm(); setIsAddDialogOpen(true) }}>
                  <Plus className="w-4 h-4 ml-2" />
                  إضافة قضية
                </Button>
              </Card>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
