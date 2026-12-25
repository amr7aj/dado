"use client"

import { officeDate } from "@/lib/deadlines"

import { latinDigits } from "@/lib/display-numbers"
import { dateKey } from "@/lib/calendar-date"
import type React from "react"
import type { Appointment } from "@/lib/types"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useData } from "@/lib/data-context"
import { useAppointments } from "@/lib/appointments-context"
import { Calendar, Clock, Plus } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"

interface AppointmentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDate?: string
  clientId?: string
}

export function AppointmentForm({ open, onOpenChange, selectedDate, clientId }: AppointmentFormProps) {
  const { addAppointment, clients, addClient } = useAppointments()
  const { cases } = useData()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [isNewClient, setIsNewClient] = useState(false)
  const [hasNextAppointment, setHasNextAppointment] = useState(false)

  const [formData, setFormData] = useState({
    clientId: clientId ?? "",
    clientName: "",
    newClientName: "",
    newClientPhone: "",
    newClientEmail: "",
    title: "",
    description: "",
    date: selectedDate || officeDate(),
    time: "09:00",
    type: "court-session" as Appointment["type"],
    location: "",
    caseNumber: "",
    caseId: "",
    nextAppointmentDate: "",
    nextAppointmentTime: "09:00",
    nextAppointmentDescription: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (saving) return
    setError("")
    if (!formData.title.trim() || !formData.date || !formData.time) {
      setError("أدخل عنوان الموعد وتاريخه ووقته.")
      return
    }

    if (hasNextAppointment && (!formData.nextAppointmentDate || !formData.nextAppointmentTime ||
      `${formData.nextAppointmentDate}T${formData.nextAppointmentTime}` <= `${formData.date}T${formData.time}`)) {
      setError("اختر تاريخاً ووقتاً للموعد التالي بعد الموعد الأول.")
      return
    }

    setSaving(true)
    const client = isNewClient
      ? (formData.newClientName.trim() && formData.newClientPhone.trim()
          ? await addClient({ name: formData.newClientName.trim(), phone: formData.newClientPhone.trim(), email: formData.newClientEmail.trim() || undefined })
          : undefined)
      : clients.find((candidate) => candidate.id === formData.clientId)
    if (!client) {
      setError("اختر موكّلاً أو أضف اسمه ورقم هاتفه وتحقق من الاتصال.")
      setSaving(false)
      return
    }

    if (isNewClient) {
      setIsNewClient(false)
      setFormData((previous) => ({ ...previous, clientId: client.id }))
    }
    const linkedCase = cases.find(record => record.clientId === client.id && record.id === formData.caseId)
    const saved = await addAppointment({
      clientId: client.id,
      clientName: client.name,
      title: formData.title.trim(),
      description: formData.description,
      date: formData.date,
      time: formData.time,
      type: formData.type,
      status: "scheduled",
      location: formData.location,
      caseNumber: linkedCase?.caseNumber ?? formData.caseNumber,
      caseId: linkedCase?.id,
      nextAppointment: hasNextAppointment
        ? {
            date: formData.nextAppointmentDate,
            time: formData.nextAppointmentTime,
            description: formData.nextAppointmentDescription,
          }
        : undefined,
    })

    setSaving(false)
    if (!saved) {
      setError("تعذّر حفظ الموعد. تحقّق من الاتصال وحاول مجدداً.")
      return
    }
    onOpenChange(false)
    setFormData({
      clientId: "",
      clientName: "",
      newClientName: "",
      newClientPhone: "",
      newClientEmail: "",
      title: "",
      description: "",
      date: selectedDate || officeDate(),
      time: "09:00",
      type: "court-session",
      location: "",
      caseNumber: "",
    caseId: "",
      nextAppointmentDate: "",
      nextAppointmentTime: "09:00",
      nextAppointmentDescription: "",
    })
    setIsNewClient(false)
    setHasNextAppointment(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">إضافة موعد جديد</DialogTitle>
          <DialogDescription>أضف جلسة محكمة أو موعد استشارة مع العميل</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <div className="flex items-center gap-2 mb-4">
            <Checkbox
              id="newClient"
              checked={isNewClient}
              onCheckedChange={(checked) => { setIsNewClient(checked === true); setFormData(previous => ({ ...previous, caseId: "", caseNumber: "" })) }}
            />
            <Label htmlFor="newClient" className="cursor-pointer">
              عميل جديد
            </Label>
          </div>

          {isNewClient ? (
            <div className="space-y-4 p-4 border border-border rounded-lg bg-muted/30">
              <div className="space-y-2">
                <Label htmlFor="newClientName">اسم العميل *</Label>
                <Input
                  id="newClientName"
                  value={formData.newClientName}
                  onChange={(e) => setFormData({ ...formData, newClientName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newClientPhone">رقم الهاتف *</Label>
                <Input
                  id="newClientPhone"
                  value={formData.newClientPhone}
                  onChange={(e) => setFormData({ ...formData, newClientPhone: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newClientEmail">البريد الإلكتروني</Label>
                <Input
                  id="newClientEmail"
                  type="email"
                  value={formData.newClientEmail}
                  onChange={(e) => setFormData({ ...formData, newClientEmail: e.target.value })}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="client">اختر العميل *</Label>
              <Select
                value={formData.clientId}
                onValueChange={(value) => setFormData({ ...formData, clientId: value, caseId: "", caseNumber: "" })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر عميل من القائمة" />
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
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">التاريخ *</Label>
              <div className="relative">
                <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="date"
                  type="date" lang="en-US"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="pr-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">الوقت *</Label>
              <div className="relative">
                <Clock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="time"
                  type="time" lang="en-US"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  className="pr-10"
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">نوع الموعد *</Label>
            <Select value={formData.type} onValueChange={(value: Appointment["type"]) => setFormData({ ...formData, type: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="court-session">جلسة محكمة</SelectItem>
                <SelectItem value="consultation">استشارة</SelectItem>
                <SelectItem value="meeting">اجتماع</SelectItem>
                <SelectItem value="other">أخرى</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">عنوان الموعد *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="مثال: جلسة محكمة - قضية رقم 123"
              required
            />
          </div>

          {!isNewClient && cases.some(record => record.clientId === formData.clientId) && <label className="grid gap-2 text-sm font-medium">
            ربط بملف قضية
            <select className="min-h-11 rounded-md border bg-background px-3" value={formData.caseId} onChange={e => { const selected = cases.find(record => record.id === e.target.value && record.clientId === formData.clientId); setFormData({ ...formData, caseId: selected?.id ?? "", caseNumber: selected?.caseNumber ?? "" }) }}>
              <option value="">من دون ربط</option>
              {cases.filter(record => record.clientId === formData.clientId).map(record => <option value={record.id} key={record.id}>{record.name} · {latinDigits(record.caseNumber)}</option>)}
            </select>
          </label>}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="caseNumber">رقم القضية</Label>
              <Input
                id="caseNumber"
                readOnly={!!formData.caseId}
                value={formData.caseNumber}
                onChange={(e) => setFormData({ ...formData, caseNumber: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">المكان</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="مثال: محكمة الجنايات"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">ملاحظات</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Checkbox
              id="hasNextAppointment"
              checked={hasNextAppointment}
              onCheckedChange={(checked) => setHasNextAppointment(checked as boolean)}
            />
            <Label htmlFor="hasNextAppointment" className="cursor-pointer">
              تحديد موعد تالي
            </Label>
          </div>

          {hasNextAppointment && (
            <div className="space-y-4 p-4 border border-secondary/30 rounded-lg bg-secondary/5">
              <h4 className="font-semibold text-secondary">الموعد التالي</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nextDate">التاريخ</Label>
                  <Input
                    id="nextDate"
                    type="date" lang="en-US"
                    value={formData.nextAppointmentDate}
                    onChange={(e) => setFormData({ ...formData, nextAppointmentDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nextTime">الوقت</Label>
                  <Input
                    id="nextTime"
                    type="time" lang="en-US"
                    value={formData.nextAppointmentTime}
                    onChange={(e) => setFormData({ ...formData, nextAppointmentTime: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="nextDescription">وصف الموعد التالي</Label>
                <Textarea
                  id="nextDescription"
                  value={formData.nextAppointmentDescription}
                  onChange={(e) => setFormData({ ...formData, nextAppointmentDescription: e.target.value })}
                  rows={2}
                />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <Button disabled={saving} type="submit" className="flex-1 bg-secondary hover:bg-secondary/90">
              <Plus className="w-4 h-4 ml-2" />
              إضافة الموعد
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
