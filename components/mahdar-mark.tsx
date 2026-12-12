export const MAHDAR_MARK_COLOR = "#064e46"
const BRASS = "#e5ba6b"
const IVORY = "#fff8e9"

export function MahdarGlyph() {
  return (
    <g>
      <path d="M12 49V31c0-9 7-16 20-23 13 7 20 14 20 23v18h-5V31c0-6-4.9-11.6-15-17.3C21.9 19.4 17 25 17 31v18Z" fill={BRASS} />
      <path d="M23 27h13l7 7v15H23Z" fill={IVORY} />
      <path d="M36 27v7h7Z" fill={BRASS} />
      <path d="M28 37h8v2.8h-8zm0 6h10v2.8H28z" fill={MAHDAR_MARK_COLOR} />
      <path d="M12 53h40v3H12z" fill={BRASS} />
    </g>
  )
}

export function MahdarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" className={className}>
      <rect width="64" height="64" rx="14" fill={MAHDAR_MARK_COLOR} />
      <MahdarGlyph />
    </svg>
  )
}
