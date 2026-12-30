import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Motion from "@/components/Motion";
import ConsultButton from "@/components/ConsultButton";
import JsonLd from "@/components/JsonLd";
import { site, verification, orgId, sameAs } from "@/lib/site";
import { situations } from "@/lib/company";

const verificationMeta: Metadata["verification"] = {
  ...(verification.google ? { google: verification.google } : {}),
  other: {
    ...(verification.naver ? { "naver-site-verification": verification.naver } : {}),
    ...(verification.bing ? { "msvalidate.01": verification.bing } : {}),
  },
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: site.defaultTitle,
    template: "%s | 닷메이트",
  },
  description:
    "요구사항을 주시면 24시간 안에 직접 써 볼 수 있는 MVP로 보여 드립니다. 2017년부터 쇼핑몰, ERP, 앱, 홈페이지를 만들어 온 닷메이트. MVP 확인까지 비용 없이, 보고 나서 계약을 정하세요.",
  applicationName: site.name,
  keywords: ["MVP 개발", "24시간 MVP", "무료 MVP", "시제품 개발", "외주 개발", "쇼핑몰 개발", "ERP 개발", "앱 개발", "홈페이지 제작", "AI 검색 최적화", "닷메이트", "dotmate"],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  formatDetection: { telephone: false, email: false, address: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
  verification: verificationMeta,
  // 페이지마다 pageMeta()로 덮어씁니다. 여기에는 대표 주소(canonical)를 두지 않습니다.
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: site.name,
    images: [{ url: "/og/home.png", width: 1200, height: 630, alt: site.slogan }],
  },
  twitter: { card: "summary_large_image", images: ["/og/home.png"] },
};

export const viewport: Viewport = {
  themeColor: "#050506",
};

const orgLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": orgId,
      name: site.name,
      alternateName: [site.nameEn, ".mate", "닷메이트(dotmate)"],
      url: `${site.url}/`,
      logo: { "@type": "ImageObject", url: `${site.url}/icon-512.png`, width: 512, height: 512 },
      image: `${site.url}/og/home.png`,
      description: site.description,
      slogan: site.slogan,
      foundingDate: site.foundingYear,
      taxID: site.businessNumber,
      email: site.email,
      telephone: site.phone,
      address: {
        "@type": "PostalAddress",
        addressCountry: "KR",
        addressRegion: site.address.region,
        addressLocality: site.address.locality,
        streetAddress: site.address.street,
      },
      areaServed: { "@type": "Country", name: "대한민국" },
      knowsAbout: [
        "MVP 개발",
        "무료 MVP",
        "외주 개발",
        "중단된 개발 프로젝트 이어받기",
        "AI로 만든 서비스 출시 전 점검",
        "쇼핑몰 구축",
        "ERP 구축",
        "앱 개발",
        "홈페이지 제작",
        "중소기업 AX 전환",
        "AI 업무 자동화",
        "AI 검색 최적화",
      ],
      ...(sameAs.length ? { sameAs } : {}),
      subjectOf: { "@type": "AboutPage", url: `${site.url}/company/` },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "닷메이트에 맡기는 일",
        itemListElement: situations.map((s) => ({
          "@type": "Offer",
          url: `${site.url}${s.href}`,
          itemOffered: { "@type": "Service", name: s.title, description: s.body, provider: { "@id": orgId } },
        })),
      },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        email: site.email,
        telephone: site.phone,
        availableLanguage: ["ko"],
        url: `${site.url}/start/request/`,
      },
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      url: `${site.url}/`,
      name: site.name,
      alternateName: site.nameEn,
      inLanguage: "ko-KR",
      publisher: { "@id": orgId },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* 첫 화면이 그려지기 전에 모션 사용 여부를 정합니다. 스크립트가 3초 안에 준비되지 않으면 모션을 끄고 내용을 그대로 보여줍니다. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;var r=document.documentElement;r.classList.add('js-motion');if(location.pathname==='/')r.classList.add('px-cover');setTimeout(function(){if(!window.__motionReady)r.classList.remove('js-motion')},3000)}catch(e){}})();",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* 라벨용 고정폭 글꼴. 불러오지 못하면 시스템 고정폭 글꼴로 보입니다. */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&display=swap" />
        <JsonLd data={orgLd} />
      </head>
      <body>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <ConsultButton />
        <Motion />
      </body>
    </html>
  );
}
