"use client";

// 메인 화면 시안 (고객용): admin.dotmate.co.kr/m/?c=코드 (로그인 없음)
// 시안 HTML은 서버에서 스크립트를 지우고, 여기서는 스크립트가 막힌 iframe(sandbox)에 넣어 보여 줍니다.
import { useEffect, useState } from "react";
import { publicApi } from "@/lib/api";
import type { Sender } from "@/lib/outreach";

type Pub = { name: string; title: string; concept: string; html: string; at: string; src: string; sender: Sender };

export default function MockPage() {
  const [m, setM] = useState<Pub | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const c = q.get("c") || "";
    if (!c) return setError("링크 주소가 올바르지 않습니다.");
    publicApi<Pub>(`/public/m/${encodeURIComponent(c)}${q.get("preview") ? "?preview=1" : ""}`).then(
      (d) => {
        setM(d);
        document.title = `${d.name} 메인 화면 시안 | 닷메이트`;
      },
      () => setError("시안을 찾을 수 없습니다. 링크 주소를 다시 확인해 주세요."),
    );
  }, []);
  if (error)
    return (
      <main className="public pub-narrow">
        <p className="card">{error}</p>
      </main>
    );
  if (!m) return <main className="public pub-narrow muted">불러오는 중...</main>;
  const doc = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font-family:system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif}</style></head><body>${m.html}</body></html>`;
  return (
    <main className="public pub-wide">
      <header className="rp-head">
        <p className="slide-mark">
          <i aria-hidden /> 닷메이트 시안
        </p>
        <h1>{m.name}을 위한 메인 화면 시안</h1>
        <p className="muted">{m.concept}</p>
        <p className="small muted">닷메이트가 공개된 정보만으로 만든 참고용 시안입니다. 실제 내용·사진·기능은 상담 후 함께 정합니다.</p>
      </header>
      <iframe className="mk-frame" title={`${m.name} 메인 화면 시안`} sandbox="" srcDoc={doc} />
      <section className="card rp-cta">
        <h2>이 화면 뒤에서 AI가 일하게 만듭니다</h2>
        <p>예약·상담·주문을 받는 화면과 그 뒤의 운영까지, 무료 AX 진단 30분에서 어디부터 바꾸면 좋을지 정리해 드립니다.</p>
        <a className="btn" href={`${m.sender.site}/diagnosis/?src=${m.src}`}>
          무료 진단 신청
        </a>
        <p className="small muted" style={{ marginTop: 12 }}>
          {m.sender.company} · {m.sender.title} {m.sender.name} · {m.sender.phone} · {m.sender.email}
        </p>
      </section>
    </main>
  );
}
