import { ImageResponse } from "next/og"

export function renderIcon(size: number) {
  return new ImageResponse(
    <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: "#162f32" }}>
      <svg width={Math.round(size * .66)} height={Math.round(size * .66)} viewBox="0 0 48 48" fill="none">
        <path d="M14 35V20c0-5.523 4.477-10 10-10s10 4.477 10 10v15H14Z" stroke="#e4cc99" strokeWidth="2" />
        <path d="M19 30V22a5 5 0 0 1 10 0v8H19Z" fill="#e4cc99" />
        <path d="M12 38h24" stroke="#e4cc99" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>,
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400" } },
  )
}
