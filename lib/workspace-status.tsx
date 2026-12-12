"use client"

import { WorkspacePullRefresh } from "@/components/workspace-pull-refresh"
import { WorkspaceSkeleton } from "@/components/workspace-skeleton"
import type { ReactNode } from "react"
import type { CloudState } from "./cloud-rows"

export function WorkspaceStatus({ sources, children }: { sources: CloudState[]; children: ReactNode }) {
  if (sources.some((source) => source.loading)) {
    return <WorkspaceSkeleton />
  }
  if (sources.some((source) => source.loadError)) {
    return <div className="mx-auto max-w-lg p-6">
      <p role="alert">تعذّر تحميل السجلات. تحقّق من الاتصال قبل المتابعة.</p>
      <button className="mt-3 rounded border px-3 py-2" onClick={() => sources.forEach((source) => { if (source.loadError) source.reload() })}>إعادة المحاولة</button>
    </div>
  }
  return <div data-workspace-gesture>
    <WorkspacePullRefresh loading={false} onRefresh={() => sources.forEach(source => source.reload())} />
    {sources.some((source) => source.writeError) && (
      <div role="alert" className="flex flex-wrap items-center gap-3 bg-destructive/10 p-3 text-destructive">
        لم يُحفظ التعديل. تحقّق من الاتصال أو حدّث السجلات إذا كنت تعدّل من جهاز آخر.
        <button className="underline" onClick={() => sources.forEach((source) => { if (source.writeError) source.reload() })}>تحديث السجلات</button>
        <button className="underline" onClick={() => sources.forEach((source) => source.dismissError())}>إغلاق التنبيه</button>
      </div>
    )}
    {children}
  </div>
}
