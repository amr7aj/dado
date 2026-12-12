import { latinDigits } from "@/lib/display-numbers"
import type { Case, LawyerProfile } from "@/lib/types"
import { parseCalendarDate } from "@/lib/calendar-date"
import { moneyText, PAYMENT_LABELS, type Payment } from "./case-money"

export function openPaymentReceipt(record: Case, payment: Payment, profile: LawyerProfile | null) {
  const page = window.open("", "_blank")
  if (!page) return false
  page.opener = null
  const doc = page.document
  doc.documentElement.lang = "ar"
  doc.documentElement.dir = "rtl"
  doc.title = "مَحضر – إيصال أتعاب مكتب"
  const style = doc.createElement("style")
  style.textContent = `
    *{box-sizing:border-box} body{margin:0;padding:24px;color:#142a25;font-family:Tahoma,Arial,sans-serif;background:#f8f7f2}
    main{max-width:680px;margin:auto;background:#fff;border:1px solid #d5dcd7;border-radius:12px;padding:clamp(16px,5vw,36px)}
    header{border-bottom:3px solid #b99044;padding-bottom:16px;margin-bottom:16px} h1{margin:.35em 0}
    strong.brand{color:#064e46;font-size:26px} dl{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
    dl>div{border:1px solid #d5dcd7;border-radius:7px;padding:10px;overflow-wrap:anywhere} dt{font-size:13px;color:#476357}
    dd{margin:4px 0 0;font-weight:bold} p{line-height:1.55} button{padding:10px 20px;background:#064e46;border:0;border-radius:6px;color:#fff;font:inherit;cursor:pointer}
    @media print{body{background:#fff;padding:0}main{border:0;max-width:none}button{display:none}} `
  doc.head.append(style)
  const make = (tag: string, value: string) => {
    const node = doc.createElement(tag)
    node.textContent = value
    return node
  }
  const main = doc.createElement("main")
  const banner = doc.createElement("header")
  const brand = make("strong", "مَحضر")
  brand.className = "brand"
  banner.append(brand, make("h1", "إيصال استلام أتعاب"), make("p", profile?.fullName || profile?.name || "المكتب القانوني"))
  main.append(banner)
  const details = doc.createElement("dl")
  for (const [label,value] of [
    ["رقم الإيصال",latinDigits(payment.id)], ["تاريخ الدفع",parseCalendarDate(payment.paid_on).toLocaleDateString("ar-SY-u-nu-latn",{dateStyle:"medium"})],
    ["ملف القضية",latinDigits(record.caseNumber)], ["الموكّل",record.clientName],
    ["المبلغ المستلَم",moneyText(payment.amount_minor,payment.currency)], ["طريقة الدفع",PAYMENT_LABELS[payment.method]],
  ]) {
    const row = doc.createElement("div")
    const field = make("dd",value)
    field.dir = "auto"
    row.append(make("dt",label),field)
    details.append(row)
  }
  main.append(details)
  if (payment.note) main.append(make("p","ملاحظة: " + payment.note))
  main.append(make("p","هذا إثبات داخلي لاستلام دفعة أتعاب، وليس فاتورة ضريبية أو كشف حساب أمانات."))
  const button = doc.createElement("button")
  button.type = "button"
  button.textContent = "طباعة أو حفظ PDF"
  button.onclick = () => page.print()
  main.append(button)
  doc.body.append(main)
  return true
}
