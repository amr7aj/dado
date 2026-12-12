export function dateKey(date = new Date()): string {
  const pad = (part: number) => String(part).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function addCalendarDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount, 12)
}

export function parseCalendarDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day, 12)
}

export function daysBetween(from: string, to: string): number {
  const ordinal = (key: string) => Date.parse(`${key}T00:00:00Z`) / 86_400_000
  return ordinal(to) - ordinal(from)
}
