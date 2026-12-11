"use client";

// 무료 진단 리포트 (고객용): admin.dotmate.co.kr/r/?c=코드 (로그인 없음)
import { useEffect, useState } from "react";
import { publicApi } from "@/lib/api";
import type { Report, Sender } from "@/lib/outreach";

type Pub = Report & { src: string; sender: Sender };

function Score({ label, v }: { label: string; v: number | null | undefined }) {
  if (v === null || v === undefined) return null;
  const tone = v >= 90 ? "good" : v >= 50 ? "warn" : "bad";
  return (
    <div className={`rp-score ${tone}`}>
      <strong>{v}</strong>
      <span>{label}</span>
    </div>
  );
}

export default function ReportPage() {
  const [r, setR] = useState<Pub | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const c = q.get("c") || "";
    if (!c) return setError("링크 주소가 올바르지 않습니다.");
    publicApi<Pub>(`/public/r/${encodeURIComponent(c)}${q.get("preview") ? "?preview=1" : ""}`).then(
      (d) => {
        setR(d);
        document.title = `${d.name} 무료 진단 리포트 | 닷메이트`;
      },
      () => setError("리포트를 찾을 수 없습니다. 링크 주소를 다시 확인해 주세요."),
    );
  }, []);

  if (error)
    return (
      <main className="public pub-narrow">
        <p className="card">{error}</p>
      </main>
    );
  if (!r) return <main className="public pub-narrow muted">불러오는 중...</main>;
  const bad = r.checks.filter((c) => !c.ok);
  const good = r.checks.filter((c) => c.ok);
  return (
    <main className="public pub-wide">
      <header className="rp-head">
        <p className="slide-mark">
          <i aria-hidden /> 닷메이트 무료 진단
        </p>
        <h1>{r.name} 사이트 진단 리포트</h1>
        <p className="muted">
          {r.url} · {new Date(r.at).toLocaleDateString("ko-KR")} 측정 (휴대폰 기준)
        </p>
      </header>
      {r.scores && (
        <section className="card">
          <h2>Google 점수 (100점 만점)</h2>
          <div className="rp-scores">
            <Score label="속도" v={r.scores.performance} />
            <Score label="검색 최적화" v={r.scores.seo} />
            <Score label="접근성" v={r.scores.accessibility} />
            <Score label="안정성" v={r.scores.bestPractices} />
          </div>
          <p className="small muted">
            {[r.scores.lcp && `첫 화면 표시 ${r.scores.lcp}`, r.scores.weight && `페이지 무게 ${r.scores.weight}`].filter(Boolean).join(" · ")} · 출처: Google PageSpeed Insights
          </p>
        </section>
      )}
      {bad.length > 0 && (
        <section className="card">
          <h2>먼저 손보면 좋은 점 {bad.length}가지</h2>
          <ul className="rp-list">
            {bad.map((c) => (
              <li key={c.key}>
                <strong>{c.label}</strong>
                <span>{c.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {good.length > 0 && (
        <section className="card">
          <h2>잘 되어 있는 점</h2>
          <ul className="rp-list ok">
            {good.map((c) => (
              <li key={c.key}>
                <strong>{c.label}</strong>
                <span>{c.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="card rp-cta">
        <h2>고칠 점이 보이면, 24시간 안에 MVP로 보여 드립니다</h2>
        <p>새로 만들거나 바꾸고 싶은 것을 알려 주시면 핵심 화면과 기능이 동작하는 MVP를 24시간 안에(주말·공휴일 제외) 무료로 먼저 보여 드립니다.</p>
        <a className="btn" href={`${r.sender.site}/start/request/?src=${r.src}`}>
          요구사항 보내기
        </a>
        <p className="small muted" style={{ marginTop: 12 }}>
          {r.sender.company} · {r.sender.title} {r.sender.name} · {r.sender.phone} · {r.sender.email}
        </p>
      </section>
    </main>
  );
}
