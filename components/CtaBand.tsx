import Link from "next/link";
import Phrase from "@/components/Phrase";

// 페이지 마지막의 24시간 MVP 요구사항 보내기와 상담하기 링크. title의 "|"는 줄바꿈 위치입니다.
export default function CtaBand({ title, body, label = "요구사항 보내기", href = "/start/request/" }: { title: string; body: string; label?: string; href?: string }) {
  return (
    <section className="close">
      <div className="wrap">
        <p className="mono">시작하기</p>
        <h2>
          {title.split("|").map((line, i) => (
            <span key={i} style={{ display: "block" }}>
              {line}
            </span>
          ))}
        </h2>
        <div className="close-row">
          <p>
            <Phrase text={body} />
          </p>
          <div className="close-btns">
            <Link href={href} className="btn">
              {label} <span aria-hidden="true">→</span>
            </Link>
            <Link href="/start/" className="btn-ghost">
              상담하기
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
