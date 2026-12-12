"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { Download, FileText, Paperclip, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  CASE_FILE_ACCEPT, listCaseFiles, uploadCaseFile, removeCaseFile, downloadCaseFile, type CaseAttachment,
} from "@/lib/case-attachments"

const sizeFormat = new Intl.NumberFormat("ar", { maximumFractionDigits: 1 })
function fileSize(bytes: number) {
  return bytes >= 1024 * 1024 ? sizeFormat.format(bytes / (1024 * 1024)) + " م.ب" :
    sizeFormat.format(Math.max(0.1, bytes / 1024)) + " ك.ب"
}
function problem(error: unknown) {
  return error instanceof Error ? error.message : "تعذّرت العملية. حاول مجدداً."
}

export function CaseAttachments({ caseId, title, onClose }: {
  caseId: string
  title: string
  onClose: () => void
}) {
  const [files, setFiles] = useState<CaseAttachment[]>([])
  const [pending, setPending] = useState("تحميل المرفقات…")
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [loaded, setLoaded] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const running = useRef(false)

  useEffect(() => {
    let active = true
    listCaseFiles(caseId).then((rows) => {
      if (active) { setFiles(rows); setLoaded(true) }
    }).catch((failure) => {
      if (active) setError(problem(failure))
    }).finally(() => { if (active) setPending("") })
    return () => { active = false }
  }, [caseId])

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
      const row = await uploadCaseFile(caseId, file)
      setFiles((old) => [row, ...old])
      if (input.current) input.current.value = ""
      setNotice("رُفع الملف.")
    })
  }

  return (
    <Dialog open onOpenChange={(open) => {
      if (!open && !running.current) onClose()
    }}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-xl max-h-[85dvh] overflow-y-auto" dir="rtl">
        <DialogHeader className="pe-8">
          <DialogTitle className="break-words text-start">مرفقات القضية</DialogTitle>
          <DialogDescription className="break-words text-start">{title}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <form onSubmit={submit} className="space-y-2 rounded-lg border p-3">
            <label htmlFor="case-file-upload" className="block text-sm font-medium">أضف مرفقاً خاصاً</label>
            <Input ref={input} id="case-file-upload" type="file" accept={CASE_FILE_ACCEPT}
              aria-describedby="case-file-types" disabled={!!pending || !loaded} className="h-auto min-h-11" />
            <p id="case-file-types" className="text-xs text-muted-foreground">PDF أو JPG أو PNG، حتى 10 ميغابايت للملف.</p>
            <Button type="submit" className="min-h-11" disabled={!!pending || !loaded}><Paperclip aria-hidden className="size-4" /> رفع الملف</Button>
          </form>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold">المرفقات المحفوظة</h3>
            <Button type="button" variant="ghost" size="sm" disabled={!!pending}
              onClick={() => void run("تحميل المرفقات…", async () => {
                setFiles(await listCaseFiles(caseId)); setLoaded(true)
              })}>تحديث</Button>
          </div>
          {pending && <p role="status" className="text-sm text-muted-foreground">{pending}</p>}
          {notice && <p role="status" className="text-sm">{notice}</p>}
          {error && <p role="alert" className="rounded border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {loaded && !files.length && <p className="text-sm text-muted-foreground">ما في مرفقات لهالقضية بعد.</p>}
          <ul className="space-y-2">
            {files.map((file) => (
              <li key={file.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0">
                    <bdi className="block break-all text-sm font-medium">{file.original_name}</bdi>
                    <p className="text-xs text-muted-foreground">{fileSize(file.size_bytes)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button type="button" variant="outline" size="icon" className="size-11" disabled={!!pending}
                    aria-label={"تنزيل " + file.original_name} title="تنزيل"
                    onClick={() => void run("جارٍ تجهيز التنزيل…", () => downloadCaseFile(file))}><Download aria-hidden className="size-4" /></Button>
                  <Button type="button" variant="ghost" size="icon" className="size-11 text-destructive" disabled={!!pending}
                    aria-label={"حذف " + file.original_name} title="حذف"
                    onClick={() => {
                      if (!window.confirm("حذف المرفق نهائياً من هذه القضية؟")) return
                      void run("جارٍ حذف الملف…", async () => {
                        await removeCaseFile(file)
                        setFiles((old) => old.filter((item) => item.id !== file.id))
                        setNotice("حُذف المرفق.")
                      })
                    }}><Trash2 aria-hidden className="size-4" /></Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  )
}
