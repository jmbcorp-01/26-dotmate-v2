import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { industries, getIndustry } from "@/lib/industries";
import { services } from "@/lib/services";
import { projects } from "@/lib/portfolio";
import AxName from "@/components/AxName";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import KeyVisual from "@/components/KeyVisual";
import { site, pageMeta, orgId } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return industries.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const ind = getIndustry(slug);
  if (!ind) return {};
  return pageMeta({
    title: ind.seoTitle,
    description: ind.seoDescription,
    path: `/industries/${ind.slug}/`,
    image: `industry-${ind.slug}`,
  });
}

export default async function IndustryPage({ params }: Props) {
  const { slug } = await params;
  const ind = getIndustry(slug);
  if (!ind) notFound();

  const url = `${site.url}/industries/${ind.slug}/`;
  const linked = ind.services.map((s) => services.find((o) => o.slug === s)!).filter(Boolean);
  const cases = ind.cases.map((c) => projects.find((p) => p.slug === c)!).filter(Boolean);
  const others = industries.filter((o) => o.slug !== ind.slug);

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: ind.keyword,
        serviceType: ind.serviceType,
        description: `${ind.summary}. ${ind.after.join(" ")}`,
        url,
        image: `${site.url}/og/industry-${ind.slug}.png`,
        provider: { "@id": orgId },
        areaServed: { "@type": "Country", name: "대한민국" },
        audience: { "@type": "BusinessAudience", audienceType: ind.audience },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: `${ind.name} 맞춤 구성`,
          itemListElement: ind.build.map((b) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: b.title, description: b.body },
          })),
        },
        isRelatedTo: linked.map((s) => ({ "@type": "Service", name: `.AX ${s.name}`, url: `${site.url}/services/${s.slug}/` })),
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: ind.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: `${site.url}/` },
          { "@type": "ListItem", position: 2, name: "업종별 AX", item: `${site.url}/industries/` },
          { "@type": "ListItem", position: 3, name: ind.name, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={ld} />
      <section className="hero hero-sub-page" aria-label={`${ind.name} 시스템 소개`}>
        <KeyVisual pos={{ dx: 0.8, dy: 0.3, mdx: 0.78, mdy: 0.22 }} />
        <div className="wrap">
          <nav className="crumb mono" aria-label="현재 위치">
            <Link href="/">dotmate</Link>
            <span aria-hidden="true">/</span>
            <Link href="/industries/">업종별 AX</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{ind.name}</span>
          </nav>
          <p className="svc-name">{ind.keyword}</p>
          <h1>
            {ind.question.split("|").map((line) => (
              <span key={line} className="line">
                {line}
              </span>
            ))}
          </h1>
          <div className="hero-row">
            <p>{ind.summary}을 만듭니다. 쓰던 데이터는 그대로 옮기고, 필요한 기능부터 작게 시작합니다.</p>
            <Link href="/diagnosis/" className="btn-ghost">
              무료 진단 받기 <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="sec cmp">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>
              {ind.name},
              <br />
              매일 반복되는 일.
            </h2>
            <span className="mono">Before / After</span>
          </div>
          <div className="cmp-head mono" aria-hidden="true">
            <span>지금</span>
            <span />
            <span>닷메이트로 바꾼 뒤</span>
          </div>
          <ol className="cmp-list">
            {ind.now.map((t, i) => (
              <li key={t} className="rv">
                <p className="b">
                  <span className="mono">지금 {String(i + 1).padStart(2, "0")}</span>
                  {t}
                </p>
                <span className="link" aria-hidden="true">
                  <i />
                </span>
                <p className="a">
                  <span className="mono">바꾼 뒤 {String(i + 1).padStart(2, "0")}</span>
                  {ind.after[i]}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec build">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>이렇게 만듭니다.</h2>
            <span className="mono">{ind.keyword}</span>
          </div>
          <ul className="build-grid">
            {ind.build.map((b, i) => (
              <li key={b.title} className="rv">
                <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                <h3>{b.title}</h3>
                <p>{b.body}</p>
              </li>
            ))}
          </ul>
          {ind.note && (
            <div className="ind-note rv">
              <span className="mono">미리 챙기는 것</span>
              <p>{ind.note}</p>
            </div>
          )}
        </div>
      </section>

      {cases.length > 0 && (
        <section className="sec cases">
          <div className="wrap">
            <div className="sec-top rv">
              <h2>가까운 구축 사례</h2>
              <span className="mono">공개 사례 {cases.length}건</span>
            </div>
            <div className="pair">
              {cases.map((p) => (
                <Link key={p.slug} href={`/portfolio/${p.slug}/`} className="card rv">
                  <div className="ph">
                    <img src={p.thumb ?? p.image} alt={`${p.client} 로고`} loading="lazy" />
                  </div>
                  <p className="mono">
                    {p.client} · {p.industry}
                  </p>
                  <h3>{p.title}</h3>
                  {p.metrics?.[0] && (
                    <p className="m">
                      <b>{p.metrics[0].value}</b>
                      {p.metrics[0].label}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="sec fit">
        <div className="wrap">
          <div className="fit-grid">
            <div className="rv">
              <h2 className="h2">
                이런 곳에
                <br />
                맞습니다.
              </h2>
            </div>
            <ul>
              {ind.fit.map((f) => (
                <li key={f} className="rv">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="sec faq">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>{ind.name} 시스템, 자주 묻는 질문</h2>
            <span className="mono">FAQ</span>
          </div>
          <div className="faq-list">
            {ind.faqs.map((f) => (
              <details key={f.q} className="faq-item">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="sec others">
        <div className="wrap">
          <div className="sec-top rv">
            <h2>함께 보면 좋은 서비스</h2>
          </div>
          <ul className="svc-list">
            {linked.map((o) => (
              <li key={o.slug}>
                <Link href={`/services/${o.slug}/`}>
                  <span className="no mono">{String(services.indexOf(o) + 1).padStart(2, "0")}</span>
                  <AxName name={o.name} className="nm" />
                  <span className="q">{o.summary}.</span>
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <nav className="ind-others" aria-label="다른 업종">
            <span className="mono">다른 업종</span>
            <ul>
              {others.map((o) => (
                <li key={o.slug}>
                  <Link href={`/industries/${o.slug}/`}>{o.name}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <CtaBand
        title="우리 상황에 맞는|범위부터 정하세요."
        body="필요한 기능과 예상 비용,|정부 지원사업 연계 여부를|무료로 정리해 드립니다."
        label="무료 진단 받기"
      />
    </>
  );
}
