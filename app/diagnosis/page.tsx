import type { Metadata } from "next";
import DiagnosisForm from "./DiagnosisForm";
import Phrase from "@/components/Phrase";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "무료 시스템 진단 · 개선 우선순위와 예상 비용",
  description:
    "지금 쓰는 쇼핑몰, ERP, 앱, 홈페이지를 알려주시면 고칠 곳과 우선순위, 예상 비용, 정부 지원사업 연계 가능 여부를 무료로 정리해 드립니다. 바로 보고 싶다면 24시간 MVP를 요청하세요.",
  path: "/diagnosis/",
  image: "diagnosis",
});

const gets = [
  "먼저 고칠 곳과 MVP로 볼 범위",
  "우선순위와 예상 비용",
  "정부 지원사업 연계 가능 여부",
];

export default function DiagnosisPage() {
  return (
    <div className="paper">
    <section className="diag">
      <div className="wrap diag-inner">
        <div className="diag-intro">
          <p className="hero-kicker">무료 시스템 진단</p>
          <h1>
            <Phrase text="지금 시스템을|알려주세요." />
          </h1>
          <p className="hero-sub">어디서부터 바꾸면 좋을지 정리해 드립니다.</p>
          <ul className="diag-gets">
            {gets.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
        <DiagnosisForm />
      </div>
    </section>
    </div>
  );
}
