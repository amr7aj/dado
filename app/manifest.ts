import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "مَحضر | المكتب القانوني",
    short_name: "مَحضر",
    description: "أجندة للجلسات والقضايا والموكّلين والمهام",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f4ef",
    theme_color: "#064e46",
    icons: [
      { src: "/assets/brand/icons-v2/app-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/assets/brand/icons-v2/app-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/assets/brand/icons-v2/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
