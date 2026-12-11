"use client";

// 입찰 공고: 매일 09:00에 나라장터(공공기관·공기업)와 웹 검색(대기업·기관 자체 포털)에서 개발 관련 공고만 모아 보여 줍니다.
// 관리자는 관심·참여 검토·제외로 표시하고 메모를 남깁니다. 표시한 공고는 다시 모아도 유지됩니다.
import { useMemo, useState } from "react";
import { api, errorText } from "@/lib/api";
import Link from "next/link";
import { useData } from "@/lib/useData";
import { SignalList, type Signal, type SignalRun } from "@/components/Signals";

type Bid = {
  source: "g2b" | "web";
  id: string;
  ord?: string;
  title: string;
  org: string;
  noticeOrg?: string;
  budget?: number;
  budgetNote?: string;
  budgetText?: string;
  deadline?: string;
  openAt?: string;
  postedAt?: string;
  url?: string;
  method?: string;
  category?: string;
  kind?: string;
  cancelled?: boolean;
  field?: string;
  summary?: string;
  checked?: "ai" | "keyword" | "web";
  status: string;
  memo?: string;
  firstSeenAt?: string;
  match?: { type: "company" | "prospect"; id?: string; name: string; grade?: string; industry?: string };
};
type Run = {
  at: string;
  by: string;
  fetched: number;
  candidates: number;
  added: number;
  updated: number;
  removed: number;
  aiCost: number;
  webFound?: number;
  errors: { source: string; code: string }[];
};
type Settings = { web: boolean; webDaily: boolean; aiFilter: boolean; maint: boolean; include: string; exclude: string };
type Data = {
  items: Bid[];
  meta: (Run & { history?: Run[]; matched?: number }) | null;
  settings: Settings;
  status: Record<string, string>;
  fields: string[];
  signals?: Signal[];
  signalMeta?: SignalRun | null;
};

const SOURCE: Record<string, string> = { g2b: "나라장터", web: "웹 검색" };
const ERR: Record<string, string> = {
  data_key_missing: "공공데이터포털 인증키가 없습니다.",
  g2b_not_approved: '공공데이터포털에서 "조달청_나라장터 입찰공고정보서비스" 활용신청이 아직 승인되지 않았습니다.',
  g2b_no_service: "나라장터 API 주소가 바뀌었습니다. 개발 쪽 확인이 필요합니다.",
  data_key_invalid: "공공데이터포털 인증키가 올바르지 않습니다.",
  data_limit: "공공데이터포털 하루 조회 한도를 넘었습니다.",
  data_unreachable: "공공데이터포털에 연결하지 못했습니다.",
  data_error: "나라장터 조회 중 오류가 났습니다.",
  ai_key_missing: "Claude API 키가 없어 웹 검색과 AI 판단을 건너뛰었습니다.",
  ai_budget: "이번 달 AI 예산을 다 써서 웹 검색과 AI 판단을 건너뛰었습니다.",
};
const errText = (e: { source: string; code: string }) =>
  `${e.source === "g2b" ? "나라장터" : e.source === "web" ? "웹 검색" : "AI 판단"}: ${ERR[e.code] || e.code}`;

const won = (n?: number) => {
  if (!n) return "";
  if (n >= 100_000_000) return `${(n / 100_000_000).toFixed(n % 100_000_000 ? 1 : 0)}억 원`;
  return `${Math.round(n / 10_000).toLocaleString()}만 원`;
};
const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" }) : "-");
const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
function dday(deadline?: string) {
  if (!deadline) return null;
  const d = Math.round((Date.parse(deadline.slice(0, 10)) - Date.parse(todayKst())) / 86400_000);
  return d;
}

