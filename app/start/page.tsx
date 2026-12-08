import type { Metadata } from "next";
import Link from "next/link";
import Phrase from "@/components/Phrase";
import { pageMeta } from "@/lib/site";
import { startOptions } from "@/lib/start";

export const metadata: Metadata = pageMeta({
  title: "상담하기",
  description:
    "궁금한 점 하나만 물어도 되고, 대표 대면 미팅을 요청하거나 바로 의뢰서를 남길 수도 있습니다. 사내에서 AI로 만든 결과물 점검도 받습니다.",
  path: "/start/",
});

export default function StartPage() {
  return (
    <div className="paper">
      <section className="diag start">
        <div className="wrap">
          <p className="hero-kicker">상담하기</p>
          <h1>
            <Phrase text="어떻게|시작할까요?" />
          </h1>
          <p className="hero-sub">지금 상황에 맞는 것 하나만 고르세요. 어느 쪽이든 닷메이트 대표가 직접 읽고 답합니다.</p>
          <ul className="start-list">
            {startOptions.map((o) => (
              <li key={o.kind}>
                <Link href={`/start/${o.kind}/`}>
                  <span className="mono">{o.no}</span>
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
            지금 시스템부터 진단받고 싶다면 <Link href="/diagnosis/" className="text-link">무료 .AX 진단 <span aria-hidden="true">→</span></Link>
          </p>
        </div>
      </section>
    </div>
  );
}
