"use client";

// 받은 문의: 홈페이지(상담하기·미팅 요청·의뢰서·AI 결과물 점검·무료 진단)와 고객용 제안 링크에서 들어온 문의.
// 대표가 여기서 온라인 상담으로 갈지, 대면 미팅으로 갈지 정하고, 영업 건으로 바꿉니다.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, errorText } from "@/lib/api";
import { useData } from "@/lib/useData";
import { LEAD_KINDS, LEAD_STATUS, type Lead, type LeadKind } from "@/lib/types";

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" }) : "-");
type Filter = "open" | "all" | LeadKind;

function Row({ k, v }: { k: string; v?: string | number | null }) {
  if (v === undefined || v === null || v === "") return null;
  return (
    <>
      <dt>{k}</dt>
      <dd style={{ whiteSpace: "pre-wrap" }}>{v}</dd>
    </>
  );
}

function Detail({ lead, onChange }: { lead: Lead; onChange: () => void }) {
  const [l, setL] = useState(lead);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => setL(lead), [lead]);

  async function save(patch: Partial<Lead>) {
    setBusy("save");
    setErr("");
    try {
      const r = await api<Lead>(`/leads/${l.id}`, { method: "PUT", body: { ...patch } });
      setL(r);
      onChange();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }
  async function convert() {
    setBusy("convert");
    setErr("");
    try {
      const r = await api<Lead>(`/leads/${l.id}/convert`, { method: "POST", body: {} });
      setL(r);
      onChange();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }
  async function remove() {
    if (!confirm("이 문의를 삭제할까요? 되돌릴 수 없습니다.")) return;
    await api(`/leads/${l.id}`, { method: "DELETE" });
    window.history.replaceState(null, "", "/leads/");
    onChange();
  }

  const s = l.selfcheck;
  const reply = `mailto:${l.email}?subject=${encodeURIComponent(`[닷메이트] ${LEAD_KINDS[l.kind]} 답변드립니다`)}`;

  return (
    <section className="card form lead-detail">
      <div className="spread">
        <div>
          <p className="small muted">
            {fmt(l.createdAt)} · {l.srcLabel ? l.srcLabel : l.source === "아웃바운드" ? `제안 링크${l.proposalTitle ? ` "${l.proposalTitle}"` : ""}` : "홈페이지"}
          </p>
          <h2 style={{ margin: "4px 0" }}>
            {l.company || "(회사 미기재)"} · {l.name}
          </h2>
          <p className="row" style={{ gap: 6 }}>
            <span className="badge">{LEAD_KINDS[l.kind]}</span>
            {l.recommendMeeting && <span className="badge warn">대면 추천</span>}
            {l.budget && <span className="badge">{l.budget}</span>}
          </p>
        </div>
        <div className="row">
          <a className="btn" href={reply}>
            메일로 답장
          </a>
          {l.phone && (
            <a className="btn ghost" href={`tel:${l.phone}`}>
              전화
            </a>
          )}
        </div>
      </div>
      {err && <p className="notice">{err}</p>}

      <div className="grid grid-2">
        <div>
          <span className="small muted">응대 방식</span>
          <div className="row" role="radiogroup" aria-label="응대 방식">
            {(["온라인", "대면"] as const).map((r) => (
              <button key={r} type="button" role="radio" aria-checked={l.route === r} className={`btn small${l.route === r ? "" : " ghost"}`} disabled={!!busy} onClick={() => save({ route: l.route === r ? "" : r })}>
                {r === "온라인" ? "온라인 상담" : "대면 미팅"}
              </button>
            ))}
          </div>
        </div>
        <label>
          <span className="small muted">상태</span>
          <select value={l.status} disabled={!!busy} onChange={(e) => save({ status: e.target.value as Lead["status"] })}>
            {LEAD_STATUS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      {l.route === "대면" && (
        <label>
          <span className="small muted">확정한 미팅 일시</span>
          <input type="datetime-local" value={l.meetingAt || ""} onChange={(e) => setL({ ...l, meetingAt: e.target.value })} onBlur={() => l.meetingAt !== lead.meetingAt && save({ meetingAt: l.meetingAt, status: l.meetingAt ? "미팅 확정" : l.status })} />
        </label>
      )}

      <dl className="kv">
        <Row k="연락처" v={l.phone} />
        <Row k="이메일" v={l.email} />
        {l.systems?.length ? <Row k="바꾸고 싶은 시스템" v={l.systems.join(", ")} /> : null}
        {l.meeting && (
          <>
            <Row k="희망 날짜" v={l.meeting.dates.join(", ")} />
            <Row k="시간대" v={l.meeting.slot} />
            <Row k="장소" v={[l.meeting.place, l.meeting.address].filter(Boolean).join(" / ")} />
            <Row k="논의할 주제" v={l.meeting.topics} />
          </>
        )}
        {l.request && (
          <>
            <Row k="의뢰 유형" v={l.request.type} />
            <Row k="필요한 기능" v={l.request.features.join(", ")} />
            <Row k="희망 일정" v={l.request.timeline} />
            <Row k="결정 시점" v={l.request.decide} />
            <Row k="요구사항 문서" v={l.request.docUrl} />
            <Row k="참고 자료" v={l.request.refUrl} />
          </>
        )}
        {l.review && (
          <>
            <Row k="점검할 것" v={l.review.what.join(", ")} />
            <Row k="자료 링크" v={l.review.link} />
          </>
        )}
        <Row k={l.kind === "diagnosis" ? "가장 불편한 점" : "내용"} v={l.message} />
        <Row k="보던 페이지" v={l.page} />
      </dl>

      {s && (
        <div className="card" style={{ background: "var(--mist)" }}>
          <strong className="small">셀프 진단 결과</strong>
          <dl className="kv small">
            <Row k="요약" v={s.summary} />
            <Row k="업종" v={s.industry} />
            <Row k="지금 AI로 하는 일" v={s.aiWork.join(", ")} />
            <Row k="AX 수준" v={s.level ? `${s.level}단계 / 5` : ""} />
            <Row k="막히는 점" v={s.limits.join(", ")} />
            <Row k="예상 절감" v={s.hours ? `월 약 ${s.hours}시간` : ""} />
          </dl>
          <p className="small muted" style={{ margin: 0 }}>
            AX 수준이 3단계 이하면 &quot;지금 AI로 하는 일&quot;부터 물어보고, 4단계 이상이면 운영·연동 이야기로 바로 들어가세요.
          </p>
        </div>
      )}

      <label>
        <span className="small muted">메모 (고객에게 안 보임)</span>
        <textarea rows={3} value={l.memo || ""} onChange={(e) => setL({ ...l, memo: e.target.value })} onBlur={() => (l.memo || "") !== (lead.memo || "") && save({ memo: l.memo })} />
      </label>

      <div className="spread">
        {l.companyId ? (
          <p className="small" style={{ margin: 0 }}>
            <Link href={`/company/?id=${l.companyId}`}>{l.companyName || "기업"} 보기</Link>
            {l.dealId && " · 영업 건 등록됨"}
          </p>
        ) : (
          <span />
        )}
        <div className="row">
          {l.status !== "영업 건 전환" && (
            <button className="btn" disabled={!!busy} onClick={convert}>
              {busy === "convert" ? "등록 중..." : l.companyId ? "영업 건으로 등록" : "기업·영업 건으로 등록"}
            </button>
          )}
          <button className="btn danger small" disabled={!!busy} onClick={remove}>
            삭제
          </button>
        </div>
      </div>
    </section>
  );
}

export default function LeadsPage() {
  const { data, error, reload } = useData<{ items: Lead[] }>("/leads");
  const [id, setId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  useEffect(() => setId(new URLSearchParams(window.location.search).get("id")), []);

  const items = useMemo(() => {
    const all = data?.items || [];
    if (filter === "open") return all.filter((l) => !["영업 건 전환", "종료"].includes(l.status));
    if (filter === "all") return all;
    return all.filter((l) => l.kind === filter);
  }, [data, filter]);

  if (error) return <p className="notice">{error}</p>;
  if (!data) return <p className="muted">불러오는 중...</p>;
  const current = data.items.find((l) => l.id === id);
  const open = (lid: string) => {
    setId(lid);
    window.history.replaceState(null, "", `/leads/?id=${lid}`);
  };

  return (
    <>
      <div className="head">
        <div>
          <h1>받은 문의</h1>
          <p className="muted">홈페이지와 제안 링크에서 들어온 상담·미팅 요청·의뢰서입니다. 온라인 상담으로 갈지, 대면 미팅으로 갈지 정하고 영업 건으로 등록하세요.</p>
        </div>
      </div>
      <div className="row" style={{ marginBottom: 12 }} role="tablist" aria-label="문의 거르기">
        {(
          [
            ["open", "응대 중"],
            ["all", "전체"],
            ...Object.entries(LEAD_KINDS),
          ] as [Filter, string][]
        ).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={filter === k} className={`btn small${filter === k ? "" : " ghost"}`} onClick={() => setFilter(k)}>
            {label}
          </button>
        ))}
      </div>
      <div className="leads-layout">
        <section className="card" style={{ padding: 0 }}>
          {items.length === 0 && <p className="muted" style={{ padding: 16 }}>문의가 없습니다.</p>}
          <ul className="lead-list">
            {items.map((l) => (
              <li key={l.id}>
                <button type="button" aria-current={l.id === id ? "true" : undefined} onClick={() => open(l.id)}>
                  <span className="spread" style={{ gap: 8 }}>
                    <strong>{l.company || l.name}</strong>
                    <span className="small muted">{fmt(l.createdAt)}</span>
                  </span>
                  <span className="small">
                    {LEAD_KINDS[l.kind]} · {l.source === "아웃바운드" ? "제안 링크" : "홈페이지"} · {l.status}
                    {l.recommendMeeting && <span className="badge warn" style={{ marginLeft: 6 }}>대면 추천</span>}
                  </span>
                  {l.message && <span className="small muted lead-snippet">{l.message}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
        {current ? <Detail lead={current} onChange={reload} /> : <section className="card muted">왼쪽에서 문의를 고르세요.</section>}
      </div>
    </>
  );
}
