"use client";

// 수요 신호: 투자 유치·지원사업 선정·개발자 채용처럼 "곧 개발을 맡길" 신호가 보이는 중소기업·스타트업을 기업별로 보여 줍니다.
// 매일 09:00에 무료 출처(스타트업 매체 RSS, 네이버 뉴스 API, 사람인 API)만 자동으로 모으고, 웹 검색은 버튼으로만 합니다.
// "타겟 기업으로"를 누르면 같은 기업의 신호를 묶어 타겟 기업과 "발굴" 영업 건을 만듭니다.
import { useMemo, useState } from "react";
import Link from "next/link";
import { api, errorText } from "@/lib/api";
import { useData } from "@/lib/useData";

type Signal = {
  id: string;
  source: "rss" | "naver" | "saramin" | "web";
  sourceName?: string;
  company: string;
  companyKey: string;
  kind: string;
  stage?: string;
  fit?: number;
  title: string;
  summary?: string;
  pitch?: string;
  url: string;
  date?: string;
  deadline?: string;
  checked?: "ai" | "keyword";
  status: string;
  memo?: string;
  foundAt: string;
  companyId?: string;
  match?: { id: string; name: string; grade?: string };
};
type Run = {
  at: string;
  by: string;
  web?: boolean;
  fetched: number;
  candidates: number;
  added: number;
  counts?: Record<string, number>;
  aiCost: number;
  errors: { source: string; code: string; detail?: string }[];
};
type Settings = { feeds: string; news: string; jobs: string; exclude: string; minFit: number; naverId: string; naverSecret: string; saraminKey: string };
type Data = { items: Signal[]; meta: (Run & { history?: Run[] }) | null; settings: Settings; status: Record<string, string>; kinds: string[] };

const SOURCE: Record<string, string> = { rss: "스타트업 매체", naver: "네이버 뉴스", saramin: "사람인", web: "웹 검색" };
const ERR: Record<string, string> = {
  unreachable: "연결하지 못했습니다.",
  naver_key_invalid: "네이버 Client ID/Secret이 올바르지 않거나 검색 API가 등록되지 않았습니다.",
  naver_limit: "네이버 검색 하루 한도를 넘었습니다.",
  naver_error: "네이버 뉴스 검색 중 오류가 났습니다.",
  saramin_key_invalid: "사람인 access-key가 올바르지 않거나 아직 승인 전입니다.",
  saramin_limit: "사람인 API 하루 한도를 넘었습니다.",
  saramin_error: "사람인 채용공고 조회 중 오류가 났습니다.",
  ai_key_missing: "Claude API 키가 없어 기업 이름 뽑기를 건너뛰었습니다(제목만 저장).",
  ai_budget: "이번 달 AI 예산을 다 써서 기업 이름 뽑기를 건너뛰었습니다(제목만 저장).",
};
const SRC_LABEL: Record<string, string> = { rss: "RSS", naver: "네이버 뉴스", saramin: "사람인", ai: "AI 정리", web: "웹 검색" };
const errText = (e: { source: string; code: string; detail?: string }) =>
  `${SRC_LABEL[e.source] || e.source}${e.detail ? `(${e.detail})` : ""}: ${ERR[e.code] || (e.code.startsWith("http_") ? `응답 ${e.code.slice(5)}` : e.code)}`;
const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" }) : "-");
const FIT: Record<number, string> = { 3: "가능성 높음", 2: "가능성 있음", 1: "약함" };

type Group = { key: string; company: string; items: Signal[]; fit: number; latest: string; status: string; match?: Signal["match"] };

