"use client"

import { latinDigits } from "@/lib/display-numbers"
import type { Client } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowUpLeft, CalendarDays, Mail, Phone, FileText, Trash2, Pencil } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface ClientCardProps {
  client: Client
  appointmentCount: number
  onEdit: (client: Client) => void
  onDelete: (id: string) => void
  onViewDetails: (client: Client) => void
}

export function ClientCard({ client, appointmentCount, onEdit, onDelete, onViewDetails }: ClientCardProps) {
  const initials = client.name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("")
  return (
    <Card id={`record-${client.id}`} tabIndex={-1} className="h-full overflow-hidden focus-visible:ring-2 focus-visible:ring-ring">
      <CardContent className="flex h-full flex-col gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 font-bold text-primary" aria-hidden="true">{initials}</div>
          <div className="min-w-0 flex-1">
            <h3 className="break-words font-bold text-foreground">{client.name}</h3>
            <p className="mt-1 flex min-w-0 items-center gap-2 text-sm text-muted-foreground"><Phone className="size-4 shrink-0" aria-hidden="true" /><bdi className="truncate">{latinDigits(client.phone)}</bdi></p>
          </div>
        </div>
        <div className="space-y-2 border-t border-border/70 pt-3">
          {client.email && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Mail aria-hidden="true" className="size-4 shrink-0" /><bdi className="truncate">{client.email}</bdi></p>}
          {client.caseNumber && <p className="flex items-center gap-2 text-sm text-muted-foreground"><FileText aria-hidden="true" className="size-4 shrink-0" />القضية <bdi>{latinDigits(client.caseNumber)}</bdi></p>}
          {client.notes && <p className="line-clamp-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">{client.notes}</p>}
          <Badge variant="outline" className="w-fit gap-1.5 border-primary/20 text-foreground"><CalendarDays className="size-3" aria-hidden="true" />{appointmentCount} موعد</Badge>
        </div>
        <div className="mt-auto flex items-center gap-2 border-t border-border/70 pt-3">
          <Button size="sm" variant="outline" className="min-h-10 flex-1 justify-between" onClick={() => onViewDetails(client)}>التفاصيل<ArrowUpLeft className="size-4" aria-hidden="true" /></Button>
          <Button size="icon" variant="ghost" aria-label="تعديل العميل" onClick={() => onEdit(client)}><Pencil className="size-4" aria-hidden="true" /></Button>
          <Button size="icon" variant="ghost" aria-label="حذف العميل" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => onDelete(client.id)}><Trash2 className="size-4" aria-hidden="true" /></Button>
        </div>
      </CardContent>
    </Card>
  )
}
