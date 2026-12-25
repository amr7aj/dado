"use client"

import { SectionNav } from "@/components/section-nav"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { ChevronDown, Download, LogOut, User } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MahdarMark } from "@/components/mahdar-mark"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { WorkspaceSearch } from "@/components/workspace-search"
import { ViewToolItems, useViewTools } from "@/components/view-tools"
import { NotificationBadge } from "@/components/notification-badge"

export function DashboardHeader() {
  const { user, logout } = useAuth()
  const viewTools = useViewTools()

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <header className="sticky top-0 z-20 border-b bg-card/97 shadow-[0_1px_0_#103e3010]">
      <div className="mx-auto flex min-h-16 max-w-[87rem] items-center justify-between gap-2 ps-4 pe-3 py-2.5 lg:px-7 xl:px-9">
        <div className="flex min-w-0 items-center gap-2.5">
          <MahdarMark className="size-9 shrink-0" />
          <div className="min-w-0">
          <p className="truncate text-sm font-bold text-primary sm:text-lg">مَحضر <span className="hidden text-muted-foreground sm:inline">· مساحة المكتب</span></p>
          <p className="mahdar-date truncate text-sm text-muted-foreground">
            {new Date().toLocaleDateString("ar-SY-u-nu-latn", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
          </div>
        </div>

        <div className="flex items-center shrink-0 gap-1 sm:gap-2">
          <WorkspaceSearch />
          <NotificationBadge />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button aria-label="قائمة الحساب" variant="outline" className="min-h-11 gap-2 border-border bg-card px-1.5 sm:px-2">
                <Avatar className="size-8 ring-1 ring-border">
                  <AvatarFallback className="bg-accent font-semibold text-accent-foreground">
                    {user ? getInitials(user.name) : "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden max-w-48 text-right md:block">
                  <p className="truncate text-sm font-medium">{user?.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                </div>
                <ChevronDown size={15} strokeWidth={1.5} className="hidden text-muted-foreground sm:block" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>حسابي</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/dashboard/profile"><User strokeWidth={1.5} className="ml-2 h-4 w-4" />الملف الشخصي</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings#mahdar-install-slot"><Download strokeWidth={1.5} className="ml-2 h-4 w-4" />تثبيت التطبيق</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <ViewToolItems tools={viewTools} />
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={logout}
                className="text-destructive focus:text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut strokeWidth={1.5} className="ml-2 h-4 w-4" />
                <span>تسجيل الخروج</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <SectionNav className="sub-bar" />
    </header>
  )
}
