import { services } from "@/lib/services";
import ParallaxHero from "@/components/ParallaxHero";
import { sortedProjects } from "@/lib/portfolio";
import JsonLd from "@/components/JsonLd";
import { site, pageMeta, orgId } from "@/lib/site";

export const metadata = pageMeta({
  description:
    "요구사항을 주시면 24시간 안에 직접 써 볼 수 있는 MVP로 보여 드립니다. 2017년부터 쇼핑몰, ERP, 앱, 홈페이지를 만들어 온 닷메이트. MVP 확인까지 비용 없이, 보고 나서 계약을 정하세요.",
  path: "/",
});

const homeLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${site.url}/#webpage`,
      url: `${site.url}/`,
      name: site.defaultTitle,
      inLanguage: "ko-KR",
      isPartOf: { "@id": `${site.url}/#website` },
      about: { "@id": orgId },
    },
    {
      "@type": "ItemList",
      name: "닷메이트 서비스",
      itemListElement: services.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: `${s.system} 개발 (${s.serviceType})`,
        url: `${site.url}/services/${s.slug}/`,
      })),
    },
  ],
};

export default function Home() {
  // 패럴랙스 안 '사례' 장면에 보여 줄 대표 사례 4건. '끝까지 완성한 서비스' 장면이라 개발 중인 사례는 뺍니다.
  const works = sortedProjects()
    .filter((p) => p.status !== "개발 중")
    .slice(0, 4)
    .map((p) => ({ slug: p.slug, client: p.client.replace(/^\(주\)\s*/, ""), title: p.title, img: p.thumb ?? p.image ?? "" }));

  return (
    <>
      <JsonLd data={homeLd} />
      <div className="home">
        <ParallaxHero works={works} />
      </div>
    </>
  );
}
