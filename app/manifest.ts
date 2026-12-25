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
      { src: "/icons/192?v=signature-04-v1", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512?v=signature-04-v1", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512?v=signature-04-v1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
