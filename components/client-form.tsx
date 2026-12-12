"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useAppointments } from "@/lib/appointments-context"
import type { Client } from "@/lib/types"
import { Plus, Save } from "lucide-react"

interface ClientFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  client?: Client | null
}

export function ClientForm({ open, onOpenChange, client }: ClientFormProps) {
  const { addClient, updateClient } = useAppointments()
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    caseNumber: "",
    notes: "",
  })

  useEffect(() => {
    if (client) {
      setFormData({
        name: client.name,
        phone: client.phone,
        email: client.email || "",
        caseNumber: client.caseNumber || "",
        notes: client.notes || "",
      })
    } else {
      setFormData({
        name: "",
        phone: "",
        email: "",
        caseNumber: "",
        notes: "",
      })
    }
  }, [client, open])

  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState("")
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSaveError("")
    if (!formData.name.trim()) { setSaveError("أدخل اسم الموكّل."); return }
    setSaving(true)
    const saved = client ? await updateClient(client.id, formData) : !!(await addClient(formData))
    setSaving(false)
    if (!saved) { setSaveError("لم يُحفظ الموكّل. تحقّق من الاتصال وحاول مجدداً."); return }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl">{client ? "تعديل بيانات العميل" : "إضافة عميل جديد"}</DialogTitle>
          <DialogDescription>
            {client ? "قم بتحديث معلومات العميل" : "أضف عميل جديد إلى قائمة العملاء"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
                    {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          <div className="space-y-2">
            <Label htmlFor="name">الاسم الكامل *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="أحمد محمد"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">رقم الهاتف *</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+966 50 123 4567"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">البريد الإلكتروني</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="client@example.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="caseNumber">رقم القضية</Label>
            <Input
              id="caseNumber"
              value={formData.caseNumber}
              onChange={(e) => setFormData({ ...formData, caseNumber: e.target.value })}
              placeholder="123/2025"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">ملاحظات</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="أي ملاحظات إضافية عن العميل..."
              rows={4}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button disabled={saving} type="submit" className="flex-1 bg-secondary hover:bg-secondary/90">
              {client ? (
                <>
                  <Save className="w-4 h-4 ml-2" />
                  حفظ التعديلات
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 ml-2" />
                  إضافة العميل
                </>
              )}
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
