"use client"

import { confirmSave } from "@/lib/save-feedback"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Download, Eye, FileText, Paperclip, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  CASE_FILE_ACCEPT, ATTACHMENT_CATEGORIES, listCaseFiles, uploadCaseFile, removeCaseFile, downloadCaseFile,
  categorizeCaseFile, previewCaseImage, type AttachmentCategory, type CaseAttachment,
} from "@/lib/case-attachments"

const sizeFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 })
function fileSize(bytes: number) {
  return bytes >= 1024 * 1024 ? sizeFormat.format(bytes / (1024 * 1024)) + " م.ب" :
    sizeFormat.format(Math.max(0.1, bytes / 1024)) + " ك.ب"
}
function problem(error: unknown) {
  return error instanceof Error ? error.message : "تعذّرت العملية. حاول مجدداً."
}

export function CaseAttachments({ caseId, onChanged }: { caseId: string; onChanged: (rows: CaseAttachment[]) => void }) {
  const [category, setCategory] = useState<AttachmentCategory>("other")
  const [filter, setFilter] = useState<AttachmentCategory | "all">("all")
  const [preview, setPreview] = useState<{ file: CaseAttachment; url: string | null } | null>(null)
  const mounted = useRef(true)
  const [files, setFiles] = useState<CaseAttachment[]>([])
  const [pending, setPending] = useState("تحميل المرفقات…")
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [loaded, setLoaded] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const running = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => () => { if (preview?.url) URL.revokeObjectURL(preview.url) }, [preview])

  useEffect(() => {
    let active = true
    listCaseFiles(caseId).then((rows) => {
      if (active) { setFiles(rows); onChanged(rows); setLoaded(true) }
    }).catch((failure) => {
      if (active) setError(problem(failure))
    }).finally(() => { if (active) setPending("") })
    return () => { active = false }
  }, [caseId, onChanged])

  async function run(label: string, operation: () => Promise<void>) {
    if (pending || running.current) return
    running.current = true
    setPending(label)
    setError("")
    setNotice("")
    try { await operation() }
    catch (failure) { setError(problem(failure)) }
    finally { running.current = false; setPending("") }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const file = input.current?.files?.[0]
    if (!file) { setError("اختر ملفاً أولاً."); return }
    void run("جارٍ رفع الملف…", async () => {
      const row = await uploadCaseFile(caseId, file, category)
      const rows = [row, ...files]
      setFiles(rows); onChanged(rows); setFilter("all")
      if (input.current) input.current.value = ""
      setNotice("رُفع الملف.")
      confirmSave("رُفع المستند", "create")
    })
  }

  return (
    <div className="space-y-4">
          <form onSubmit={submit} className="space-y-2 rounded-lg border p-3">
            <label htmlFor="case-file-upload" className="block text-sm font-medium">أضف مرفقاً خاصاً</label>
            <Input ref={input} id="case-file-upload" type="file" accept={CASE_FILE_ACCEPT}
              aria-describedby="case-file-types" disabled={!!pending || !loaded} className="h-auto min-h-11" />
            <p id="case-file-types" className="text-xs text-muted-foreground">PDF أو JPG أو PNG، حتى 10 ميغابايت للملف.</p>
            <label htmlFor="file-category" className="block text-sm font-medium">تصنيف الملف</label>
            <select id="file-category" value={category} onChange={(e) => setCategory(e.target.value as AttachmentCategory)}
              className="min-h-11 w-full rounded-md border bg-background px-2" disabled={!!pending || !loaded}>
              {Object.entries(ATTACHMENT_CATEGORIES).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <Button type="submit" className="min-h-11" disabled={!!pending || !loaded}><Paperclip aria-hidden className="size-4" /> رفع الملف</Button>
          </form>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold">المرفقات المحفوظة</h3>
            <Button type="button" variant="ghost" size="sm" disabled={!!pending}
              onClick={() => void run("تحميل المرفقات…", async () => {
                const rows = await listCaseFiles(caseId); setFiles(rows); onChanged(rows); setLoaded(true)
              })}>تحديث</Button>
          </div>
          {pending && <p role="status" className="text-sm text-muted-foreground">{pending}</p>}
          {notice && <p role="status" className="text-sm">{notice}</p>}
          {error && <p role="alert" className="rounded border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {loaded && !files.length && <p className="text-sm text-muted-foreground">ما في مرفقات لهالقضية بعد.</p>}
          {files.length > 0 && <label className="flex items-center gap-2 text-sm">عرض حسب التصنيف
            <select value={filter} onChange={(e) => setFilter(e.target.value as AttachmentCategory | "all")} className="min-h-11 rounded-md border bg-background px-2">
              <option value="all">جميع الملفات</option>
              {Object.entries(ATTACHMENT_CATEGORIES).map(([key,label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>}
          {preview && <section aria-label="معاينة المستند" className="space-y-3 rounded-lg border bg-muted/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <bdi className="min-w-0 break-all text-sm font-medium">{preview.file.original_name}</bdi>
              <Button type="button" size="sm" variant="outline" onClick={() => setPreview(null)}>إغلاق</Button>
            </div>
            {preview.url ? <><div className="flex justify-center">
              {/* An authenticated, validated raster-only object URL. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview.url} alt="صورة المرفق المحدد" className="max-h-56 max-w-full rounded object-contain" />
            </div></> : <p className="text-sm text-muted-foreground">مستند PDF · {fileSize(preview.file.size_bytes)} · للتصفح نزّل الملف وافتحه في قارئ PDF.</p>}
          </section>}
          {loaded && filter !== "all" && !files.some((file) => file.category === filter) &&
            <p className="text-sm text-muted-foreground">لا توجد مرفقات بهذا التصنيف.</p>}
          <ul className="space-y-2">
            {files.filter((file) => filter === "all" || file.category === filter).map((file) => (
              <li key={file.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0">
                    <bdi className="block break-all text-sm font-medium">{file.original_name}</bdi>
                    <p className="text-xs text-muted-foreground">{fileSize(file.size_bytes)} · {ATTACHMENT_CATEGORIES[file.category]}</p>
                    <select aria-label={"تصنيف " + file.original_name} value={file.category} disabled={!!pending}
                      className="mt-1 h-8 max-w-full rounded border bg-background px-1 text-xs"
                      onChange={(event) => {
                        const value = event.target.value as AttachmentCategory
                        void run("حفظ تصنيف الملف…", async () => {
                          const updated = await categorizeCaseFile(file, value)
                          confirmSave("حُفظ تصنيف المستند", "edit")
                          const rows = files.map((item) => item.id === updated.id ? updated : item)
                          setFiles(rows); onChanged(rows)
                        })
                      }}>{Object.entries(ATTACHMENT_CATEGORIES).map(([key,label]) => <option key={key} value={key}>{label}</option>)}</select>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button type="button" variant="outline" size="icon" className="size-11" disabled={!!pending}
                    aria-label={"معاينة " + file.original_name} title="معاينة"
                    onClick={() => void run("تحضير المعاينة…", async () => {
                      const url = await previewCaseImage(file)
                      if (mounted.current) setPreview({ file, url })
                      else if (url) URL.revokeObjectURL(url)
                    })}><Eye aria-hidden className="size-4" /></Button>
                  <Button type="button" variant="outline" size="icon" className="size-11" disabled={!!pending}
                    aria-label={"تنزيل " + file.original_name} title="تنزيل"
                    onClick={() => void run("جارٍ تجهيز التنزيل…", () => downloadCaseFile(file))}><Download aria-hidden className="size-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11 text-destructive" disabled={!!pending}
                    aria-label={"حذف " + file.original_name} title="حذف"
                    onClick={() => {
                      if (!window.confirm("حذف المرفق نهائياً من هذه القضية؟")) return
                      void run("جارٍ حذف الملف…", async () => {
                        await removeCaseFile(file)
                        const rows = files.filter((item) => item.id !== file.id)
                        setFiles(rows); onChanged(rows)
                        if (preview?.file.id === file.id) setPreview(null)
                        setNotice("حُذف المرفق.")
                        confirmSave("حُذف المرفق", "remove")
                      })
                    }}><Trash2 aria-hidden className="size-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
    </div>
  )
}
