import { getSupabase } from "@/lib/supabase"

const BUCKET = "mahdar-case-files"
const TABLE = "mahdar_case_attachments"
const LIMIT = 10 * 1024 * 1024
export const CASE_FILE_ACCEPT = ".pdf,.jpg,.jpeg,.png"

export type CaseAttachment = {
  id: string
  case_id: string
  object_path: string
  original_name: string
  mime_type: string
  size_bytes: number
  created_at: string
}

const columns = "id,case_id,object_path,original_name,mime_type,size_bytes,created_at"
function client() {
  const instance = getSupabase()
  if (!instance) throw new Error("الاتصال بتخزين الملفات غير جاهز.")
  return instance
}

export async function listCaseFiles(caseId: string) {
  const { data, error } = await client().from(TABLE).select(columns).eq("case_id", caseId)
    .order("created_at", { ascending: false }).limit(200)
  if (error) {
    if (error.code === "42P01" || error.code === "PGRST205") throw new Error("لم يُفعّل تخزين المرفقات على هذه النسخة بعد.")
    throw new Error("تعذّر تحميل المرفقات. تحقق من اتصالك وأعد المحاولة.")
  }
  return (data ?? []) as CaseAttachment[]
}

function safeName(original: string) {
  return original.replace(/[\\/\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "_").trim()
}

async function validatedFile(file: File) {
  if (file.size < 1 || file.size > LIMIT) throw new Error("حجم الملف يجب ألّا يتجاوز 10 ميغابايت، ولا يجوز أن يكون فارغاً.")
  const suffix = file.name.split(".").at(-1)?.toLowerCase()
  const mime = suffix === "pdf" ? "application/pdf" : suffix === "png" ? "image/png" :
    suffix === "jpg" || suffix === "jpeg" ? "image/jpeg" : ""
  if (!mime) throw new Error("الأنواع المتاحة: PDF أو PNG أو JPG.")
  const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  const startsWith = (bytes: number[]) => bytes.every((value, i) => signature[i] === value)
  if (!(mime === "application/pdf" ? startsWith([37,80,68,70,45]) :
      mime === "image/png" ? startsWith([137,80,78,71,13,10,26,10]) : startsWith([255,216,255]))) {
    throw new Error("محتوى الملف لا يطابق نوعه. اختر ملف PDF أو صورة أصلية.")
  }
  const name = safeName(file.name)
  if (!name || name.length > 180) throw new Error("اختر اسماً للملف لا يتجاوز 180 محرفاً.")
  return { name, mime }
}

export async function uploadCaseFile(caseId: string, file: File) {
  const { name, mime } = await validatedFile(file)
  const db = client()
  const id = crypto.randomUUID()
  const { data, error } = await db.from(TABLE).insert({
    id, case_id: caseId, original_name: name, mime_type: mime, size_bytes: file.size,
  }).select(columns).single()
  if (error || !data) throw new Error("لم يُفتح مكان للملف. تأكد من اتصالك ومن أن القضية ما زالت موجودة.")
  const attachment = data as CaseAttachment
  const { error: uploadError } = await db.storage.from(BUCKET).upload(attachment.object_path, file, {
    contentType: mime, cacheControl: "0", upsert: false,
  })
  if (uploadError) {
    // Don't erase an uploaded file if only the network response was lost.
    // The trigger keeps its metadata if Storage did receive it.
    await db.from(TABLE).delete().eq("id", id)
    throw new Error("لم يتأكد اكتمال الرفع. حدّث قائمة المرفقات قبل إعادة المحاولة.")
  }
  return attachment
}

export async function downloadCaseFile(file: CaseAttachment) {
  const { data, error } = await client().storage.from(BUCKET).download(file.object_path)
  if (error || !data) throw new Error("تعذّر تنزيل الملف. أعد المحاولة أو احذف المرفق وأعد رفعه إذا لم يكتمل الرفع.")
  // This is a private, authenticated fetch, not a public or transferable signed link.
  const source = URL.createObjectURL(new Blob([data], { type: "application/octet-stream" }))
  const anchor = document.createElement("a")
  anchor.href = source
  anchor.download = safeName(file.original_name) || "attachment"
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(source), 30_000)
}

export async function removeCaseFile(file: CaseAttachment) {
  const db = client()
  const { error: storageError } = await db.storage.from(BUCKET).remove([file.object_path])
  if (storageError) throw new Error("تعذّر حذف نسخة الملف. أعد المحاولة.")
  const { error } = await db.from(TABLE).delete().eq("id", file.id)
  if (error) throw new Error("حُذفت نسخة الملف، لكن تعذّر تنظيف سجلّ المرفق. أعد المحاولة.")
}
