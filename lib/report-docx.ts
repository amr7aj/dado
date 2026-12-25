import { formatReportAmount, type Report } from "./report-data.ts"
import { CURRENCY_LABELS, CURRENCY_SYMBOLS } from "./case-money.ts"

export const reportDocxType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

const utf8 = new TextEncoder()
const crc32 = (bytes: Uint8Array) => {
  let crc = -1
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  return (crc ^ -1) >>> 0
}

// Small stored ZIP for these bounded XML parts. No dependency or server upload.
function archive(entries: readonly [string, string][]) {
  const files = entries.map(([path, text]) => {
    const name = utf8.encode(path)
    const data = utf8.encode(text)
    return { name, data, crc: crc32(data) }
  })
  const localSize = files.reduce((total, f) => total + 30 + f.name.length + f.data.length, 0)
  const centralSize = files.reduce((total, f) => total + 46 + f.name.length, 0)
  const buffer = new ArrayBuffer(localSize + centralSize + 22)
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  const u16 = (where: number, value: number) => view.setUint16(where, value, true)
  const u32 = (where: number, value: number) => view.setUint32(where, value, true)
  let local = 0
  let central = localSize
  for (const f of files) {
    u32(local, 0x04034b50)
    u16(local + 4, 20)
    u16(local + 6, 0x800)
    u16(local + 12, 0x21)
    u32(local + 14, f.crc)
    u32(local + 18, f.data.length)
    u32(local + 22, f.data.length)
    u16(local + 26, f.name.length)
    bytes.set(f.name, local + 30)
    bytes.set(f.data, local + 30 + f.name.length)
    u32(central, 0x02014b50)
    u16(central + 4, 20)
    u16(central + 6, 20)
    u16(central + 8, 0x800)
    u16(central + 14, 0x21)
    u32(central + 16, f.crc)
    u32(central + 20, f.data.length)
    u32(central + 24, f.data.length)
    u16(central + 28, f.name.length)
    u32(central + 42, local)
    bytes.set(f.name, central + 46)
    local += 30 + f.name.length + f.data.length
    central += 46 + f.name.length
  }
  u32(central, 0x06054b50)
  u16(central + 8, files.length)
  u16(central + 10, files.length)
  u32(central + 12, centralSize)
  u32(central + 16, localSize)
  return buffer
}

const version = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }
function xml(value: string) {
  return Array.from(value ?? "").filter(character => {
    const point = character.codePointAt(0) ?? 0
    return point === 9 || point === 10 || point === 13 || (point >= 0x20 && point <= 0xd7ff) ||
      (point >= 0xe000 && point <= 0xfffd) || (point >= 0x10000 && point <= 0x10ffff)
  }).join("").replace(/[&<>"']/g, c => escapes[c])
}
function p(line: string, tone: "title" | "section" | "text" = "text") {
  const size = tone === "title" ? 42 : tone === "section" ? 30 : 23
  const emphasis = tone !== "text" ? '<w:b/><w:bCs/><w:color w:val="146653"/>' : ""
  return '<w:p><w:pPr><w:spacing w:after="140"/><w:bidi/><w:jc w:val="right"/></w:pPr><w:r><w:rPr>' +
    '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>' + emphasis +
    '<w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/><w:rtl/><w:lang w:bidi="ar-SY"/></w:rPr>' +
    '<w:t xml:space="preserve">' + xml(line) + '</w:t></w:r></w:p>'
}
const contentTypes = version + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
const relationships = version + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'

export function makeReportDocx(report: Report, includeTitles = false) {
  const { period, sessionsCount, tasksCount } = report
  const maxRows = 300
  const body: string[] = [
    p(period.kind === "week" ? "مَحضر | التقرير الأسبوعي" : "مَحضر | التقرير الشهري", "title"),
    p("الفترة: " + period.start + " إلى " + period.end + " (شاملة)"),
    p("جلسات المحكمة", "section"),
    p("الإجمالي: " + report.sessions.length + " | مجدولة: " + sessionsCount.scheduled + " | مكتملة: " +
      sessionsCount.completed + " | ملغاة: " + sessionsCount.cancelled),
  ]
  if (includeTitles) {
    for (const item of report.sessions.slice(0, maxRows)) body.push(p(item.date + " " + (item.time || "") + " | " + String(item.title ?? "").slice(0, 280)))
    if (report.sessions.length > maxRows) body.push(p("التفاصيل تعرض أول 300 سجل؛ الإجمالي يشمل كامل الفترة."))
  }
  body.push(p("المهام المستحقة خلال الفترة", "section"))
  body.push(p("الإجمالي: " + report.tasks.length + " | معلّقة: " + tasksCount.pending + " | قيد العمل: " +
    tasksCount["in-progress"] + " | مكتملة حالياً: " + tasksCount.completed))
  if (includeTitles) {
    for (const item of report.tasks.slice(0, maxRows)) body.push(p(item.dueDate + " | " + String(item.title ?? "").slice(0, 280)))
    if (report.tasks.length > maxRows) body.push(p("التفاصيل تعرض أول 300 سجل؛ الإجمالي يشمل كامل الفترة."))
  }
  body.push(p("الدفعات المسجّلة", "section"))
  if (!report.collections) body.push(p("بيانات الدفعات غير متاحة. لا يمثل ذلك صفراً."))
  else if (!report.collections.length) body.push(p("لا توجد دفعات مسجّلة خلال الفترة."))
  else for (const item of report.collections) body.push(p(CURRENCY_LABELS[item.currency] + " " + formatReportAmount(item.amountMinor, item.currency) + " " + CURRENCY_SYMBOLS[item.currency] + " | عدد الدفعات: " + item.count))
  body.push(p("مصدر التقرير: السجلات الحالية في مَحضر. تُصنّف المهام بحسب تاريخ الاستحقاق، وليس تاريخ الإكمال. المبالغ المقبوضة مأخوذة من الدفعات المؤرّخة فقط؛ لا تُجمع العملات المختلفة."))
  const doc = version + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:body>' + body.join("") + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>'
  return archive([["[Content_Types].xml", contentTypes], ["_rels/.rels", relationships], ["word/document.xml", doc]])
}
