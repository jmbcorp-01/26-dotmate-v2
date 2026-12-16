"use client";

import { useState } from "react";
import Link from "next/link";
import { sortedProjects, MVP_OUTCOME, MVP_STAGES, type MvpCase } from "@/lib/site/portfolio";
import { imageUrl } from "@/lib/proposal";
import { useAdminCases, SERVICE_LABEL } from "@/lib/portfolioApi";

// 포트폴리오: 홈페이지에 올라간 사례와 관리자에서 만든 사례를 한곳에서 봅니다.
// 관리자에서 만든 사례는 저장하자마자 제안서 레퍼런스로 고를 수 있고, "홈페이지에 올리기"를 켜면 다음 사이트 배포 때 홈페이지에 올라갑니다.
export default function PortfolioList() {
  const { items, loaded, error } = useAdminCases();
  const site = sortedProjects();
  const siteSlugs = new Set(site.map((p) => p.slug));
  const [kind, setKind] = useState<"all" | "mvp" | "build">("all");
  const all = items.filter((x) => !siteSlugs.has(x.slug));
  const mine = all.filter((x) => kind === "all" || (kind === "mvp" ? !!x.mvp : !x.mvp));

  return (
    <>
      <div className="head">
        <div>
          <h1>포트폴리오</h1>
          <p className="muted">기본 정보만 넣으면 Claude가 홈페이지 사례 형식으로 초안을 씁니다. 저장하면 제안서에서 바로 고를 수 있습니다.</p>
        </div>
        <Link className="btn" href="/portfolio/edit/">
          새 포트폴리오
        </Link>
      </div>

      {error && <p className="notice">{error}</p>}

      <h2 style={{ fontSize: 16 }}>관리자에서 만든 사례 {loaded ? `${all.length}건` : ""}</h2>
      {all.some((x) => x.mvp) && (
        <div className="tabs" role="tablist" aria-label="분류" style={{ width: "fit-content" }}>
          {(
            [
              ["all", "전체"],
              ["mvp", "MVP 개발"],
              ["build", "구축 사례"],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {loaded && all.length === 0 && <p className="empty">아직 없습니다. &quot;새 포트폴리오&quot;로 만들어 보세요.</p>}
      {mine.length > 0 && (
        <div className="card table-wrap" style={{ marginBottom: 24 }}>
          <table>
            <thead>
              <tr>
                <th>고객</th>
                <th>제목</th>
                <th>분류</th>
                <th>구분</th>
                <th>시기</th>
                <th>홈페이지</th>
                <th>제안서</th>
              </tr>
            </thead>
            <tbody>
              {mine.map((x) => (
                <tr key={x.slug}>
                  <td>
                    <Link href={`/portfolio/edit/?slug=${x.slug}`}>{x.client}</Link>
                  </td>
                  <td className="wrap">{x.title}</td>
                  <td>
                    {x.mvp ? <span className="badge">MVP 개발</span> : "구축 사례"}
                    {x.mvp && x.mvpCase && (
                      <>
                        {" "}
                        <span className={x.mvpCase.next.outcome === "contracted" ? "badge good" : "badge warn"}>{MVP_OUTCOME[x.mvpCase.next.outcome].label}</span>
                        <br />
                        <span className="small muted">기록 {stagesDone(x.mvpCase)} / {MVP_STAGES.length}단계</span>
                      </>
                    )}
                  </td>
                  <td>{x.category}</td>
                  <td>{x.period}</td>
                  <td>{x.publish ? <span className="badge good">올리기 요청</span> : <span className="muted small">안 올림</span>}</td>
                  <td>{x.hidden ? <span className="muted small">숨김</span> : <span className="badge">고를 수 있음</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 style={{ fontSize: 16 }}>홈페이지 사례 {site.length}건</h2>
      <p className="small muted" style={{ marginTop: -4 }}>
        홈페이지(dotmate.co.kr/portfolio)에 올라가 있는 사례입니다. 제안서에서 항상 고를 수 있고, 고치려면 사이트 코드를 바꿔 배포해야 합니다.
      </p>
      <div className="ref-pick">
        {site.map((x) => (
          <a key={x.slug} className="ref-pick-item" href={`https://dotmate.co.kr/portfolio/${x.slug}/`} target="_blank" rel="noreferrer">
            {imageUrl(x) ? <img src={imageUrl(x)} alt="" /> : <span className="ref-pick-noimg" />}
            <span>
              <strong>{x.client}</strong> {x.mvp && <span className="badge">MVP 개발</span>} {x.status && <span className="badge">{x.status}</span>}
              <br />
              <span className="muted">{x.title}</span>
              <br />
              <span className="small muted">
                {x.period}
                {x.service ? ` · ${SERVICE_LABEL[x.service]}` : ""}
              </span>
            </span>
          </a>
        ))}
      </div>
    </>
  );
}

// 단계별 기록이 채워진 단계 수 (요구사항·분석·설계·제작·고객 확인·그다음)
function stagesDone(m: MvpCase) {
  return [
    !!m.requirement?.summary,
    !!m.analysis?.problem || !!m.analysis?.scope?.length,
    !!m.design?.flow?.length,
    !!m.build?.features?.length,
    !!m.review?.checked?.length,
    !!m.next?.roadmap?.length,
  ].filter(Boolean).length;
}
