import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import Link from "next/link";
import { sortedProjects } from "@/lib/portfolio";
import PortfolioBrowser from "@/components/PortfolioBrowser";
import Phrase from "@/components/Phrase";
import CtaBand from "@/components/CtaBand";

export const metadata: Metadata = pageMeta({
  title: "포트폴리오",
  description: "2017년부터 닷메이트가 만들어 온 쇼핑몰, ERP, 앱, 홈페이지 구축 사례와 AI 적용 사례, MVP 개발 사례를 모았습니다.",
  path: "/portfolio/",
  image: "portfolio",
});

export default function PortfolioPage() {
  const sorted = sortedProjects();

  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <p className="mono hero-kicker">포트폴리오 · 공개 사례 {sorted.length}건</p>
          <h1>
            <span className="line">먼저 보여 드리고,</span>
            <span className="line">끝까지 만듭니다.</span>
          </h1>
          <p className="lead">
            <Phrase text="문제가 무엇이었고, 무엇을 바꿨고,|어떤 결과가 났는지 정리했습니다." />
          </p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          {sorted.length === 0 ? (
            <div className="pf-empty">
              <h2>
                <Phrase text="사례를 정리하고 있습니다." />
              </h2>
              <p>
                <Phrase text="곧 이곳에 구축 사례와 MVP 개발 사례를 올립니다.|만들고 싶은 것이 있다면 요구사항부터 보내 주세요." />
              </p>
              <Link href="/start/request/" className="btn">
                요구사항 보내기 <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : (
            <PortfolioBrowser items={sorted} />
          )}
        </div>
      </section>

      <CtaBand title="우리 회사도|이렇게 바뀔 수|있을까요?" body="요구사항을 보내 주시면|24시간 안에 직접 써 볼 수 있는|MVP로 먼저 보여 드립니다." />
    </>
  );
}
