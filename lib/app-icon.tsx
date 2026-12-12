import { ImageResponse } from "next/og"
import { MAHDAR_MARK_COLOR, MahdarGlyph } from "@/components/mahdar-mark"

export function renderIcon(size: number) {
  // The full-bleed tile is maskable; the artwork stays inside its central safe zone.
  const glyphSize = Math.round(size * .82)
  return new ImageResponse(
    <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: MAHDAR_MARK_COLOR }}>
      <svg width={glyphSize} height={glyphSize} viewBox="0 0 64 64" fill="none">
        {MahdarGlyph()}
      </svg>
    </div>,
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400" } },
  )
}
