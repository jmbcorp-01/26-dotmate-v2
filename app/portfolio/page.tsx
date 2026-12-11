import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import Link from "next/link";
import { sortedProjects, type Project } from "@/lib/portfolio";
import { services } from "@/lib/services";
import AxName from "@/components/AxName";
import Phrase from "@/components/Phrase";
import CtaBand from "@/components/CtaBand";

export const metadata: Metadata = pageMeta({
  title: "포트폴리오",
  description: "2017년부터 닷메이트가 만들어 온 쇼핑몰, ERP, 앱, 홈페이지 구축 사례와 AI 적용 사례, MVP 개발 사례를 모았습니다.",
  path: "/portfolio/",
  image: "portfolio",
});

const nameOf = (slug: string) => services.find((s) => s.slug === slug)?.name ?? "";

// 카테고리: 24시간 MVP로 만든 사례(MVP 개발)는 따로 모아 먼저 보여 줍니다. 사례가 생기기 전에는 숨깁니다.
const groups = (list: Project[]) =>
  [
    { key: "mvp", title: "MVP 개발", note: "요구사항을 받고 24시간 안에 만든 MVP", items: list.filter((p) => p.mvp) },
    { key: "build", title: "구축 사례", note: "본 개발과 운영까지 맡은 서비스", items: list.filter((p) => !p.mvp) },
  ].filter((g) => g.items.length > 0);

function Card({ p }: { p: Project }) {
  const img = p.thumb ?? p.image;
  return (
    <Link href={`/portfolio/${p.slug}/`} className="pf-card rv">
      <div className="ph">{img && <img src={img} alt={`${p.client} 로고`} loading="lazy" />}</div>
      <div className="pf-meta">
        {p.service ? <AxName name={nameOf(p.service)} /> : <span className="ax-name">{p.category}</span>}
        <span className="muted">
          {p.client} · {p.period}
        </span>
        {p.mvp && <span className="badge">MVP 개발</span>}
        {p.ax && <span className="badge">AI 적용</span>}
        {p.status && <span className="badge">{p.status}</span>}
      </div>
      <h3>{p.title}</h3>
      <p>{p.summary}</p>
    </Link>
  );
}

export default function PortfolioPage() {
  const sorted = sortedProjects();
  const gs = groups(sorted);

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
            gs.map((g) => (
              <div key={g.key} className="pf-group">
                {gs.length > 1 && (
                  <div className="sec-top rv">
                    <h2>{g.title}</h2>
                    <span className="mono">{g.note} · {g.items.length}건</span>
                  </div>
                )}
                <div className="pf-grid">
                  {g.items.map((p) => (
                    <Card key={p.slug} p={p} />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <CtaBand title="우리 회사도|이렇게 바뀔 수|있을까요?" body="요구사항을 보내 주시면|24시간 안에 직접 써 볼 수 있는|MVP로 먼저 보여 드립니다." />
    </>
  );
}
