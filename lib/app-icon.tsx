import { ImageResponse } from "next/og"

export function renderIcon(size: number) {
  return new ImageResponse(
    <div style={{
      width: size, height: size, display: "flex", alignItems: "center",
      justifyContent: "center", background: "#172844", color: "#f8e3bf",
      fontSize: Math.floor(size * .48), fontWeight: 700,
    }}>D</div>,
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400" } },
  )
}
