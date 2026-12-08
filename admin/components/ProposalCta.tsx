"use client";

// 고객용 제안 링크(/p/) 아래쪽의 "상담하기 / 대표 미팅 요청". 홈페이지 문의 접수 함수로 보내고,
// 접수 함수가 제안 코드(ref)로 기업을 찾아 받은 문의와 기업 활동 기록에 남깁니다.
import { useState } from "react";

const ENDPOINT = process.env.NEXT_PUBLIC_FORM_ENDPOINT;
type Kind = "consult" | "meeting";
const SLOTS = ["오전", "오후", "저녁", "상관없음"];
const PLACES = ["우리 회사로 방문", "닷메이트 사무실", "온라인 화상"];
const tomorrow = () => new Date(Date.now() + 9 * 3600e3 + 86400e3).toISOString().slice(0, 10);

export default function ProposalCta({ code, companyName }: { code: string; companyName: string }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!ENDPOINT) {
      setState("error");
      setError("접수 주소가 아직 연결되지 않았습니다. dotmate@dotmate.co.kr 로 메일 주세요.");
      return;
    }
    setState("sending");
    try {
      const body = {
        ...Object.fromEntries(fd.entries()),
        kind,
        ref: code,
        dates: [fd.get("date1"), fd.get("date2")].filter(Boolean),
        page: "제안 링크",
      };
      const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.status === 400) {
        const b = await res.json().catch(() => ({}));
        setState("error");
        setError(b.error === "email" ? "이메일 주소를 확인해 주세요." : b.error === "phone" ? "연락처를 숫자로 확인해 주세요." : "필수 항목을 확인해 주세요.");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setState("done");
    } catch {
      setState("error");
      setError("보내지 못했습니다. 잠시 후 다시 시도하시거나 dotmate@dotmate.co.kr 로 메일 주세요.");
    }
  }

  return (
    <section className="p-cta" aria-labelledby="p-cta-title">
      {state === "done" ? (
        <div role="status">
          <h2 id="p-cta-title">요청을 받았습니다.</h2>
          <p>{kind === "meeting" ? "대표가 직접 일정을 확인하고 오늘 안에 연락드립니다. 미팅 전에 귀사 기준 사전 진단 1장을 준비해 가겠습니다." : "보통 2시간 안에 답장드립니다(영업일 기준)."}</p>
        </div>
      ) : (
        <>
          <h2 id="p-cta-title">이 제안, 직접 이야기 나눠 보시겠어요?</h2>
          <p>가볍게 물어보셔도 되고, 대표가 직접 찾아가 {companyName} 상황을 보고 설계를 이야기할 수도 있습니다.</p>
          <div className="p-cta-pick" role="radiogroup" aria-label="요청 종류">
            <button type="button" role="radio" aria-checked={kind === "consult"} className={`btn${kind === "consult" ? "" : " ghost"}`} onClick={() => setKind("consult")}>
              상담하기
            </button>
            <button type="button" role="radio" aria-checked={kind === "meeting"} className={`btn${kind === "meeting" ? "" : " ghost"}`} onClick={() => setKind("meeting")}>
              대표 미팅 요청
            </button>
          </div>
          {kind && (
            <form className="form p-cta-form" onSubmit={submit}>
              <input type="hidden" name="company" value={companyName} />
              <div className="grid grid-2">
                <label>
                  <span className="small muted">이름</span>
                  <input name="name" required autoComplete="name" />
                </label>
                <label>
                  <span className="small muted">연락처</span>
                  <input name="phone" type="tel" required autoComplete="tel" placeholder="010-0000-0000" />
                </label>
                <label>
                  <span className="small muted">이메일</span>
                  <input name="email" type="email" required autoComplete="email" />
                </label>
                {kind === "meeting" && (
                  <>
                    <label>
                      <span className="small muted">희망 날짜 1</span>
                      <input name="date1" type="date" required min={tomorrow()} />
                    </label>
                    <label>
                      <span className="small muted">희망 날짜 2 (선택)</span>
                      <input name="date2" type="date" min={tomorrow()} />
                    </label>
                    <label>
                      <span className="small muted">시간대</span>
                      <select name="slot" defaultValue="오후">
                        {SLOTS.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className="small muted">장소</span>
                      <select name="place" defaultValue={PLACES[0]}>
                        {PLACES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
              </div>
              <label>
                <span className="small muted">{kind === "meeting" ? "미팅에서 이야기하고 싶은 것 (선택)" : "궁금한 점"}</span>
                <textarea name={kind === "meeting" ? "topics" : "message"} rows={3} required={kind === "consult"} />
              </label>
              <div className="hp-field" aria-hidden="true">
                <input name="website" tabIndex={-1} autoComplete="off" />
              </div>
              <label className="check-line small">
                <input type="checkbox" name="agree" required /> [필수] 상담 연락을 위해 이름·연락처·이메일을 수집하며 상담 종료 후 1년간 보관합니다.{" "}
                <a href="https://dotmate.co.kr/privacy/" target="_blank" rel="noreferrer">
                  개인정보 처리방침
                </a>
              </label>
              {state === "error" && (
                <p className="notice" role="alert">
                  {error}
                </p>
              )}
              <button className="btn" disabled={state === "sending"}>
                {state === "sending" ? "보내는 중..." : kind === "meeting" ? "미팅 요청 보내기" : "상담 요청 보내기"}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
