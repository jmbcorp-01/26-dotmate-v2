"use client";

// 타겟 기업 개발 신호: 입찰·제안요청, 개발자 채용, 리뉴얼·신규 서비스, 투자·확장 소식.
// 매일 09:00에 A·B등급 타겟 기업을 몇 곳씩 웹 검색해서 기업마다 주 1회 확인합니다. 기업 화면에서 바로 찾을 수도 있습니다.
import { useState } from "react";
import Link from "next/link";
import { api, ApiError, errorText } from "@/lib/api";

export type Signal = {
  key: string;
  companyId: string;
  companyName: string;
  grade?: string;
  kind: string;
  title: string;
  summary?: string;
  url: string;
  date?: string;
  status: "new" | "star" | "skip";
  foundAt: string;
};
export type SignalRun = { at: string; by: string; checked: number; waiting: number; found: number; errors: { code: string }[] };

const STATUS: Record<string, string> = { new: "새 소식", star: "관심", skip: "제외" };

export function SignalList({ items, showCompany, onSaved }: { items: Signal[]; showCompany?: boolean; onSaved: (s: Signal) => void }) {
  const [err, setErr] = useState("");
  async function save(s: Signal, status: string) {
    setErr("");
    try {
      const r = await api<{ item: Signal }>(`/bids/signals/${encodeURIComponent(s.key)}`, { method: "PUT", body: { status } });
      onSaved(r.item);
    } catch (e) {
      setErr(errorText(e));
    }
  }
  if (!items.length) return <p className="small muted">아직 찾은 신호가 없습니다.</p>;
  return (
    <div className="grid" style={{ gap: 10 }}>
      {items.map((s) => (
        <div key={s.key} className="spread" style={{ alignItems: "flex-start", opacity: s.status === "skip" ? 0.5 : 1 }}>
          <div style={{ minWidth: 0 }}>
            <div className="small">
              <span className="badge">{s.kind}</span>{" "}
              {showCompany && (
                <Link href={`/company/?id=${s.companyId}`} style={{ fontWeight: 600 }}>
                  {s.companyName}
                  {s.grade ? ` (${s.grade})` : ""}
                </Link>
              )}{" "}
              <span className="muted">{s.date || s.foundAt.slice(0, 10)}</span>
            </div>
            <a href={s.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
              {s.title}
            </a>
            {s.summary && <div className="small muted">{s.summary}</div>}
          </div>
          <select value={s.status} onChange={(e) => save(s, e.target.value)} style={{ width: "auto" }} aria-label="상태">
            {Object.entries(STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      ))}
      {err && <p className="notice">{err}</p>}
    </div>
  );
}

// 기업 화면용: 이 기업의 신호 + 지금 찾기
export function CompanySignals({ companyId, items, onChange }: { companyId: string; items: Signal[]; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function run() {
    setBusy(true);
    setMsg("");
    try {
      const r = await api<{ run: SignalRun }>("/bids/signals", { method: "POST", body: { companyId } });
      setMsg(
        r.run.errors.length
          ? errorText(new ApiError(0, r.run.errors[0].code))
          : r.run.found
            ? `새 소식 ${r.run.found}건을 찾았습니다.`
            : "새로 찾은 소식이 없습니다.",
      );
      onChange();
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const sorted = [...items].sort((a, b) => (b.date || b.foundAt).localeCompare(a.date || a.foundAt));
  return (
    <section className="card">
      <div className="spread" style={{ marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>개발 수요 신호</h2>
        <button className="btn ghost small" disabled={busy} onClick={run}>
          {busy ? "찾는 중... (1분 안팎)" : "지금 찾기"}
        </button>
      </div>
      <p className="small muted" style={{ marginBottom: 10 }}>
        입찰·제안요청, 개발자 채용, 리뉴얼·신규 서비스, 투자·확장 소식. "지금 찾기"를 누를 때 웹 검색합니다(약 200원).
      </p>
      <SignalList items={sorted} onSaved={onChange} />
      {msg && <p className="small muted">{msg}</p>}
    </section>
  );
}
