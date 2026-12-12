"use client"

import { latinDigits } from "@/lib/display-numbers"
import Link from "next/link"
import { useMemo } from "react"
import { getWhatsAppDraft } from "@/lib/whatsapp-draft"
import { parseCalendarDate } from "@/lib/calendar-date"
import type { Appointment } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, MapPin, FileText, Trash2, CheckCircle, AlertCircle, MessageCircle } from "lucide-react"
import { useData } from "@/lib/data-context"
import { useAppointments } from "@/lib/appointments-context"
import { Badge } from "@/components/ui/badge"

interface AppointmentListProps {
  appointments: Appointment[]
  selectedDate?: string
}

export function AppointmentList({ appointments, selectedDate }: AppointmentListProps) {
  const { deleteAppointment, updateAppointment, clients } = useAppointments()
  const { cases } = useData()
  const phonesByClient = useMemo(() => new Map(clients.map((client) => [client.id, client.phone])), [clients])

  const getTypeLabel = (type: string) => {
    const labels = {
      "court-session": "جلسة محكمة",
      consultation: "استشارة",
      meeting: "اجتماع",
      other: "أخرى",
    }
    return labels[type as keyof typeof labels] || type
  }

  const getTypeColor = (type: string) => {
    const colors = {
      "court-session": "bg-primary/10 text-primary border-primary/20",
      consultation: "bg-secondary/10 text-secondary border-secondary/20",
      meeting: "bg-muted/45 text-muted-foreground border-border",
      other: "bg-muted text-muted-foreground border-border",
    }
    return colors[type as keyof typeof colors] || colors.other
  }

  const handleComplete = (id: string) => {
    updateAppointment(id, { status: "completed" })
  }

  if (appointments.length === 0) {
    return (
      <Card className="border-primary/20 bg-card/90 backdrop-blur-sm">
        <CardContent className="p-12 text-center">
          <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {selectedDate ? "لا توجد مواعيد في هذا اليوم" : "لا توجد مواعيد"}
          </h3>
          <p className="text-muted-foreground">ابدأ بإضافة موعد جديد من الزر أعلاه</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {appointments.map((appointment) => {
        const related = cases.filter(record => record.clientId === appointment.clientId && (appointment.caseId ? record.id === appointment.caseId : !!appointment.caseNumber?.trim() && record.caseNumber?.trim() === appointment.caseNumber.trim()))
        const linkedCase = related.length === 1 ? related[0] : undefined
        const whatsapp = appointment.status === "scheduled" ? getWhatsAppDraft(phonesByClient.get(appointment.clientId)) : undefined
        return (
        <Card
          key={appointment.id}
          id={`record-${appointment.id}`}
          tabIndex={-1}
          className="focus-visible:ring-2 focus-visible:ring-ring border-primary/20 bg-card/90 backdrop-blur-sm hover:shadow-lg transition-shadow"
        >
          <CardContent className="p-6">
            <div className="flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-start">
              <div className="flex-1 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-secondary/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-secondary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-primary mb-1">{appointment.title}</h3>
                    <p className="text-sm text-muted-foreground mb-2">العميل: {appointment.clientName}</p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className={getTypeColor(appointment.type)}>
                        {getTypeLabel(appointment.type)}
                      </Badge>
                      {appointment.status === "completed" && (
                        <Badge variant="outline" className="bg-primary/8 text-primary border-primary/22">
                          <CheckCircle className="w-3 h-3 ml-1" />
                          مكتمل
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span>{!selectedDate && <>{parseCalendarDate(appointment.date).toLocaleDateString("ar-SY-u-nu-latn")} · </>}<bdi>{latinDigits(appointment.time)}</bdi></span>
                  </div>
                  {appointment.location && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="w-4 h-4" />
                      <span>{appointment.location}</span>
                    </div>
                  )}
                  {appointment.caseNumber && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="w-4 h-4" />
                      <span>قضية رقم: <bdi>{latinDigits(appointment.caseNumber)}</bdi></span>
                      {linkedCase && <Link className="text-primary underline" href={`/dashboard/cases?open=${encodeURIComponent(linkedCase.id)}`}>فتح ملف القضية</Link>}
                    </div>
                  )}
                </div>

                {appointment.description && (
                  <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">{appointment.description}</p>
                )}

                {appointment.nextAppointment && (
                  <div className="bg-secondary/10 border border-secondary/20 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertCircle className="w-4 h-4 text-secondary" />
                      <span className="text-sm font-semibold text-secondary">الموعد التالي</span>
                    </div>
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>
                        التاريخ: {parseCalendarDate(appointment.nextAppointment.date).toLocaleDateString("ar-SY-u-nu-latn")} · <bdi>{latinDigits(appointment.nextAppointment.time)}</bdi>
                      </p>
                      {appointment.nextAppointment.description && <p>{appointment.nextAppointment.description}</p>}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 sm:flex-col">
                {whatsapp && <Button asChild size="sm" variant="outline" className="gap-2">
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="فتح مسودة تذكير على واتساب، لا تُرسل تلقائياً">
                    <MessageCircle className="size-4" aria-hidden="true" /> مسودة واتساب
                  </a>
                </Button>}
                {appointment.status === "scheduled" && (
                  <Button size="sm" variant="outline" onClick={() => handleComplete(appointment.id)} className="gap-2">
                    <CheckCircle className="w-4 h-4" />
                    إكمال
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="حذف الموعد"
                  onClick={() => { if (window.confirm("حذف الموعد؟ لا يمكن التراجع.")) deleteAppointment(appointment.id) }}
                  className="gap-2 text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                  حذف
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        )
      })}
    </div>
  )
}
