export const MAHDAR_MARK_COLOR = "#064e46"
const BRASS = "#e5ba6b"
const IVORY = "#fff8e9"

// Vector adaptation of the approved concept 04 (Arabic signature).
// The original artwork is retained in public/assets/brand.
export function MahdarGlyph({ ink = IVORY }: { ink?: string } = {}) {
  return (
    <g transform="translate(18.61 8.4) scale(.065)">
      <path fill={ink} fillRule="evenodd" d="M223 92 410 0V185Q410 209 365 233L274 281 274 320 0 506V412L220 286 145 265 90 304V231L169 189 223 205ZM269 144V188L346 149V106Z"/>
      <path fill={BRASS} d="M288 298 369 262V313L288 350Z"/>
      <path fill={ink} fillRule="evenodd" d="M68 487 121 454V503L161 500V438L213 401V451L255 390 381 337Q410 323 411 342V501L349 547 122 571V615L0 727V636L68 583ZM257 445V485L346 468V420Z"/>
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
