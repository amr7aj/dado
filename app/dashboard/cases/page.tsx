"use client"

import { parseCalendarDate } from "@/lib/calendar-date"
import type React from "react"

import { useState } from "react"
import { Plus, Briefcase, DollarSign, Calendar, Paperclip, Pencil, Trash2, Users } from "lucide-react"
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
import { CaseAttachments } from "@/components/case-attachments"
import type { Case } from "@/lib/types"

export default function CasesPage() {
  const { cases, addCase, updateCase, deleteCase } = useData()
  const { clients } = useAppointments()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [attachmentCase, setAttachmentCase] = useState<Case | null>(null)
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

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaveError("")
    if (!formData.clientId || !formData.name.trim() || !formData.caseNumber.trim()) {
      setSaveError("أدخل اسم القضية ورقمها واختر الموكّل.")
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
        return "bg-green-500/10 text-green-500 border-green-500/20"
      case "معلقة":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
      case "مغلقة":
        return "bg-gray-500/10 text-gray-500 border-gray-500/20"
      case "مؤجلة":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20"
    }
  }

  const activeCases = cases.filter((c) => c.status === "نشطة").length
  const totalFees = cases.reduce((sum, c) => sum + c.fees, 0)
  const totalPaid = cases.reduce((sum, c) => sum + c.paidAmount, 0)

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
                  <Button className="gap-2" onClick={resetForm}>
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
                        <Label>نوع القضية</Label>
                        <Select
                          value={formData.type}
                          onValueChange={(value: Case["type"]) => setFormData({ ...formData, type: value })}
                        >
                          <SelectTrigger>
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
                        <Label>الحالة</Label>
                        <Select
                          value={formData.status}
                          onValueChange={(value: Case["status"]) => setFormData({ ...formData, status: value })}
                        >
                          <SelectTrigger>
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
                      <Label>العميل</Label>
                      <Select
                        value={formData.clientId}
                        onValueChange={(value) => {
                          const client = clients.find((c) => c.id === value)
                          setFormData({ ...formData, clientId: value, clientName: client?.name || "" })
                        }}
                      >
                        <SelectTrigger>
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
                      <Label>المحكمة</Label>
                      <Input
                        required
                        value={formData.court}
                        onChange={(e) => setFormData({ ...formData, court: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>تاريخ الجلسة القادمة</Label>
                        <Input
                          type="date"
                          value={formData.nextSessionDate}
                          onChange={(e) => setFormData({ ...formData, nextSessionDate: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>وقت الجلسة</Label>
                        <Input
                          type="time"
                          value={formData.nextSessionTime}
                          onChange={(e) => setFormData({ ...formData, nextSessionTime: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>الأتعاب المتفق عليها</Label>
                        <Input
                          type="number"
                          value={formData.fees}
                          onChange={(e) => setFormData({ ...formData, fees: Number(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>المبلغ المدفوع</Label>
                        <Input
                          type="number"
                          value={formData.paidAmount}
                          onChange={(e) => setFormData({ ...formData, paidAmount: Number(e.target.value) })}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>ملاحظات</Label>
                      <Textarea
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

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
              <Card className="p-6 bg-emerald-500/7 border-emerald-600/25">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">القضايا النشطة</p>
                    <p className="text-xl font-bold sm:text-3xl text-green-600">{activeCases}</p>
                  </div>
                  <Briefcase className="hidden size-10 sm:block text-green-500/50" />
                </div>
              </Card>

              <Card className="p-6 bg-sky-500/7 border-sky-600/25">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">إجمالي الأتعاب</p>
                    <p className="text-xl font-bold sm:text-3xl text-blue-600">{totalFees.toLocaleString()}</p>
                  </div>
                  <DollarSign className="hidden size-10 sm:block text-blue-500/50" />
                </div>
              </Card>

              <Card className="p-6 bg-violet-500/7 border-violet-600/25">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">المبالغ المحصلة</p>
                    <p className="text-xl font-bold sm:text-3xl text-purple-600">{totalPaid.toLocaleString()}</p>
                  </div>
                  <DollarSign className="hidden size-10 sm:block text-purple-500/50" />
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {cases.map((caseItem) => (
                <Card
                  key={caseItem.id}
                  className="h-full border-t-2 border-t-primary/30 p-4 sm:p-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="mb-1 break-words text-lg font-bold">{caseItem.name}</h3>
                        <p className="text-sm text-muted-foreground">رقم الملف: <bdi>{caseItem.caseNumber}</bdi></p>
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
                            {parseCalendarDate(caseItem.nextSessionDate).toLocaleDateString("ar-EG")}
                            {caseItem.nextSessionTime && ` - ${caseItem.nextSessionTime}`}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-border">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">الأتعاب:</span>
                        <span className="font-semibold">{caseItem.fees.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm mt-1">
                        <span className="text-muted-foreground">المدفوع:</span>
                        <span className="font-semibold text-green-600">{caseItem.paidAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-sm mt-1">
                        <span className="text-muted-foreground">المتبقي:</span>
                        <span className="font-semibold text-orange-600">
                          {(caseItem.fees - caseItem.paidAmount).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <Button type="button" variant="outline" className="min-h-10 flex-1"
                      onClick={() => handleEdit(caseItem)}>
                      <Pencil aria-hidden className="size-4" /> تعديل
                    </Button>
                    <Button type="button" variant="outline" className="min-h-10 flex-1"
                      onClick={() => setAttachmentCase(caseItem)}>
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
                          if (!(await deleteCase(caseItem.id))) setDeleteError("تعذّر حذف القضية. تأكد من الاتصال وأزل أي مرفقات أو مهام مرتبطة قبل الحذف.")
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
            {attachmentCase && <CaseAttachments key={attachmentCase.id} caseId={attachmentCase.id}
              title={attachmentCase.name} onClose={() => setAttachmentCase(null)} />}

            {cases.length === 0 && (
              <Card className="p-12 text-center">
                <Briefcase className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">لا توجد قضايا بعد</h3>
                <p className="text-muted-foreground mb-4">ابدأ بإضافة قضية جديدة لتتبع القضايا القانونية</p>
                <Button onClick={() => setIsAddDialogOpen(true)}>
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