function BidRow({ b, statusLabels, onSaved }: { b: Bid; statusLabels: Record<string, string>; onSaved: (b: Bid) => void }) {
  const [open, setOpen] = useState(false);
  const [memo, setMemo] = useState(b.memo || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const d = dday(b.deadline);

  async function save(patch: Partial<Bid>) {
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ item: Bid }>(`/bids/${b.source}/${encodeURIComponent(b.id)}`, { method: "PUT", body: patch });
      onSaved(r.item);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <tr style={{ opacity: b.status === "skip" || b.cancelled ? 0.5 : 1 }}>
        <td>
          <div style={{ fontWeight: 600 }}>{b.org}</div>
          <div className="small muted">{SOURCE[b.source]}</div>
        </td>
        <td className="wrap">
          {b.url ? (
            <a href={b.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600 }}>
              {b.title}
            </a>
          ) : (
            <span style={{ fontWeight: 600 }}>{b.title}</span>
          )}
          {b.cancelled && <span className="badge A"> 취소 공고</span>}
          {b.match &&
            (b.match.type === "company" && b.match.id ? (
              <Link href={`/company/?id=${b.match.id}`} className="badge A" style={{ marginLeft: 4 }}>
                타겟 기업{b.match.grade ? ` ${b.match.grade}` : ""}
              </Link>
            ) : (
              <span className="badge B" style={{ marginLeft: 4 }}>
                타겟 DB · {b.match.industry}
              </span>
            ))}
          {b.status === "new" && b.firstSeenAt && new Date(Date.parse(b.firstSeenAt) + 9 * 3600_000).toISOString().slice(0, 10) === todayKst() && (
            <span className="badge good"> 오늘</span>
          )}
          <div className="small" style={{ marginTop: 4 }}>
            {b.field && <span className="badge">{b.field}</span>} {b.summary}
          </div>
          {b.checked === "keyword" && <div className="small muted">공고명으로만 고른 공고입니다(AI 판단 전).</div>}
        </td>
        <td style={{ whiteSpace: "nowrap" }}>
          {won(b.budget) || b.budgetText || <span className="muted">미공개</span>}
          {b.budgetNote && <div className="small muted">{b.budgetNote}</div>}
        </td>
        <td style={{ whiteSpace: "nowrap" }}>
          {b.deadline ? (
            <>
              {b.deadline}
              <div className={`small ${d !== null && d <= 3 && d >= 0 ? "overdue" : "muted"}`}>
                {d === null ? "" : d < 0 ? "마감" : d === 0 ? "오늘 마감" : `D-${d}`}
              </div>
            </>
          ) : (
            <span className="muted">확인 필요</span>
          )}
        </td>
        <td>
          <select value={b.status} disabled={busy} onChange={(e) => save({ status: e.target.value })} aria-label="상태">
            {Object.entries(statusLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <div>
            <button className="btn ghost small" style={{ marginTop: 4 }} onClick={() => setOpen(!open)}>
              {open ? "닫기" : b.memo ? "메모 보기" : "자세히"}
            </button>
          </div>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={5} style={{ background: "var(--mist)" }}>
            <div className="small" style={{ display: "grid", gap: 4, marginBottom: 8 }}>
              {b.source === "g2b" && (
                <div>
                  공고번호 {b.id}
                  {b.ord ? `-${b.ord}` : ""} {b.kind ? `· ${b.kind}` : ""} {b.noticeOrg && b.noticeOrg !== b.org ? `· 공고기관 ${b.noticeOrg}` : ""}
                </div>
              )}
              {b.method && <div>계약 방법: {b.method}</div>}
              {b.category && <div>분류: {b.category}</div>}
              {b.postedAt && <div>게시: {b.postedAt}</div>}
              {b.openAt && <div>개찰: {b.openAt}</div>}
              {b.source === "web" && <div>웹 검색으로 찾은 공고입니다. 금액·마감일은 원문에서 꼭 다시 확인해 주세요.</div>}
            </div>
            <div className="row">
              <input
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="메모 (예: 제안서 준비, 컨소시엄 필요)"
                style={{ flex: 1, minWidth: 220 }}
              />
              <button className="btn small" disabled={busy} onClick={() => save({ memo })}>
                메모 저장
              </button>
            </div>
            {err && <p className="notice">{err}</p>}
          </td>
        </tr>
      )}
    </>
  );
}

