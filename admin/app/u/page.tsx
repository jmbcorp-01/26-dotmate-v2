"use client";

// 홍보 메일 수신거부: admin.dotmate.co.kr/u/?c=코드 (로그인 없음). 누르면 바로 명단에 올라 다시 보내지 않습니다.
import { useEffect, useState } from "react";
import { publicApi, publicPost } from "@/lib/api";

type Info = { name: string; email: string; done: boolean; sender: string };

export default function UnsubscribePage() {
  const [code, setCode] = useState("");
  const [info, setInfo] = useState<Info | null>(null);
  const [state, setState] = useState<"" | "sending" | "done" | "error">("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c") || "";
    setCode(c);
    document.title = "수신거부 | 닷메이트";
    if (!c) return setState("error");
    publicApi<Info>(`/public/u/${encodeURIComponent(c)}`).then(
      (d) => {
        setInfo(d);
        if (d.done) setState("done");
      },
      () => setState("error"),
    );
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      await publicPost(`/public/u/${encodeURIComponent(code)}`, { email });
      setState("done");
    } catch {
      setState("error");
    }
  }

  return (
    <main className="public pub-narrow">
      <section className="card form">
        <p className="slide-mark">
          <i aria-hidden /> 닷메이트
        </p>
        {state === "done" ? (
          <>
            <h1>수신거부가 처리됐습니다.</h1>
            <p>앞으로 닷메이트의 광고성 메일을 보내지 않습니다. 불편을 드려 죄송합니다.</p>
            <p className="small muted">문의: dotmate@dotmate.co.kr · 031-812-0706</p>
          </>
        ) : state === "error" && !info ? (
          <>
            <h1>링크를 확인하지 못했습니다.</h1>
            <p>dotmate@dotmate.co.kr 로 "수신거부"라고 회신해 주시면 바로 처리해 드립니다.</p>
          </>
        ) : (
          <form className="form" onSubmit={submit}>
            <h1>메일 수신거부</h1>
            <p>{info ? `${info.name}${info.email ? ` (${info.email})` : ""}로 보낸 닷메이트 메일을 더 받지 않습니다.` : "불러오는 중..."}</p>
            <label>
              <span className="small muted">다른 주소도 함께 막으려면 적어 주세요 (선택)</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button className="btn" disabled={!info || state === "sending"}>
              {state === "sending" ? "처리 중..." : "수신거부"}
            </button>
            {state === "error" && <p className="notice">처리하지 못했습니다. dotmate@dotmate.co.kr 로 "수신거부"라고 회신해 주세요.</p>}
          </form>
        )}
      </section>
    </main>
  );
}
