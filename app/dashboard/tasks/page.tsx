"use client"

import { officeDate } from "@/lib/deadlines"

import { dateKey } from "@/lib/calendar-date"
import { parseCalendarDate } from "@/lib/calendar-date"
import type React from "react"

import Link from "next/link"
import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter, useSearchParams } from "next/navigation"
import { DashboardBackground } from "@/components/dashboard-background"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { DashboardHeader } from "@/components/dashboard-header"
import { EmptyState } from "@/components/empty-state"
import { OfficePageHero } from "@/components/office-page-hero"
import { useData } from "@/lib/data-context"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, CheckCircle2, Circle, Clock, Trash2, Edit, CalendarDays, BriefcaseBusiness } from "lucide-react"
import { useRecordFocus } from "@/lib/use-record-focus"
import type { Task } from "@/lib/types"

export default function TasksPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const { tasks, cases, addTask, updateTask, deleteTask } = useData()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [filterPriority, setFilterPriority] = useState<string>("all")

  const focusId = useSearchParams().get("focus")
  useRecordFocus(focusId, tasks.some((task) => task.id === focusId))
  useEffect(() => { if (focusId) { setFilterStatus("all"); setFilterPriority("all") } }, [focusId])

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium" as "low" | "medium" | "high",
    status: "pending" as "pending" | "in-progress" | "completed",
    caseId: "",
    caseName: "",
  })

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/")
    }
  }, [user, isLoading, router])

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">جاري التحميل...</p>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaveError("")
    if (!formData.title.trim() || !formData.dueDate) {
      setSaveError("أدخل عنوان المهمة وتاريخ الاستحقاق.")
      return
    }
    setSaving(true)
    const selectedCase = cases.find((c) => c.id === formData.caseId)
    const taskData = { ...formData, caseName: selectedCase?.name, caseId: selectedCase?.id }
    const saved = editingTask ? await updateTask(editingTask.id, taskData) : await addTask(taskData)
    setSaving(false)
    if (!saved) { setSaveError("لم تُحفظ المهمة. تحقّق من الاتصال وحاول مجدداً."); return }
    setIsDialogOpen(false)
    setEditingTask(null)
    setFormData({ title: "", description: "", dueDate: "", priority: "medium", status: "pending", caseId: "", caseName: "" })
  }

  const handleEdit = (task: Task) => {
    setEditingTask(task)
    setFormData({
      title: task.title,
      description: task.description || "",
      dueDate: task.dueDate,
      priority: task.priority,
      status: task.status,
      caseId: task.caseId || "",
      caseName: task.caseName || "",
    })
    setIsDialogOpen(true)
  }

  const filteredTasks = tasks.filter((task) => {
    if (filterStatus === "overdue") {
      if (task.status === "completed" || !task.dueDate || task.dueDate >= officeDate()) return false
    } else if (filterStatus !== "all" && task.status !== filterStatus) return false
    if (filterPriority !== "all" && task.priority !== filterPriority) return false
    return true
  })

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="h-5 w-5 text-primary" />
      case "in-progress":
        return <Clock className="h-5 w-5 text-muted-foreground" />
      default:
        return <Circle className="h-5 w-5 text-muted-foreground" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "border-e-2 border-e-destructive"
      case "medium":
        return "border-e-2 border-e-secondary"
      default:
        return "border-e-2 border-e-primary"
    }
  }

  const stats = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    inProgress: tasks.filter((t) => t.status === "in-progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  }

  return (
    <div className="min-h-screen">
      <DashboardBackground />

      <div className="flex min-h-screen">
        <DashboardSidebar />

        <div className="min-w-0 flex-1 flex flex-col">
          <DashboardHeader />

          <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
            <OfficePageHero title="المهام اليومية" eyebrow="خطة العمل" description="شوف المطلوب اليوم ورتّب المهام حسب الأولوية والموعد." icon={CheckCircle2} tone="ochre">
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2 ">
                    <Plus className="h-4 w-4" />
                    مهمة جديدة
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[88dvh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingTask ? "تعديل المهمة" : "إضافة مهمة جديدة"}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
                    <div>
                      <Label>عنوان المهمة</Label>
                      <Input
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        required
                      />
                    </div>

                    <div>
                      <Label>الوصف</Label>
                      <Textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={3}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <Label>تاريخ الاستحقاق</Label>
                        <Input
                          type="date" lang="en-US"
                          value={formData.dueDate}
                          onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                          required
                        />
                      </div>

                      <div>
                        <Label>القضية المرتبطة</Label>
                        <Select
                          value={formData.caseId}
                          onValueChange={(value) => setFormData({ ...formData, caseId: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="اختر قضية" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">بدون قضية</SelectItem>
                            {cases.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <Label>الأولوية</Label>
                        <Select
                          value={formData.priority}
                          onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">منخفضة</SelectItem>
                            <SelectItem value="medium">متوسطة</SelectItem>
                            <SelectItem value="high">عالية</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>الحالة</Label>
                        <Select
                          value={formData.status}
                          onValueChange={(value: any) => setFormData({ ...formData, status: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">قيد الانتظار</SelectItem>
                            <SelectItem value="in-progress">قيد التنفيذ</SelectItem>
                            <SelectItem value="completed">مكتملة</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex gap-2 justify-end">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        إلغاء
                      </Button>
                      <Button disabled={saving} type="submit">{editingTask ? "حفظ التعديلات" : "إضافة المهمة"}</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </OfficePageHero>

            <div className="mahdar-kpis grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              <Card className="p-4 bg-muted/45 border-border">
                <div className="text-2xl font-bold text-muted-foreground">{stats.total}</div>
                <div className="text-sm text-muted-foreground">إجمالي المهام</div>
              </Card>
              <Card className="p-4 bg-secondary/12 border-secondary/35">
                <div className="text-2xl font-bold text-secondary">{stats.pending}</div>
                <div className="text-sm text-muted-foreground">قيد الانتظار</div>
              </Card>
              <Card className="p-4 bg-muted/45 border-border">
                <div className="text-2xl font-bold text-muted-foreground">{stats.inProgress}</div>
                <div className="text-sm text-muted-foreground">قيد التنفيذ</div>
              </Card>
              <Card className="p-4 bg-primary/8 border-primary/22">
                <div className="text-2xl font-bold text-primary">{stats.completed}</div>
                <div className="text-sm text-muted-foreground">مكتملة</div>
              </Card>
            </div>

            <div className="flex gap-4">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="تصفية حسب الحالة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="pending">قيد الانتظار</SelectItem>
                  <SelectItem value="in-progress">قيد التنفيذ</SelectItem>
                  <SelectItem value="overdue">متأخرة</SelectItem>
                  <SelectItem value="completed">مكتملة</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="تصفية حسب الأولوية" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأولويات</SelectItem>
                  <SelectItem value="high">عالية</SelectItem>
                  <SelectItem value="medium">متوسطة</SelectItem>
                  <SelectItem value="low">منخفضة</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="mahdar-tasks space-y-3">
              {filteredTasks.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title={tasks.length ? "لا مهام تطابق التصفية" : "لا توجد مهام بعد"}
                  description={tasks.length ? "جرّب تغيير الحالة أو الأولوية لعرض مهام أخرى." : "أضف مهمة أو موعداً نهائياً لمتابعة ما يحتاجه يوم المكتب."}
                />
              ) : (
                filteredTasks.map((task) => (
                  <Card
                    key={task.id}
                    id={`record-${task.id}`}
                    tabIndex={-1}
                    className={`p-4 hover:shadow-lg transition-all border-primary/20 bg-card ${getPriorityColor(task.priority)}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        {getStatusIcon(task.status)}
                        <div className="flex-1">
                          <h3 className="break-words text-lg font-semibold">{task.title}</h3>
                          {task.description && <p className="text-sm text-muted-foreground mt-1">{task.description}</p>}
                          <div className="flex flex-wrap gap-3 mt-2 text-sm text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" aria-hidden="true" />{parseCalendarDate(task.dueDate).toLocaleDateString("ar-SY-u-nu-latn")}</span>
                            {task.caseName && <span className="inline-flex min-w-0 items-center gap-1.5"><BriefcaseBusiness className="size-3.5 shrink-0" aria-hidden="true" /><span className="break-words">{task.caseName}</span></span>}
                            <span
                              className={`px-2 py-0.5 rounded ${
                                task.priority === "high"
                                  ? "bg-destructive/12 text-destructive"
                                  : task.priority === "medium"
                                    ? "bg-secondary/12 text-secondary"
                                    : "bg-primary/8 text-primary"
                              }`}
                            >
                              {task.priority === "high" ? "عالية" : task.priority === "medium" ? "متوسطة" : "منخفضة"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {task.legalDeadline ? <Button asChild size="sm" variant="outline"><Link href="/dashboard/deadlines">عرض المهلة</Link></Button> : <Button variant="ghost" size="icon" aria-label="تعديل المهمة" onClick={() => handleEdit(task)}>
                          <Edit className="h-4 w-4" />
                        </Button>}
                        <Button variant="ghost" size="icon" aria-label="حذف المهمة" onClick={() => { if (window.confirm("حذف المهمة؟ لا يمكن التراجع.")) deleteTask(task.id) }}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
