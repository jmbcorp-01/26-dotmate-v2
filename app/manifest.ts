import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "닷메이트 | 먼저 보고, 그다음에 정하세요",
    short_name: "닷메이트",
    description: "요구사항을 받으면 24시간 안에 MVP로 먼저 보여 주는 개발 회사, 닷메이트",
    lang: "ko",
    start_url: "/",
    display: "browser",
    background_color: "#050506",
    theme_color: "#050506",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
