// Convert both Arabic-Indic digit blocks for display without changing stored IDs,
// phone numbers, edit fields, punctuation, or the surrounding Arabic text.
export function latinDigits(value: string) {
  return value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, digit => String(digit.charCodeAt(0) & 0x0f))
}
