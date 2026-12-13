import type { Metadata } from "next";
import Link from "next/link";
import Phrase from "@/components/Phrase";
import { pageMeta } from "@/lib/site";
import { startOptions } from "@/lib/start";
import { mvpRuleList, mvpSteps } from "@/lib/mvp";
import JsonLd from "@/components/JsonLd";
import { faqs } from "@/lib/faq";

export const metadata: Metadata = pageMeta({
  title: "상담하기",
  description:
    "요구사항을 보내 주시면 24시간 안에 직접 써 볼 수 있는 MVP를 보여 드립니다. 확인까지 비용은 없고, 계약은 보고 나서 정합니다. 가볍게 묻기, 대표 미팅, AI 결과물 점검도 받습니다.",
  path: "/start/",
});

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

// 24시간 MVP(request)를 맨 위에 크게, 나머지는 "다른 방법"으로 보여 줍니다.
export default function StartPage() {
  const main = startOptions.find((o) => o.kind === "request")!;
  const others = startOptions.filter((o) => o.kind !== "request");
  return (
    <div className="paper">
      <JsonLd data={faqLd} />
      <section className="diag start">
        <div className="wrap">
          <p className="hero-kicker">상담하기</p>
          <h1>
            <Phrase text="먼저 보고,|그다음에 정하세요." />
          </h1>
          <p className="hero-sub">요구사항을 보내 주시면 24시간 안에 MVP로 답합니다. 확인까지 비용은 없습니다.</p>

          <Link href={`/start/${main.kind}/`} className="start-main">
            <span className="start-main-top">
              <strong>{main.title}</strong>
              <span className="start-main-body">{main.body}</span>
            </span>
            <ol className="start-steps">
              {mvpSteps.map((st, i) => (
                <li key={st.title} className={st.hot ? "hot" : undefined}>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  {st.title}
                </li>
              ))}
            </ol>
            <span className="start-main-cta">
              <span className="btn btn-lg">
                요구사항 보내기 <span aria-hidden="true">→</span>
              </span>
              <span className="start-main-note">약 {main.time} · 회사명은 동의 없이 공개하지 않습니다</span>
            </span>
          </Link>
          <div className="mvp-rules mvp-rules-start">
            <h3>무료 MVP 운영 원칙</h3>
            <ul>
              {mvpRuleList.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>

          <h2 className="start-others-h">아직 요구사항이 정리되지 않았다면</h2>
          <ul className="start-list">
            {others.map((o, i) => (
              <li key={o.kind}>
                <Link href={`/start/${o.kind}/`}>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  <strong>{o.title}</strong>
                  <span className="start-body">{o.body}</span>
                  <span className="start-time mono">약 {o.time}</span>
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="start-foot">
            지금 쓰는 시스템부터 봐 달라면 <Link href="/diagnosis/" className="text-link">무료 시스템 진단 <span aria-hidden="true">→</span></Link>
          </p>

          <div className="start-faq">
            <h2 className="start-others-h">자주 묻는 질문</h2>
            <div className="faq-list">
              {faqs.map((f) => (
                <details key={f.q} className="faq-item">
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
