import type { ReactNode } from "react"
import { FolderOpen, type LucideIcon } from "lucide-react"
import { EmptyAgendaArt } from "@/components/empty-agenda-art"
import { cn } from "@/lib/utils"

export function EmptyState({
  title, description, children, artwork, icon: Icon = FolderOpen, className,
}: {
  title: string
  description: string
  children?: ReactNode
  artwork?: "agenda"
  icon?: LucideIcon
  className?: string
}) {
  return (
    <section className={cn("mahdar-paper flex min-w-0 flex-col items-center gap-4 rounded-xl border bg-card px-4 py-8 text-center sm:px-8 sm:py-12", className)} aria-label={title}>
      {artwork === "agenda" ? <EmptyAgendaArt /> : (
        <span aria-hidden className="grid size-12 place-items-center rounded-xl border border-primary/25 bg-accent text-accent-foreground">
          <Icon size={24} strokeWidth={1.5} />
        </span>
      )}
      <div className="space-y-2">
        <p className="text-xl font-semibold leading-snug">{title}</p>
        <p className="max-w-[42ch] text-base leading-7 text-muted-foreground">{description}</p>
      </div>
      {children && <div className="flex flex-wrap justify-center gap-2">{children}</div>}
    </section>
  )
}
