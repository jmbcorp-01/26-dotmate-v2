import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LeadForm from "@/components/LeadForm";
import Phrase from "@/components/Phrase";
import { pageMeta } from "@/lib/site";
import { startOptions, type StartKind } from "@/lib/start";

type Props = { params: Promise<{ kind: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return startOptions.map((o) => ({ kind: o.kind }));
}

const intro: Record<StartKind, { h: string; sub: string; gets: string[] }> = {
  consult: {
    h: "궁금한 것|하나만 남겨 주세요.",
    sub: "정리되지 않은 질문도 괜찮습니다. 이메일만 있으면 답을 드립니다.",
    gets: ["메일로 직접 답변", "필요하면 다음 단계 제안", "영업 전화 없음"],
  },
  meeting: {
    h: "대표가|직접 만나러 갑니다.",
    sub: "시스템을 바꾸는 일은 회사가 일하는 방식을 바꾸는 일입니다. 그래서 대표가 직접 듣습니다.",
    gets: ["지금 일하는 방식 듣기", "AI가 맡을 일과 사람이 맡을 일 나누기", "바꿀 범위와 결과물 정리"],
  },
  request: {
    h: "먼저 보고,|그다음에 정하세요.",
    sub: "요구사항을 남겨 주시면 MVP 범위를 함께 정하고, 그때부터 24시간 안에(주말·공휴일 제외) 직접 써 볼 수 있는 MVP를 보여 드립니다.",
    gets: ["핵심 화면과 핵심 기능이 들어간 MVP", "확인하는 단계까지 비용 없음", "계약 후 개발이 끝나면 소스 코드 전체 전달"],
  },
  review: {
    h: "같은 AI인데|왜 결과가 다를까요?",
    sub: "AI의 성능은 일을 시키는 사람이 시스템을 얼마나 아는지에 따라 달라집니다. 사내에서 만든 결과물을 그 기준으로 봐 드립니다.",
    gets: ["결과가 흔들리는 원인", "구조로 고칠 부분", "사람이 계속 검수해야 하는 부분"],
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind } = await params;
  const o = startOptions.find((x) => x.kind === kind);
  return pageMeta({ title: o ? o.title : "상담하기", description: o?.body ?? "", path: `/start/${kind}/` });
}

export default async function StartKindPage({ params }: Props) {
  const { kind } = await params;
  const o = startOptions.find((x) => x.kind === kind);
  if (!o) notFound();
  const t = intro[o.kind];
  return (
    <div className="paper">
      <section className="diag">
        <div className="wrap diag-inner">
          <div className="diag-intro">
            <p className="hero-kicker">
              <Link href="/start/">상담하기</Link> · {o.title}
            </p>
            <h1>
              <Phrase text={t.h} />
            </h1>
            <p className="hero-sub">{t.sub}</p>
            <ul className="diag-gets">
              {t.gets.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          </div>
          <LeadForm kind={o.kind} />
        </div>
      </section>
    </div>
  );
}