export default function Bids() {
  const { data, error, setData } = useData<Data>("/bids");
  const [running, setRunning] = useState(false);
  const [runErr, setRunErr] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("active");
  const [field, setField] = useState("");
  const [source, setSource] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [st, setSt] = useState<Settings | null>(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [tab, setTab] = useState<"bids" | "signals">("bids");
  const [onlyTarget, setOnlyTarget] = useState(false);
  const [sigBusy, setSigBusy] = useState(false);

  const rows = useMemo(() => {
    const today = todayKst();
    const kw = q.trim();
    return (data?.items || [])
      .filter((b) => (status === "active" ? b.status !== "skip" : status === "all" ? true : b.status === status))
      .filter((b) => !field || b.field === field)
      .filter((b) => !source || b.source === source)
      .filter((b) => !onlyTarget || b.match)
      .filter((b) => showClosed || !b.deadline || b.deadline.slice(0, 10) >= today)
      .filter((b) => !kw || `${b.title} ${b.org} ${b.summary || ""} ${b.memo || ""}`.includes(kw))
      .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));
  }, [data, q, status, field, source, showClosed, onlyTarget]);
  const signals = useMemo(
    () => [...(data?.signals || [])].filter((x) => x.status !== "skip").sort((a, b) => (b.date || b.foundAt).localeCompare(a.date || a.foundAt)),
    [data],
  );
  async function runSignals() {
    setSigBusy(true);
    setRunErr("");
    try {
      setData(await api<Data>("/bids/signals", { method: "POST", body: {} }));
    } catch (e) {
      setRunErr(errorText(e));
    } finally {
      setSigBusy(false);
    }
  }
  const onSignal = (x: Signal) => data && setData({ ...data, signals: (data.signals || []).map((y) => (y.key === x.key ? x : y)) });

  async function run() {
    setRunning(true);
    setRunErr("");
    try {
      const r = await api<Data & { run: Run }>("/bids/run", { method: "POST", body: {} });
      setData(r);
    } catch (e) {
      setRunErr(errorText(e));
    } finally {
      setRunning(false);
    }
  }
  async function saveSettings() {
    if (!st) return;
    setSavedMsg("");
    try {
      const r = await api<{ settings: Settings }>("/bids/settings", { method: "PUT", body: st });
      if (data) setData({ ...data, settings: r.settings });
      setSavedMsg("저장했습니다. 다음 수집부터 반영됩니다.");
    } catch (e) {
      setSavedMsg(errorText(e));
    }
  }
  const onSaved = (item: Bid) => data && setData({ ...data, items: data.items.map((x) => (x.source === item.source && x.id === item.id ? item : x)) });

  const meta = data?.meta;
  return (
    <>
      <div className="head">
        <div>
          <h1>입찰 공고</h1>
          <p className="muted">
            매일 오전 9시에 나라장터(공공기관·공기업)에서 웹·앱·시스템 개발 공고만 모읍니다. 웹 검색(대기업·기관 자체 공고)은 "지금 가져오기"를 누를 때만
            합니다. 유지보수만 하는 공고와 수의계약은 기본으로 뺍니다.
          </p>
        </div>
        <div className="row">
          <button
            className="btn ghost"
            onClick={() => {
              setSt(data?.settings || null);
              setShowSettings(!showSettings);
            }}
          >
            수집 설정
          </button>
          <button className="btn" disabled={running} onClick={run}>
            {running ? "모으는 중... (1~2분)" : "지금 가져오기"}
          </button>
        </div>
      </div>

      {meta && (
        <p className="small muted" style={{ marginBottom: 8 }}>
          마지막 수집 {fmt(meta.at)} ({meta.by === "schedule" ? "자동" : "직접"}) · 나라장터 용역 공고 {meta.fetched}건 중 후보 {meta.candidates}건 → 새 공고{" "}
          {meta.added}건{meta.webFound ? ` · 웹 검색 ${meta.webFound}건` : ""}
          {meta.matched ? ` · 타겟 기업·DB 발주처 ${meta.matched}건` : ""}
          {meta.updated ? ` · 정정 ${meta.updated}건` : ""}
        </p>
      )}
      {meta?.errors?.map((e, i) => (
        <p key={i} className="notice" style={{ marginBottom: 8 }}>
          {errText(e)}
        </p>
      ))}
      {runErr && <p className="notice">{runErr}</p>}

      {showSettings && st && (
        <section className="card form" style={{ marginBottom: 16 }}>
          <label className="check">
            <input type="checkbox" checked={st.web} onChange={(e) => setSt({ ...st, web: e.target.checked })} /> "지금 가져오기" 때 웹 검색으로 나라장터 밖
            공고도 찾기 (1회 약 500원)
          </label>
          <label className="check">
            <input type="checkbox" checked={st.webDaily} disabled={!st.web} onChange={(e) => setSt({ ...st, webDaily: e.target.checked })} /> 매일 자동 수집
            때도 웹 검색하기 (하루 약 500원 더)
          </label>
          <label className="check">
            <input type="checkbox" checked={st.maint} onChange={(e) => setSt({ ...st, maint: e.target.checked })} /> 이미 있는 시스템의 유지보수·운영 공고도
            받기 (연말에는 하루 수백 건)
          </label>
          <label className="check">
            <input type="checkbox" checked={st.aiFilter} onChange={(e) => setSt({ ...st, aiFilter: e.target.checked })} /> AI로 개발 공고인지 한 번 더 거르고
            요약 쓰기
          </label>
          <label className="field">
            더 찾을 말 (쉼표로 구분, 공고명에 이 말이 있으면 후보로 봅니다)
            <input value={st.include} onChange={(e) => setSt({ ...st, include: e.target.value })} placeholder="예: 쇼핑몰, 예약, 커머스" />
          </label>
          <label className="field">
            뺄 말 (쉼표로 구분)
            <input value={st.exclude} onChange={(e) => setSt({ ...st, exclude: e.target.value })} placeholder="예: 감리, 단순 구매" />
          </label>
          <div className="row">
            <button className="btn" onClick={saveSettings}>
              저장
            </button>
            {savedMsg && <span className="small muted">{savedMsg}</span>}
          </div>
        </section>
      )}

      <div className="row" style={{ marginBottom: 12, gap: 4 }}>
        <button className={`btn small ${tab === "bids" ? "" : "ghost"}`} onClick={() => setTab("bids")}>
          입찰 공고 {data ? data.items.filter((b) => b.status !== "skip").length : ""}
        </button>
        <button className={`btn small ${tab === "signals" ? "" : "ghost"}`} onClick={() => setTab("signals")}>
          타겟 기업 신호 {data ? signals.length : ""}
        </button>
      </div>

      {tab === "signals" && (
        <section className="card">
          <div className="spread" style={{ marginBottom: 10 }}>
            <p className="small muted" style={{ margin: 0 }}>
              버튼을 누르면 지난 7일 동안 확인하지 않은 A·B등급 타겟 기업(한 번에 최대 12곳)을 웹 검색해 입찰·제안요청, 개발자 채용, 리뉴얼, 투자·확장 소식을
              찾습니다. 기업당 약 200원.
              {data?.signalMeta &&
                ` 마지막 확인 ${fmt(data.signalMeta.at)} · ${data.signalMeta.checked}곳 확인, 새 소식 ${data.signalMeta.found}건${data.signalMeta.waiting ? `, 이번 주 남은 기업 ${data.signalMeta.waiting}곳` : ""}`}
            </p>
            <button className="btn ghost small" disabled={sigBusy} onClick={runSignals}>
              {sigBusy ? "찾는 중... (1~2분)" : "A·B등급 기업 찾기"}
            </button>
          </div>
          {data?.signalMeta?.errors?.map((e, i) => (
            <p key={i} className="notice" style={{ marginBottom: 8 }}>
              {errText({ source: "ai", code: e.code })}
            </p>
          ))}
          <SignalList items={signals} showCompany onSaved={onSignal} />
        </section>
      )}

      {tab === "bids" && (
        <>
          <div className="row" style={{ marginBottom: 12 }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="공고명·발주처 검색" style={{ width: 220 }} />
            <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: "auto" }} aria-label="상태">
              <option value="active">제외 빼고 전부</option>
              <option value="all">전체</option>
              {Object.entries(data?.status || {}).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select value={field} onChange={(e) => setField(e.target.value)} style={{ width: "auto" }} aria-label="분야">
              <option value="">전체 분야</option>
              {(data?.fields || []).map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <select value={source} onChange={(e) => setSource(e.target.value)} style={{ width: "auto" }} aria-label="출처">
              <option value="">전체 출처</option>
              <option value="g2b">나라장터</option>
              <option value="web">웹 검색</option>
            </select>
            <label className="check">
              <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} /> 마감 지난 공고
            </label>
            <label className="check">
              <input type="checkbox" checked={onlyTarget} onChange={(e) => setOnlyTarget(e.target.checked)} /> 타겟 기업·DB 발주처만
            </label>
            <span className="small muted">{data ? `${rows.length}건` : ""}</span>
          </div>

          {error && <p className="notice">{error}</p>}
          {!data && !error && <p className="muted">불러오는 중...</p>}
          {data && rows.length === 0 && (
            <p className="empty">{data.items.length ? "조건에 맞는 공고가 없습니다." : '아직 모은 공고가 없습니다. "지금 가져오기"를 누르면 바로 모읍니다.'}</p>
          )}
          {rows.length > 0 && (
            <div className="card table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>발주처</th>
                    <th>공고명 · 요약</th>
                    <th>예산</th>
                    <th>마감</th>
                    <th>상태</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b) => (
                    <BidRow key={`${b.source}#${b.id}`} b={b} statusLabels={data?.status || {}} onSaved={onSaved} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
