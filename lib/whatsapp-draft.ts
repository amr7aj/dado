const draft = "مرحباً، نودّ تذكيرك بموعدك معنا. يُرجى تأكيد الحضور أو التواصل معنا لتغيير الموعد. شكراً."

export function getWhatsAppDraft(phone?: string) {
  if (!phone) return undefined
  const normalized = phone.trim().replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/[\s()-]/g, "")
  const number = normalized.startsWith("+") ? normalized.slice(1) : normalized.startsWith("00") ? normalized.slice(2) : ""
  if (!/^[1-9]\d{6,14}$/.test(number)) return undefined
  return `https://wa.me/${number}?text=${encodeURIComponent(draft)}`
}
