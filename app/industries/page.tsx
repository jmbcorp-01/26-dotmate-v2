import type { Metadata } from "next";
import Link from "next/link";
import { industries } from "@/lib/industries";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import KeyVisual from "@/components/KeyVisual";
import { site, pageMeta } from "@/lib/site";

const description =
  "병원 예약, 성형외과 상담 관리, 약국 재고, 유튜버 굿즈몰, 소상공인 홈페이지, 학원 관리, 제조 ERP, B2B 주문, 화장품 자사몰, 농산물 직거래까지 업종별로 필요한 시스템을 AI 중심으로 만듭니다.";

export const metadata: Metadata = pageMeta({
  title: "업종별 AX · 병원, 약국, 학원, 제조, 쇼핑몰 시스템 개발",
  description,
  path: "/industries/",
  image: "industries",
});

export default function IndustriesPage() {
  const url = `${site.url}/industries/`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#page`,
        name: "업종별 AX",
        description,
        url,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: industries.map((ind, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: ind.keyword,
            url: `${site.url}/industries/${ind.slug}/`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: `${site.url}/` },
          { "@type": "ListItem", position: 2, name: "업종별 AX", item: url },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={ld} />
      <section className="hero hero-sub-page" aria-label="업종별 AX 소개">
        <KeyVisual pos={{ dx: 0.8, dy: 0.3, mdx: 0.78, mdy: 0.22 }} />
        <div className="wrap">
          <nav className="crumb mono" aria-label="현재 위치">
            <Link href="/">dotmate</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">업종별 AX</span>
          </nav>
          <p className="svc-name">업종별 AX</p>
          <h1>
            <span className="line">업종마다</span>
            <span className="line">막히는 곳이 다릅니다.</span>
          </h1>
          <div className="hero-row">
            <p>병원은 예약 전화, 도매상은 카톡 주문, 학원은 학부모 연락. 업종마다 시간을 가장 많이 잡아먹는 일부터 AI가 맡도록 만듭니다.</p>
            <Link href="/diagnosis/" className="btn-ghost">
              무료 진단 받기 <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="sec others">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>업종을 고르세요.</h2>
            <span className="mono">{industries.length}개 업종</span>
          </div>
          <ul className="svc-list">
            {industries.map((ind, i) => (
              <li key={ind.slug}>
                <Link href={`/industries/${ind.slug}/`}>
                  <span className="no mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="nm">{ind.name}</span>
                  <span className="q">
                    <b className="ind-kw">{ind.keyword}</b>
                    {ind.summary}.
                  </span>
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand
        title="우리 업종이|목록에 없다면."
        body="지금 쓰는 시스템과 하는 일을 알려주시면|AI로 바뀌는 업무와 예상 비용을|무료로 정리해 드립니다."
        label="무료 진단 받기"
      />
    </>
  );
}
