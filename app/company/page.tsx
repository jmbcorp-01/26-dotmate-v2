import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import "./company.css";
import { site, pageMeta, orgId, fullAddress } from "@/lib/site";
import { mvpSteps } from "@/lib/mvp";
import { services } from "@/lib/services";
import { companyQna, companyProof, companyUpdated, differences, situations } from "@/lib/company";

const description =
  "닷메이트는 2017년에 설립한 개발 회사입니다. 새로 만들 때는 24시간 무료 MVP로 먼저 보여 드리고, AI로 만든 서비스는 출시 전에 점검하고, 멈춘 프로젝트는 이어받아 완성하며, 중소기업의 AX 전환을 돕습니다. 일하는 방식, 다른 점, 회사 정보를 정리했습니다.";

export const metadata: Metadata = pageMeta({
  title: "회사 소개 · 어떤 회사이고 언제 맡기면 되는지",
  description,
  path: "/company/",
});

const url = `${site.url}/company/`;

export default function CompanyPage() {
  const proof = companyProof();
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${url}#webpage`,
        url,
        name: "닷메이트 회사 소개",
        description,
        inLanguage: "ko-KR",
        isPartOf: { "@id": `${site.url}/#website` },
        about: { "@id": orgId },
        mainEntity: { "@id": orgId },
        dateModified: companyUpdated,
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: companyQna.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "HowTo",
        "@id": `${url}#mvp`,
        name: "닷메이트 24시간 MVP 진행 방식",
        step: mvpSteps.map((st, i) => ({ "@type": "HowToStep", position: i + 1, name: st.title, text: st.body })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: `${site.url}/` },
          { "@type": "ListItem", position: 2, name: "회사 소개", item: url },
        ],
      },
    ],
  };

  return (
    <div className="paper">
      <JsonLd data={ld} />
      <section className="policy company">
        <div className="wrap policy-inner">
          <p className="hero-kicker">회사 소개</p>
          <h1>닷메이트는 어떤 회사인가요?</h1>
          <p className="policy-lead">
            {site.name}({site.nameEn})는 {site.foundingYear}년에 설립한 대한민국의 개발 회사입니다. 쇼핑몰, ERP·사내 시스템,
            앱, 홈페이지를 만듭니다. 요구사항을 받으면 24시간 안에 핵심 화면과 핵심 기능이 들어간 MVP를 먼저 보여 드리고,
            고객이 확인한 뒤 계약해 본 개발과 운영까지 한 팀이 맡습니다.
          </p>

          <article className="policy-body">
            <h2 id="when">이럴 때 닷메이트를 찾습니다</h2>
            {situations.map((s) => (
              <div key={s.href} className="company-case">
                <h3>{s.title}</h3>
                <p className="company-quote">“{s.quote}”</p>
                <p>{s.body}</p>
                <p>
                  <Link href={s.href}>{s.cta} →</Link>
                </p>
              </div>
            ))}

            <h2 id="how">일하는 방식: 먼저 보고, 그다음에 정합니다</h2>
            <ol>
              {mvpSteps.map((st) => (
                <li key={st.title}>
                  <strong>{st.title}</strong>: {st.body}
                </li>
              ))}
            </ol>

            <h2 id="diff">다른 개발사와 다른 점</h2>
            <ul>
              {differences.map((d) => (
                <li key={d.title}>
                  <strong>{d.title}</strong>: {d.body}
                </li>
              ))}
            </ul>

            <h2 id="proof">숫자로 보는 닷메이트</h2>
            <div className="policy-table">
              <table>
                <tbody>
                  {proof.map((p) => (
                    <tr key={p.label}>
                      <th scope="row">{p.value}</th>
                      <td>{p.slug ? <Link href={`/portfolio/${p.slug}/`}>{p.label}</Link> : p.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              모든 사례는 <Link href="/portfolio/">포트폴리오</Link>에서 볼 수 있습니다.
            </p>

            <h2 id="what">만드는 것</h2>
            <ul>
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={`/services/${s.slug}/`}>{s.system} 개발</Link>: {s.summary}
                </li>
              ))}
              <li>
                <Link href="/industry/">업종별 시스템</Link>: 병원, 약국, 학원, 제조, 도매, 화장품, 농산물 등 업종에 맞춘 시스템
              </li>
            </ul>

            <h2 id="faq">자주 묻는 질문</h2>
            {companyQna.map((f) => (
              <div key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}

            <h2 id="info">회사 정보</h2>
            <div className="policy-table">
              <table>
                <tbody>
                  <tr><th scope="row">회사명</th><td>{site.name} ({site.nameEn})</td></tr>
                  <tr><th scope="row">대표</th><td>{site.ceo}</td></tr>
                  <tr><th scope="row">사업자등록번호</th><td>{site.businessNumber}</td></tr>
                  <tr><th scope="row">설립</th><td>{site.foundingYear}년</td></tr>
                  <tr><th scope="row">주소</th><td>{fullAddress}</td></tr>
                  <tr><th scope="row">대표전화</th><td>{site.phone}</td></tr>
                  <tr><th scope="row">문의</th><td><a href={`mailto:${site.email}`}>{site.email}</a></td></tr>
                  <tr><th scope="row">서비스 지역</th><td>대한민국 전역 (온라인·방문 미팅)</td></tr>
                </tbody>
              </table>
            </div>
            <p className="company-updated">마지막 확인: {companyUpdated.replace(/-/g, ".")}</p>
            <p>
              <Link href="/start/request/" className="btn">요구사항 보내기 <span aria-hidden="true">→</span></Link>{" "}
              <Link href="/start/" className="btn-ghost">상담하기</Link>
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