function GroupCard({ g, statusLabels, onItems }: { g: Group; statusLabels: Record<string, string>; onItems: (items: Signal[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const kinds = [...new Set(g.items.map((x) => x.kind))];
  const top = g.items[0];

  async function setStatus(status: string) {
    setBusy(true);
    setErr("");
    try {
      const out: Signal[] = [];
      for (const x of g.items) out.push((await api<{ item: Signal }>(`/demand/${encodeURIComponent(x.id)}`, { method: "PUT", body: { status } })).item);
      onItems(out);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function toCompany() {
    setBusy(true);
    setErr("");
    try {
      const r = await api<{ companyId: string; created: boolean; items: Signal[] }>("/demand/link", { method: "POST", body: { companyKey: g.key } });
      onItems(r.items);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" style={{ opacity: g.status === "skip" ? 0.5 : 1 }}>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>
            {g.company || <span className="muted">기업 확인 필요</span>}{" "}
            {kinds.map((k) => (
              <span key={k} className="badge" style={{ marginLeft: 4 }}>
                {k}
              </span>
            ))}
            {g.fit > 0 && (
              <span className={`badge ${g.fit === 3 ? "good" : g.fit === 2 ? "B" : ""}`} style={{ marginLeft: 4 }}>
                {FIT[g.fit]}
              </span>
            )}
            {g.match && (
              <Link href={`/company/?id=${g.match.id}`} className="badge A" style={{ marginLeft: 4 }}>
                타겟 기업{g.match.grade ? ` ${g.match.grade}` : ""}
              </Link>
            )}
          </div>
          {top.summary && <div className="small" style={{ marginTop: 4 }}>{top.summary}</div>}
          {top.pitch && <div className="small muted">제안 포인트: {top.pitch}</div>}
        </div>
        <div className="row" style={{ flexShrink: 0 }}>
          <select value={g.status} disabled={busy} onChange={(e) => setStatus(e.target.value)} style={{ width: "auto" }} aria-label="상태">
            {Object.entries(statusLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {g.match ? (
            <Link className="btn ghost small" href={`/company/?id=${g.match.id}`}>
              기업 보기
            </Link>
          ) : (
            g.key && (
              <button className="btn small" disabled={busy} onClick={toCompany}>
                {busy ? "등록 중..." : "타겟 기업으로"}
              </button>
            )
          )}
        </div>
      </div>
      <ul className="small" style={{ margin: "8px 0 0", paddingLeft: 18, display: "grid", gap: 2 }}>
        {g.items.map((x) => (
          <li key={x.id}>
            <span className="muted">{x.date || x.foundAt.slice(0, 10)} · {x.sourceName && x.source === "rss" ? x.sourceName : SOURCE[x.source]}</span>{" "}
            {x.stage && <b>{x.stage} </b>}
            <a href={x.url} target="_blank" rel="noopener noreferrer">
              {x.title}
            </a>
            {x.deadline && <span className="muted"> (채용 마감 {x.deadline})</span>}
            {x.checked === "keyword" && <span className="muted"> · 제목으로만 고름</span>}
          </li>
        ))}
      </ul>
      {err && <p className="notice">{err}</p>}
    </section>
  );
}

export default function Demand() {
  const { data, error, setData } = useData<Data>("/demand");
  const [running, setRunning] = useState<"" | "free" | "web">("");
  const [runErr, setRunErr] = useState("");
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("active");
  const [minFit, setMinFit] = useState(2);
  const [showSettings, setShowSettings] = useState(false);
  const [st, setSt] = useState<Settings | null>(null);
  const [savedMsg, setSavedMsg] = useState("");

  const groups = useMemo(() => {
    const map = new Map<string, Group>();
    for (const x of data?.items || []) {
      const key = x.companyKey || `#${x.id}`;
      const g = map.get(key) || { key: x.companyKey, company: x.company, items: [], fit: 0, latest: "", status: "new" };
      g.items.push(x);
      g.fit = Math.max(g.fit, x.fit || 0);
      const d = x.date || x.foundAt.slice(0, 10);
      if (d > g.latest) g.latest = d;
      if (x.match) g.match = x.match;
      map.set(key, g);
    }
    const order = ["contacted", "star", "new", "skip"];
    for (const g of map.values()) {
      g.items.sort((a, b) => (b.fit || 0) - (a.fit || 0) || (b.date || "").localeCompare(a.date || ""));
      g.status = order.find((s) => g.items.some((x) => x.status === s)) || "new";
    }
    const kw = q.trim();
    return [...map.values()]
      .filter((g) => (status === "active" ? g.status !== "skip" : status === "all" ? true : g.status === status))
      .filter((g) => !kind || g.items.some((x) => x.kind === kind))
      .filter((g) => !g.fit || g.fit >= minFit)
      .filter((g) => !kw || g.items.some((x) => `${x.company} ${x.title} ${x.summary || ""}`.includes(kw)))
      .sort((a, b) => b.latest.localeCompare(a.latest) || b.fit - a.fit);
  }, [data, q, kind, status, minFit]);

  async function run(web: boolean) {
    setRunning(web ? "web" : "free");
    setRunErr("");
    try {
      setData(await api<Data & { run: Run }>("/demand/run", { method: "POST", body: { web } }));
    } catch (e) {
      setRunErr(errorText(e));
    } finally {
      setRunning("");
    }
  }
  async function saveSettings() {
    if (!st) return;
    setSavedMsg("");
    try {
      const r = await api<{ settings: Settings }>("/demand/settings", { method: "PUT", body: st });
      if (data) setData({ ...data, settings: r.settings });
      setSt(r.settings);
      setSavedMsg("저장했습니다. 다음 수집부터 반영됩니다.");
    } catch (e) {
      setSavedMsg(errorText(e));
    }
  }
  const onItems = (items: Signal[]) => {
    if (!data) return;
    const by = new Map(items.map((x) => [x.id, x]));
    setData({ ...data, items: data.items.map((x) => by.get(x.id) || x) });
  };

  const meta = data?.meta;
  const s = data?.settings;
  return (
    <>
      <div className="head">
        <div>
          <h1>수요 신호</h1>
          <p className="muted">
            투자 유치, 정부지원사업(예비·초기창업패키지, 팁스, 창업도약) 선정, 첫 개발자·CTO 채용처럼 곧 개발을 맡길 가능성이 큰 기업을 모읍니다. 매일 오전
            9시에 무료 출처만 자동으로 모으고, 웹 검색은 버튼을 누를 때만 합니다.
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
          <button className="btn ghost" disabled={!!running} onClick={() => run(true)}>
            {running === "web" ? "찾는 중... (1~2분)" : "웹 검색으로 더 찾기 (약 500원)"}
          </button>
          <button className="btn" disabled={!!running} onClick={() => run(false)}>
            {running === "free" ? "모으는 중..." : "지금 모으기"}
          </button>
        </div>
      </div>

      {s && !s.naverId && !s.saraminKey && (
        <p className="notice" style={{ marginBottom: 8 }}>
          지금은 스타트업 매체 RSS만 읽습니다. &quot;수집 설정&quot;에 네이버 검색 API 키(투자·선정 뉴스)와 사람인 API 키(채용공고)를 넣으면 훨씬 많이 모입니다.
          둘 다 무료입니다.
        </p>
      )}
      {meta && (
        <p className="small muted" style={{ marginBottom: 8 }}>
          마지막 수집 {fmt(meta.at)} ({meta.by === "schedule" ? "자동" : "직접"}
          {meta.web ? ", 웹 검색 포함" : ""}) · 글 {meta.fetched}건 중 후보 {meta.candidates}건 → 새 신호 {meta.added}건
          {meta.counts &&
            ` (${Object.entries(meta.counts)
              .filter(([, n]) => n)
              .map(([k, n]) => `${SOURCE[k]} ${n}`)
              .join(", ")})`}
          {meta.aiCost ? ` · AI 약 ${Math.max(1, Math.round(meta.aiCost * 1450))}원` : ""}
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
          <p className="small muted" style={{ margin: 0 }}>
            키는 저장 후 앞뒤 몇 글자만 보입니다. 바꾸려면 새 키를 붙여 넣고, 지우려면 칸을 비우고 저장하세요.
          </p>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label className="field" style={{ flex: 1, minWidth: 200 }}>
              네이버 검색 API Client ID
              <input value={st.naverId} onChange={(e) => setSt({ ...st, naverId: e.target.value })} />
            </label>
            <label className="field" style={{ flex: 1, minWidth: 200 }}>
              Client Secret
              <input value={st.naverSecret} onChange={(e) => setSt({ ...st, naverSecret: e.target.value })} />
            </label>
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            <a href="https://developers.naver.com/apps/#/register" target="_blank" rel="noopener noreferrer">
              네이버 개발자센터
            </a>
            에서 애플리케이션 등록 → 사용 API &quot;검색&quot; → 환경 &quot;WEB 설정&quot;에 https://admin.dotmate.co.kr. 하루 25,000회 무료.
          </p>
          <label className="field">
            사람인 채용공고 API access-key
            <input value={st.saraminKey} onChange={(e) => setSt({ ...st, saraminKey: e.target.value })} />
          </label>
          <p className="small muted" style={{ margin: 0 }}>
            <a href="https://oapi.saramin.co.kr/" target="_blank" rel="noopener noreferrer">
              사람인 오픈 API
            </a>
            에서 이용 신청(승인 후 키 발급, 무료).
          </p>
          <label className="field">
            뉴스 검색어 (네이버, 쉼표로 구분)
            <input value={st.news} onChange={(e) => setSt({ ...st, news: e.target.value })} />
          </label>
          <label className="field">
            채용 검색어 (사람인, 쉼표로 구분)
            <input value={st.jobs} onChange={(e) => setSt({ ...st, jobs: e.target.value })} />
          </label>
          <label className="field">
            스타트업 매체 RSS 주소 (한 줄에 하나)
            <textarea rows={3} value={st.feeds} onChange={(e) => setSt({ ...st, feeds: e.target.value })} />
          </label>
          <label className="field">
            뺄 말 (쉼표로 구분, 제목·요약에 있으면 받지 않음)
            <input value={st.exclude} onChange={(e) => setSt({ ...st, exclude: e.target.value })} placeholder="예: 바이오, 반도체" />
          </label>
          <div className="row">
            <button className="btn" onClick={saveSettings}>
              저장
            </button>
            {savedMsg && <span className="small muted">{savedMsg}</span>}
          </div>
        </section>
      )}

      <div className="row" style={{ marginBottom: 12 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="기업·제목 검색" style={{ width: 200 }} />
        <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ width: "auto" }} aria-label="종류">
          <option value="">전체 종류</option>
          {(data?.kinds || []).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: "auto" }} aria-label="상태">
          <option value="active">제외 빼고 전부</option>
          <option value="all">전체</option>
          {Object.entries(data?.status || {}).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select value={minFit} onChange={(e) => setMinFit(Number(e.target.value))} style={{ width: "auto" }} aria-label="가능성">
          <option value={3}>가능성 높음만</option>
          <option value={2}>가능성 있음 이상</option>
          <option value={1}>약한 것도 보기</option>
        </select>
        <span className="small muted">{data ? `${groups.length}곳` : ""}</span>
      </div>

      {error && <p className="notice">{error}</p>}
      {!data && !error && <p className="muted">불러오는 중...</p>}
      {data && groups.length === 0 && (
        <p className="empty">{data.items.length ? "조건에 맞는 기업이 없습니다." : '아직 모은 신호가 없습니다. "지금 모으기"를 누르면 바로 모읍니다.'}</p>
      )}
      <div className="grid" style={{ gap: 12 }}>
        {groups.map((g) => (
          <GroupCard key={g.key || g.items[0].id} g={g} statusLabels={data?.status || {}} onItems={onItems} />
        ))}
      </div>
    </>
  );
}
