"use client";

// 홍보 대상: 먼저 연락할 묶음을 만들고(Claude 추천 또는 직접), 그들이 모이는 곳(유튜브 채널, 지역 업체,
// 지원사업 선정 기업, 채용 중인 기업, 셀러)을 찾아, 한 곳씩 맞춤 제안 메일을 써서 대표가 직접 보냅니다.
// 메일은 서버가 보내지 않습니다. 제목 "(광고)", 보내는 사람 정보, 수신거부 링크는 서버가 항상 붙입니다.
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import OutreachImport from "@/components/OutreachImport";
import { api, errorText } from "@/lib/api";
import { INDUSTRIES } from "@/lib/types";
import {
  LANDINGS,
  OPEN_STATUS,
  PLACE_STATUS,
  SOURCE_KINDS,
  SOURCE_SHORT,
  HOSP_CLASS,
  HOSP_SUBJECT,
  KAKAO_CATEGORY,
  SIDO,
  fmtDate,
  fmtNum,
  isNight,
  type Group,
  type OutreachSettings,
  type Place,
  type ProposalBrief,
  type Report,
  type SourceKind,
} from "@/lib/outreach";

type Overview = { groups: Group[]; settings: OutreachSettings; sentToday: number };
type Usage = { usd: number; cap: number };

const lines = (v: string) =>
  v
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

export default function OutreachPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [sel, setSel] = useState("");
  const [panel, setPanel] = useState<"" | "settings" | "optouts" | "new" | "suggest">("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api<Overview>("/outreach");
      setData(d);
      setError("");
      return d;
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("g") || "";
    load().then((d) => {
      if (!d) return;
      setSel(id && d.groups.some((g) => g.id === id) ? id : d.groups.find((g) => g.status === "활성")?.id || d.groups[0]?.id || "");
    });
  }, [load]);

  const pick = (id: string) => {
    setSel(id);
    window.history.replaceState(null, "", id ? `/outreach/?g=${id}` : "/outreach/");
  };

  const byStatus = useMemo(() => {
    const m: Record<string, Group[]> = { 활성: [], 추천: [], 보관: [] };
    for (const g of data?.groups || []) m[g.status]?.push(g);
    return m;
  }, [data]);
  const group = data?.groups.find((g) => g.id === sel) || null;

  async function suggest(hint: string) {
    setBusy("suggest");
    setMsg("");
    try {
      const r = await api<{ created: Group[]; usage: Usage }>("/outreach/suggest", { method: "POST", body: { hint } });
      setMsg(
        `Claude가 묶음 ${r.created.length}개를 추천했습니다. 왼쪽 "추천"에서 검토하고 "사용"을 누르세요. (이번 달 AI 사용 $${r.usage.usd.toFixed(2)} / $${r.usage.cap})`,
      );
      setPanel("");
      await load();
      if (r.created[0]) pick(r.created[0].id);
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <div className="head">
        <div>
          <h1>홍보 대상</h1>
          <p className="muted">닷메이트가 필요할 만한 사람들의 묶음과, 그들이 모이는 곳. 한 곳씩 맞춤 제안을 써서 직접 보냅니다.</p>
        </div>
        <div className="row">
          <button className={`btn ghost${panel === "settings" ? " on" : ""}`} onClick={() => setPanel(panel === "settings" ? "" : "settings")}>
            보내는 사람·검색 키
          </button>
          <button className="btn ghost" onClick={() => setPanel(panel === "optouts" ? "" : "optouts")}>
            수신거부 명단
          </button>
          <button className="btn ghost" onClick={() => setPanel(panel === "new" ? "" : "new")}>
            + 새 묶음
          </button>
          <button className="btn" disabled={busy === "suggest"} onClick={() => setPanel(panel === "suggest" ? "" : "suggest")}>
            {busy === "suggest" ? "Claude가 고르는 중..." : "Claude에게 추천받기"}
          </button>
        </div>
      </div>
      {error && <p className="notice">{error}</p>}
      {msg && (
        <p className="notice ok" style={{ marginBottom: 12 }}>
          {msg}
        </p>
      )}
      {panel === "settings" && data && <SettingsPanel settings={data.settings} onSaved={() => (load(), setPanel(""))} />}
      {panel === "optouts" && <OptoutPanel />}
      {panel === "new" && (
        <GroupForm
          onSaved={async (g) => {
            setPanel("");
            await load();
            pick(g.id);
          }}
          onCancel={() => setPanel("")}
        />
      )}
      {panel === "suggest" && <SuggestPanel busy={busy === "suggest"} onRun={suggest} />}

      {data && !data.groups.length && (
        <div className="card empty">아직 묶음이 없습니다. "Claude에게 추천받기"를 누르거나 "새 묶음"으로 병원, 약국, 유튜버 같은 묶음을 만드세요.</div>
      )}

      {data && data.groups.length > 0 && (
        <div className="ot-layout">
          <aside className="card ot-groups">
            <p className="small muted">
              오늘 보낸 메일 {data.sentToday} / 하루 한도 {data.settings.dailyCap}
            </p>
            {(["활성", "추천", "보관"] as const).map((st) =>
              byStatus[st].length ? (
                <div key={st}>
                  <h3 className="ot-h3">
                    {st === "추천" ? "추천 (검토 필요)" : st} {byStatus[st].length}
                  </h3>
                  <ul className="lead-list ot-list">
                    {byStatus[st].map((g) => (
                      <li key={g.id}>
                        <button aria-current={g.id === sel} onClick={() => pick(g.id)}>
                          <strong>{g.name}</strong>
                          <span className="small muted">
                            {g.industry} · 장소 {g.counts?.total ?? 0} · 연락 {g.counts?.contacted ?? 0} · 회신 {g.counts?.replied ?? 0}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
          </aside>
          <div>
            {group ? (
              <GroupDetail key={group.id} group={group} settings={data.settings} onChange={load} onGone={() => (pick(""), load())} />
            ) : (
              <div className="card empty">왼쪽에서 묶음을 고르세요.</div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ---------- 묶음 추천 ----------
function SuggestPanel({ busy, onRun }: { busy: boolean; onRun: (hint: string) => void }) {
  const [hint, setHint] = useState("");
  return (
    <section className="card form" style={{ marginBottom: 16 }}>
      <h2>Claude에게 묶음 추천받기</h2>
      <p className="small muted">비워 두면 닷메이트에 맞는 묶음 6개를 고릅니다. 원하는 방향이 있으면 적어 주세요. 한 번에 약 $0.05~0.1 듭니다.</p>
      <input placeholder="예: 병원·약국·성형외과처럼 원장이 결정하는 곳 / 구독자 10만 이상 유튜버" value={hint} onChange={(e) => setHint(e.target.value)} />
      <div className="row">
        <button className="btn" disabled={busy} onClick={() => onRun(hint)}>
          {busy ? "추천받는 중... (30초 정도)" : "추천받기"}
        </button>
      </div>
    </section>
  );
}

// ---------- 묶음 만들기·고치기 ----------
function GroupForm({ group, onSaved, onCancel }: { group?: Group; onSaved: (g: Group) => void; onCancel: () => void }) {
  const [f, setF] = useState({
    name: group?.name || "",
    industry: group?.industry || "기타",
    tags: (group?.tags || []).join(", "),
    audience: group?.audience || "",
    description: group?.description || "",
    whyFit: group?.whyFit || "",
    pitch: group?.pitch || "",
    keywords: (group?.keywords || []).join(", "),
    sources: group?.sources || (["youtube"] as SourceKind[]),
    landing: group?.landing || "",
    introTitle: group?.introTitle || "",
    introSubtitle: group?.introSubtitle || "",
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const body = { ...f, tags: lines(f.tags), keywords: lines(f.keywords), status: group?.status || "활성" };
      const g = await api<Group>(group ? `/outreach/groups/${group.id}` : "/outreach/groups", { method: group ? "PUT" : "POST", body });
      onSaved(g);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form" style={{ marginBottom: 16 }} onSubmit={save}>
      <h2>{group ? "묶음 고치기" : "새 묶음"}</h2>
      {err && <p className="notice">{err}</p>}
      <div className="form-2">
        <label>
          <span className="small muted">이름</span>
          <input required value={f.name} onChange={set("name")} placeholder="예: 상담 예약이 많은 강남 성형외과" />
        </label>
        <label>
          <span className="small muted">산업 (타겟 기업으로 옮길 때 씀)</span>
          <select value={f.industry} onChange={set("industry")}>
            {INDUSTRIES.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <span className="small muted">상황</span>
        <textarea rows={2} value={f.description} onChange={set("description")} />
      </label>
      <div className="form-2">
        <label>
          <span className="small muted">닷메이트가 맞는 이유</span>
          <textarea rows={2} value={f.whyFit} onChange={set("whyFit")} />
        </label>
        <label>
          <span className="small muted">제안 포인트 (무엇을 만들어 줄지)</span>
          <textarea rows={2} value={f.pitch} onChange={set("pitch")} />
        </label>
      </div>
      <div className="form-2">
        <label>
          <span className="small muted">찾는 말 (쉼표로 구분)</span>
          <input value={f.keywords} onChange={set("keywords")} placeholder="성형외과 상담, 피부과 원장, 쌍꺼풀 후기" />
        </label>
        <label>
          <span className="small muted">태그</span>
          <input value={f.tags} onChange={set("tags")} placeholder="의료, 예약, 원장 결정" />
        </label>
      </div>
      <div className="form-2">
        <label>
          <span className="small muted">결정하는 사람</span>
          <input value={f.audience} onChange={set("audience")} placeholder="원장 본인, 마케팅 실장" />
        </label>
        <label>
          <span className="small muted">메일에 붙일 업종 안내 페이지</span>
          <select value={f.landing} onChange={set("landing")}>
            <option value="">붙이지 않음</option>
            {Object.entries(LANDINGS).map(([k, v]) => (
              <option key={k} value={k}>
                {v} (dotmate.co.kr/industry/{k}/)
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-2">
        <label>
          <span className="small muted">회사소개서 표지 제목 (이 묶음에 보내는 회사소개서)</span>
          <input value={f.introTitle} onChange={set("introTitle")} placeholder="낡은 시스템을 AI 시스템으로" />
        </label>
        <label>
          <span className="small muted">표지 부제</span>
          <input value={f.introSubtitle} onChange={set("introSubtitle")} placeholder="예: 굿즈 쇼핑몰과 멤버십, 채널 운영자가 직접 결정하는 개발 파트너" />
        </label>
      </div>
      <fieldset className="row" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="small muted">찾을 곳</legend>
        {(Object.keys(SOURCE_KINDS) as SourceKind[]).map((k) => (
          <label key={k} className="check">
            <input
              type="checkbox"
              checked={f.sources.includes(k)}
              onChange={(e) => setF({ ...f, sources: e.target.checked ? [...f.sources, k] : f.sources.filter((x) => x !== k) })}
            />
            {SOURCE_KINDS[k]}
          </label>
        ))}
      </fieldset>
      <div className="row">
        <button className="btn" disabled={busy}>
          저장
        </button>
        <button type="button" className="btn ghost" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  );
}

// ---------- 보내는 사람·검색 키 ----------
function SettingsPanel({ settings, onSaved }: { settings: OutreachSettings; onSaved: () => void }) {
  const [s, setS] = useState(settings.sender);
  const [cap, setCap] = useState(settings.dailyCap);
  const [key, setKey] = useState("");
  const [dataKey, setDataKey] = useState("");
  const [kakaoKey, setKakaoKey] = useState("");
  const [err, setErr] = useState("");
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      await api("/outreach/settings", {
        method: "PUT",
        body: {
          sender: s,
          dailyCap: cap,
          ...(key ? { googleKey: key.trim() } : {}),
          ...(dataKey ? { dataKey: dataKey.trim() } : {}),
          ...(kakaoKey ? { kakaoKey: kakaoKey.trim() } : {}),
        },
      });
      onSaved();
    } catch (e) {
      setErr(errorText(e));
    }
  }
  const f = (k: keyof typeof s, label: string) => (
    <label>
      <span className="small muted">{label}</span>
      <input value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} />
    </label>
  );
  return (
    <form className="card form" style={{ marginBottom: 16 }} onSubmit={save}>
      <h2>보내는 사람</h2>
      <p className="small muted">모든 제안 메일 끝에 자동으로 붙습니다(정보통신망법상 전송자 명칭·주소·연락처).</p>
      {err && <p className="notice">{err}</p>}
      <div className="form-2">
        {f("company", "회사명")}
        {f("name", "이름")}
        {f("title", "직함")}
        {f("phone", "전화")}
        {f("email", "회신받을 메일")}
        {f("site", "홈페이지")}
      </div>
      {f("address", "주소")}
      <label style={{ maxWidth: 240 }}>
        <span className="small muted">하루 발송 한도 (스팸 신고·평판 보호용)</span>
        <input type="number" min={1} max={200} value={cap} onChange={(e) => setCap(Number(e.target.value))} />
      </label>
      <h2 style={{ marginTop: 8 }}>검색 키 (Google API 키)</h2>
      <p className="small muted">
        유튜브 채널 검색(YouTube Data API v3)과 사이트 속도 진단(PageSpeed Insights API)에 씁니다. 없으면 유튜브는 Claude 웹 검색으로 찾습니다. Google Cloud
        콘솔 → API 및 서비스 → 두 API "사용 설정" → 사용자 인증 정보 → API 키 만들기. 무료 한도는 하루 유튜브 검색 약 100회입니다.
      </p>
      <p className="small">지금 키: {settings.googleKey || "없음"}</p>
      <input placeholder="새 키를 붙여 넣으면 바뀝니다 (AIza...)" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" />
      <h2 style={{ marginTop: 8 }}>공공데이터포털 인증키</h2>
      <p className="small muted">
        &quot;병의원 명단(심평원)&quot;에 씁니다. 서버에 이미 있는 공공데이터포털 키(타겟 DB에서 쓰는 키)를 그대로 쓰니, 그 키를 발급받은 계정으로
        data.go.kr에서 &quot;건강보험심사평가원_병원정보서비스&quot;를 활용신청(자동 승인)만 하면 됩니다. 다른 키를 쓰려면 일반 인증키(Decoding)를 붙여
        넣으세요. 승인 뒤 실제로 쓰이기까지 1~2시간 걸릴 수 있습니다.
      </p>
      <p className="small">지금 키: {settings.dataKey || "없음"}</p>
      <input placeholder="새 키를 붙여 넣으면 바뀝니다" value={dataKey} onChange={(e) => setDataKey(e.target.value)} autoComplete="off" />
      <h2 style={{ marginTop: 8 }}>카카오 REST API 키</h2>
      <p className="small muted">
        &quot;카카오맵 지역 검색&quot;에 씁니다. developers.kakao.com → 내 애플리케이션 → 앱 만들기 → 앱 키의 &quot;REST API 키&quot;. 앱 설정에서
        카카오맵(로컬) 사용을 켜야 합니다. 무료 한도는 하루 10만 건입니다.
      </p>
      <p className="small">지금 키: {settings.kakaoKey || "없음"}</p>
      <input placeholder="새 키를 붙여 넣으면 바뀝니다" value={kakaoKey} onChange={(e) => setKakaoKey(e.target.value)} autoComplete="off" />
      <div className="row">
        <button className="btn">저장</button>
        {settings.googleKey && (
          <button
            type="button"
            className="btn danger"
            onClick={async () => {
              await api("/outreach/settings", { method: "PUT", body: { sender: s, dailyCap: cap, googleKey: "" } }).catch(() => {});
              onSaved();
            }}
          >
            키 지우기
          </button>
        )}
      </div>
    </form>
  );
}

// ---------- 수신거부 명단 ----------
function OptoutPanel() {
  const [items, setItems] = useState<{ email: string; via: string; at: string; placeName?: string }[] | null>(null);
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  const load = () =>
    api<{ items: typeof items }>("/outreach/optouts").then(
      (r) => setItems(r.items || []),
      (e) => setErr(errorText(e)),
    );
  useEffect(() => {
    load();
  }, []);
  return (
    <section className="card form" style={{ marginBottom: 16 }}>
      <h2>수신거부 명단</h2>
      <p className="small muted">여기 있는 주소로는 초안을 쓰거나 발송 기록을 남길 수 없습니다. 메일로 "수신거부" 회신을 받으면 여기에 넣어 주세요.</p>
      {err && <p className="notice">{err}</p>}
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api("/outreach/optouts", { method: "POST", body: { email } });
            setEmail("");
            load();
          } catch (e) {
            setErr(errorText(e));
          }
        }}
      >
        <input type="email" required placeholder="수신거부한 메일 주소" value={email} onChange={(e) => setEmail(e.target.value)} style={{ maxWidth: 320 }} />
        <button className="btn small">추가</button>
      </form>
      {items && !items.length && <p className="small muted">아직 없습니다.</p>}
      {items && items.length > 0 && (
        <ul className="ot-plain">
          {items.map((x) => (
            <li key={x.email} className="spread">
              <span>
                {x.email}{" "}
                <span className="small muted">
                  · {x.via} · {fmtDate(x.at)}
                  {x.placeName ? ` · ${x.placeName}` : ""}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------- 묶음 상세 ----------
function GroupDetail({ group, settings, onChange, onGone }: { group: Group; settings: OutreachSettings; onChange: () => void; onGone: () => void }) {
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [edit, setEdit] = useState(false);
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [kind, setKind] = useState<SourceKind>(group.sources[0] || "youtube");
  const [query, setQuery] = useState("");
  const [minSubs, setMinSubs] = useState(1000);
  const [opt, setOpt] = useState({ sido: "110000", clCd: "31", subject: "", area: "", minYears: 0, max: 100, regions: "", category: "" });
  const setO = (k: keyof typeof opt) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setOpt({ ...opt, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState("");

  const load = useCallback(async () => {
    const r = await api<{ places: Place[] }>(`/outreach/groups/${group.id}`);
    setPlaces(r.places);
  }, [group.id]);
  useEffect(() => {
    load().catch((e) => setMsg(errorText(e)));
  }, [load]);

  async function setStatus(status: string) {
    await api(`/outreach/groups/${group.id}`, { method: "PUT", body: { ...group, status } });
    onChange();
  }
  async function remove() {
    if (!confirm(`"${group.name}" 묶음과 모은 장소 ${places?.length || 0}곳을 지울까요? 되돌릴 수 없습니다.`)) return;
    await api(`/outreach/groups/${group.id}`, { method: "DELETE" });
    onGone();
  }
  async function find() {
    setBusy("find");
    setMsg("");
    try {
      const r = await api<{ added: number; skipped: number; via: string; notes?: string }>(`/outreach/groups/${group.id}/find`, {
        method: "POST",
        body: { kind, query, minSubs, ...opt },
      });
      setMsg(
        `${r.via}로 ${r.added}곳을 새로 찾았습니다.${r.skipped ? ` (이미 있거나 조건에 안 맞는 ${r.skipped}곳 제외)` : ""}${r.notes ? ` ${r.notes}` : ""}`,
      );
      await load();
      onChange();
    } catch (e) {
      setMsg(errorText(e));
    } finally {
      setBusy("");
    }
  }

  const shown = (places || []).filter((p) => filter === "all" || OPEN_STATUS.includes(p.status));
  const ytNoKey = kind === "youtube" && !settings.googleKey;

  return (
    <section className="card ot-detail">
      {edit ? (
        <GroupForm group={group} onSaved={() => (setEdit(false), onChange())} onCancel={() => setEdit(false)} />
      ) : (
        <>
          <div className="spread" style={{ alignItems: "flex-start" }}>
            <div>
              <h2 style={{ fontSize: 20, marginBottom: 8 }}>{group.name}</h2>
              <p className="row" style={{ gap: 6 }}>
                <span className="badge A">{group.industry}</span>
                {group.tags.map((t) => (
                  <span key={t} className="badge">
                    {t}
                  </span>
                ))}
              </p>
            </div>
            <div className="row">
              {group.status === "추천" && (
                <button className="btn small" onClick={() => setStatus("활성")}>
                  사용
                </button>
              )}
              {group.status === "보관" && (
                <button className="btn small ghost" onClick={() => setStatus("활성")}>
                  다시 사용
                </button>
              )}
              <button className="btn small ghost" onClick={() => setEdit(true)}>
                고치기
              </button>
              {group.status !== "보관" && (
                <button className="btn small ghost" onClick={() => setStatus("보관")}>
                  보관
                </button>
              )}
              <button className="btn small danger" onClick={remove}>
                삭제
              </button>
            </div>
          </div>
          {group.description && <p style={{ marginTop: 12 }}>{group.description}</p>}
          <dl className="kv small" style={{ marginTop: 10 }}>
            {group.audience && (
              <>
                <dt>결정하는 사람</dt>
                <dd>{group.audience}</dd>
              </>
            )}
            {group.whyFit && (
              <>
                <dt>닷메이트가 맞는 이유</dt>
                <dd>{group.whyFit}</dd>
              </>
            )}
            {group.pitch && (
              <>
                <dt>제안 포인트</dt>
                <dd>{group.pitch}</dd>
              </>
            )}
            {group.landing && LANDINGS[group.landing] && (
              <>
                <dt>업종 안내 페이지</dt>
                <dd>
                  <a href={`https://dotmate.co.kr/industry/${group.landing}/`} target="_blank" rel="noreferrer">
                    {LANDINGS[group.landing]}
                  </a>
                </dd>
              </>
            )}
            {group.keywords.length > 0 && (
              <>
                <dt>찾는 말</dt>
                <dd>{group.keywords.join(", ")}</dd>
              </>
            )}
          </dl>
          <p className="small muted" style={{ marginTop: 8 }}>
            연락 {group.counts?.contacted ?? 0} · 회신 {group.counts?.replied ?? 0}
          </p>
        </>
      )}

      <hr className="ot-hr" />
      <div className="spread">
        <h2 style={{ margin: 0 }}>모이는 곳 {places?.length ?? ""}</h2>
        <div className="tabs" role="tablist" style={{ margin: 0 }}>
          <button role="tab" aria-selected={filter === "open"} onClick={() => setFilter("open")}>
            진행 중
          </button>
          <button role="tab" aria-selected={filter === "all"} onClick={() => setFilter("all")}>
            전체
          </button>
        </div>
      </div>
      <div className="row ot-find">
        <select value={kind} onChange={(e) => setKind(e.target.value as SourceKind)} aria-label="찾을 곳">
          {(Object.keys(SOURCE_KINDS) as SourceKind[]).map((k) => (
            <option key={k} value={k}>
              {SOURCE_KINDS[k]}
              {group.sources.includes(k) ? " (추천)" : ""}
            </option>
          ))}
        </select>
        {kind === "hira" ? (
          <>
            <select value={opt.sido} onChange={setO("sido")} aria-label="시도">
              {SIDO.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <select value={opt.clCd} onChange={setO("clCd")} aria-label="종별">
              {HOSP_CLASS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <select value={opt.subject} onChange={setO("subject")} aria-label="진료과목">
              {HOSP_SUBJECT.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <input
              placeholder="시군구 (예: 강남구, 서초구, 분당구) 비우면 시도 전체"
              value={opt.area}
              onChange={setO("area")}
              style={{ flex: 1, minWidth: 200 }}
            />
            <label className="check">
              개원
              <input type="number" min={0} max={50} value={opt.minYears} onChange={setO("minYears")} style={{ width: 56 }} />년 이상
            </label>
          </>
        ) : kind === "kakao" ? (
          <>
            <input
              placeholder={`업종 검색어 (비우면: ${group.keywords[0] || "없음"})`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ width: 200 }}
            />
            <input
              placeholder="지역 여러 개를 쉼표로 (예: 강남구, 서초구, 분당구, 일산동구)"
              value={opt.regions}
              onChange={setO("regions")}
              style={{ flex: 1, minWidth: 220 }}
            />
            <select value={opt.category} onChange={setO("category")} aria-label="업종 제한">
              {KAKAO_CATEGORY.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </>
        ) : kind === "list" ? null : (
          <input
            placeholder={`검색어 (비우면 찾는 말: ${group.keywords.slice(0, 3).join(", ") || "없음"})`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: 1, minWidth: 200 }}
          />
        )}
        {(kind === "hira" || kind === "kakao") && (
          <label className="check" title="한 번에 가져올 최대 개수">
            최대
            <input type="number" min={1} max={300} value={opt.max} onChange={setO("max")} style={{ width: 64 }} />곳
          </label>
        )}
        {kind === "youtube" && !ytNoKey && (
          <label className="check" title="이보다 구독자가 적은 채널은 건너뜁니다">
            구독자
            <input type="number" min={0} step={1000} value={minSubs} onChange={(e) => setMinSubs(Number(e.target.value))} style={{ width: 90 }} />명 이상
          </label>
        )}
        {kind !== "list" && (
          <button className="btn" disabled={!!busy} onClick={find}>
            {busy === "find" ? "찾는 중... (최대 2분)" : "모이는 곳 찾기"}
          </button>
        )}
        <button className="btn ghost" onClick={() => setAdding(!adding)}>
          직접 추가
        </button>
      </div>
      <p className="small muted">
        {ytNoKey
          ? "검색 키가 없어 유튜브도 Claude 웹 검색으로 찾습니다(구독자 수는 부정확할 수 있음). 키를 넣으면 YouTube 검색으로 정확한 구독자 수와 채널 소개의 비즈니스 메일까지 가져옵니다."
          : kind === "youtube"
            ? "YouTube 검색으로 채널을 찾고, 채널 소개에 공개된 비즈니스 메일을 함께 가져옵니다."
            : kind === "hira"
              ? settings.dataKey
                ? "건강보험심사평가원 병원정보서비스 명단에서 바로 가져옵니다(무료). 개원일·의사 수·대표번호가 함께 옵니다. 메일은 없으니 홈페이지 문의 폼이나 전화로 연락하세요."
                : '공공데이터포털 인증키가 필요합니다. 위 "보내는 사람·검색 키"에서 넣어 주세요.'
              : kind === "kakao"
                ? settings.kakaoKey
                  ? "카카오맵에서 지역마다 최대 45곳씩 가져옵니다(무료). 지역을 잘게 나눌수록 많이 모입니다. 이름·전화·주소·카카오맵 링크가 옵니다."
                  : '카카오 REST API 키가 필요합니다. 위 "보내는 사람·검색 키"에서 넣어 주세요.'
                : kind === "list"
                  ? "정부지원사업 선정 공고, 박람회 참가사, 협회 회원사, 통신판매사업자 명단처럼 이미 있는 명단을 한꺼번에 넣습니다."
                  : "Claude가 웹 검색으로 찾습니다(1회 약 $0.2~0.4, 1분 안팎). 공개된 업무용 연락처만, 출처와 함께 모읍니다."}
      </p>
      {msg && <p className="notice ok">{msg}</p>}
      {kind === "list" && <OutreachImport group={group} onDone={(m) => (setMsg(m), load(), onChange())} />}
      {adding && <PlaceForm groupId={group.id} onSaved={() => (setAdding(false), load(), onChange())} onCancel={() => setAdding(false)} />}

      {places && !shown.length && (
        <p className="empty">{places.length ? '진행 중인 곳이 없습니다. "전체"를 눌러 보세요.' : '아직 모은 곳이 없습니다. "모이는 곳 찾기"를 눌러 보세요.'}</p>
      )}
      <div className="ot-places">
        {shown.map((p) => (
          <PlaceCard
            key={p.id}
            place={p}
            group={group}
            open={open === p.id}
            onToggle={() => setOpen(open === p.id ? "" : p.id)}
            onChange={(np) => (np ? setPlaces((ps) => ps?.map((x) => (x.id === np.id ? np : x)) || null) : load(), onChange())}
          />
        ))}
      </div>
    </section>
  );
}

function PlaceForm({ groupId, onSaved, onCancel }: { groupId: string; onSaved: () => void; onCancel: () => void }) {
  const [f, setF] = useState({ name: "", kind: "youtube" as SourceKind, url: "", website: "", email: "", phone: "", evidence: "" });
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="form ot-add"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api(`/outreach/groups/${groupId}/places`, { method: "POST", body: f });
          onSaved();
        } catch (e) {
          setErr(errorText(e));
        }
      }}
    >
      {err && <p className="notice">{err}</p>}
      <div className="form-2">
        <input required placeholder="이름 (채널·업체명)" value={f.name} onChange={set("name")} />
        <select value={f.kind} onChange={set("kind")}>
          {(Object.keys(SOURCE_KINDS) as SourceKind[]).map((k) => (
            <option key={k} value={k}>
              {SOURCE_KINDS[k]}
            </option>
          ))}
        </select>
        <input placeholder="채널·출처 주소" value={f.url} onChange={set("url")} />
        <input placeholder="홈페이지" value={f.website} onChange={set("website")} />
        <input type="email" placeholder="공개된 업무용 메일" value={f.email} onChange={set("email")} />
        <input placeholder="대표번호" value={f.phone} onChange={set("phone")} />
      </div>
      <input placeholder="제안 근거 (예: 예약을 전화로만 받음)" value={f.evidence} onChange={set("evidence")} />
      <div className="row">
        <button className="btn small">추가</button>
        <button type="button" className="btn small ghost" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  );
}

// ---------- 모이는 곳 카드 + 제안 메일 ----------
function PlaceCard({
  place: p,
  group,
  open,
  onToggle,
  onChange,
}: {
  place: Place;
  group: Group;
  open: boolean;
  onToggle: () => void;
  onChange: (p?: Place) => void;
}) {
  const [err, setErr] = useState("");
  async function patch(body: Partial<Place>) {
    setErr("");
    try {
      onChange(await api<Place>(`/outreach/places/${group.id}/${p.id}`, { method: "PUT", body }));
    } catch (e) {
      setErr(errorText(e));
    }
  }
  const out = p.status === "수신거부" || p.status === "제외";
  return (
    <article className={`ot-place${out ? " dim" : ""}`}>
      <div className="spread" style={{ alignItems: "flex-start" }}>
        <div style={{ minWidth: 0 }}>
          <p className="row" style={{ gap: 6 }}>
            <span className={`badge${p.kind === "youtube" ? " A" : ""}`}>{SOURCE_SHORT[p.kind]}</span>
            {p.url ? (
              <a href={p.url} target="_blank" rel="noreferrer" className="ot-name">
                {p.name}
              </a>
            ) : (
              <strong className="ot-name">{p.name}</strong>
            )}
            {p.subscribers ? <span className="small muted">구독자 {fmtNum(p.subscribers)}명</span> : null}
            {p.via && <span className="badge">{p.via}</span>}
            {p.companyId && (
              <Link className="badge good" href={`/company/?id=${p.companyId}`}>
                타겟 기업
              </Link>
            )}
          </p>
          <p className="small muted" style={{ marginTop: 4 }}>
            {[
              p.query && (["hira", "kakao", "list"].includes(p.kind) ? p.query : `"${p.query}" 검색`),
              p.address,
              p.videos ? `영상 ${p.videos.toLocaleString("ko-KR")}개` : "",
              p.evidence,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="small ot-contacts">
            {p.email ? <span title={p.emailSource ? `출처: ${p.emailSource}` : ""}>✉ {p.email}</span> : <span className="muted">공개 메일 없음</span>}
            {p.phone && <span>☎ {p.phone}</span>}
            {p.website && (
              <a href={p.website} target="_blank" rel="noreferrer">
                홈페이지
              </a>
            )}
            {p.contactForm && (
              <a href={p.contactForm} target="_blank" rel="noreferrer">
                문의 폼
              </a>
            )}
            {p.sentAt && <span className="muted">첫 연락 {fmtDate(p.sentAt)}</span>}
            {(p.reportViews || p.mockViews) && <span className="badge good">링크 열람 {(p.reportViews || 0) + (p.mockViews || 0)}회</span>}
          </p>
        </div>
        <div className="ot-side">
          <select value={p.status} onChange={(e) => patch({ status: e.target.value as Place["status"] })} aria-label="상태">
            {PLACE_STATUS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button className="btn small ghost" onClick={onToggle} disabled={p.status === "수신거부"}>
            {open ? "닫기" : p.draft ? "제안 메일 보기" : "제안 메일 쓰기"}
          </button>
        </div>
      </div>
      {err && <p className="notice">{err}</p>}
      {open && <Composer place={p} group={group} onChange={onChange} />}
    </article>
  );
}

type Mail = { subject: string; body: string };

function Composer({ place: p, group, onChange }: { place: Place; group: Group; onChange: (p?: Place) => void }) {
  const [report, setReport] = useState<Report | null>(null);
  const [mock, setMock] = useState<{ title: string; concept: string } | null>(null);
  const [to, setTo] = useState(p.email || "");
  const [subject, setSubject] = useState(p.draft?.subject || "");
  const [body, setBody] = useState(p.draft?.body || "");
  const [mail, setMail] = useState<Mail | null>(null);
  const [withReport, setWithReport] = useState(p.draft?.withReport ?? !!p.hasReport);
  const [withMock, setWithMock] = useState(p.draft?.withMock ?? !!p.hasMock);
  const [withIntro, setWithIntro] = useState(p.draft?.withIntro ?? true);
  const [proposal, setProposal] = useState<ProposalBrief | null>(null);
  const [withProposal, setWithProposal] = useState(true);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState("");
  const base = `/outreach/places/${group.id}/${p.id}`;

  useEffect(() => {
    api<{ report: Report | null; mock: { title: string; concept: string } | null; proposal: ProposalBrief | null }>(base).then(
      (r) => {
        setReport(r.report);
        setMock(r.mock);
        setProposal(r.proposal);
        // 맞춤 제안서가 있으면 회사소개서 대신 제안서를 보내는 것이 기본입니다.
        if (r.proposal && !p.draft) setWithIntro(false);
      },
      () => {},
    );
    if (p.draft)
      api<{ mail: Mail }>(`${base}/compose`, { method: "POST", body: {} }).then(
        (r) => setMail(r.mail),
        () => {},
      );
  }, [base, p.draft]);

  async function run<T>(name: string, fn: () => Promise<T>) {
    setBusy(name);
    setErr("");
    try {
      return await fn();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy("");
    }
  }

  const makeReport = () =>
    run("report", async () => {
      const r = await api<{ report: Report }>(`${base}/report`, { method: "POST", body: {} });
      setReport(r.report);
      setWithReport(true);
      onChange({ ...p, hasReport: true, reportSummary: r.report.summary });
    });
  const makeMock = () =>
    run("mock", async () => {
      const r = await api<{ mock: { title: string; concept: string } }>(`${base}/mock`, { method: "POST", body: {} });
      setMock(r.mock);
      setWithMock(true);
      onChange({ ...p, hasMock: true });
    });
  const draft = () =>
    run("draft", async () => {
      const r = await api<{ place: Place; mail: Mail }>(`${base}/draft`, { method: "POST", body: { withReport, withMock, withIntro, withProposal } });
      setSubject(r.place.draft?.subject || "");
      setBody(r.place.draft?.body || "");
      setMail(r.mail);
      onChange(r.place);
    });
  const saveDraft = () =>
    run("save", async () => {
      const np = await api<Place>(base, { method: "PUT", body: { draft: { subject, body }, ...(to !== (p.email || "") ? { email: to } : {}) } });
      const r = await api<{ mail: Mail }>(`${base}/compose`, { method: "POST", body: {} });
      setMail(r.mail);
      onChange(np);
    });
  const markSent = () =>
    run("sent", async () => {
      if (!mail) return;
      const r = await api<{ place: Place; sentToday: number }>(`${base}/sent`, { method: "POST", body: { to, subject: mail.subject } });
      onChange(r.place);
      setNote(`보낸 것으로 기록하고 타겟 기업·영업 건에 남겼습니다. 오늘 ${r.sentToday}통째입니다.`);
    });
  const logContact = (type: string) =>
    run("log", async () => {
      const text = prompt(`${type} 기록 (선택)`) ?? null;
      if (text === null) return;
      const r = await api<{ place: Place }>(`${base}/log`, { method: "POST", body: { type, body: text } });
      onChange(r.place);
    });
  const promote = () =>
    run("promote", async () => {
      const r = await api<{ place: Place; companyId: string }>(`${base}/promote`, { method: "POST", body: {} });
      onChange(r.place);
      setNote("타겟 기업에 등록했습니다.");
    });
  const remove = () =>
    run("remove", async () => {
      if (!confirm(`"${p.name}"을 목록에서 지울까요?`)) return;
      await api(base, { method: "DELETE" });
      onChange();
    });
  const copy = async (what: string, text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(what);
    setTimeout(() => setCopied(""), 1500);
  };

  const dirty = subject !== (p.draft?.subject || "") || body !== (p.draft?.body || "");
  const mailto = mail ? `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}` : "";
  const gmail = mail
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}`
    : "";
  const site = p.website || (p.kind !== "youtube" ? p.url : "");
  const night = isNight();

  return (
    <div className="ot-composer">
      {err && <p className="notice">{err}</p>}
      {note && <p className="notice ok">{note}</p>}

      <div className="grid grid-2">
        <div className="ot-box">
          <h3 className="ot-h3">무료 진단 리포트</h3>
          {report ? (
            <>
              <p className="small">{report.summary}</p>
              <p className="row small" style={{ marginTop: 6 }}>
                <a className="btn small ghost" href={`/r/?c=${p.code}&preview=1`} target="_blank" rel="noreferrer">
                  리포트 보기
                </a>
                <button className="btn small ghost" disabled={!!busy} onClick={makeReport}>
                  {busy === "report" ? "다시 재는 중..." : "다시 재기"}
                </button>
              </p>
            </>
          ) : (
            <>
              <p className="small muted">
                {site ? "속도·모바일·검색 점수와 기본 점검을 리포트 링크로 만듭니다(무료, 30초~1분)." : "홈페이지 주소가 있어야 만들 수 있습니다."}
              </p>
              <button className="btn small ghost" style={{ marginTop: 6 }} disabled={!site || !!busy} onClick={makeReport}>
                {busy === "report" ? "진단하는 중..." : "리포트 만들기"}
              </button>
            </>
          )}
        </div>
        <div className="ot-box">
          <h3 className="ot-h3">메인 화면 시안</h3>
          {mock ? (
            <>
              <p className="small">{mock.concept}</p>
              <p className="row small" style={{ marginTop: 6 }}>
                <a className="btn small ghost" href={`/m/?c=${p.code}&preview=1`} target="_blank" rel="noreferrer">
                  시안 보기
                </a>
                <button className="btn small ghost" disabled={!!busy} onClick={makeMock}>
                  {busy === "mock" ? "다시 만드는 중..." : "다시 만들기"}
                </button>
              </p>
            </>
          ) : (
            <>
              <p className="small muted">이 곳 이름을 넣은 메인 화면 한 장을 Claude가 만듭니다(약 $0.1, 1분). 보내기 전에 꼭 열어 보세요.</p>
              <button className="btn small ghost" style={{ marginTop: 6 }} disabled={!!busy} onClick={makeMock}>
                {busy === "mock" ? "만드는 중... (최대 1분)" : "시안 만들기"}
              </button>
            </>
          )}
        </div>
      </div>

      {proposal && (
        <p className="small" style={{ marginTop: 12, marginBottom: 0 }}>
          <label className="check" style={{ display: "inline-flex" }}>
            <input type="checkbox" checked={withProposal} onChange={(e) => setWithProposal(e.target.checked)} />
            <span>
              맞춤 제안서 <Link href={`/proposal/?id=${proposal.id}`}>&quot;{proposal.title}&quot;</Link> 기준으로 쓰기
            </span>
          </label>{" "}
          <span className="muted">
            {proposal.code
              ? "메일 본문을 제안서 내용에 맞춰 쓰고, 제안서 링크를 넣습니다."
              : "제안서 발송 링크가 아직 없어 내용만 반영합니다. 링크까지 넣으려면 제안서 화면에서 '발송 링크 만들기'를 누른 뒤 초안을 다시 쓰세요."}
          </span>
        </p>
      )}
      <div className="row" style={{ marginTop: 12 }}>
        <label className="check" title="받는 곳 전용 회사소개서 링크를 만들어 넣습니다. 넣으면 이 곳이 타겟 기업과 영업 건(발굴)으로 먼저 등록됩니다.">
          <input type="checkbox" checked={withIntro} onChange={(e) => setWithIntro(e.target.checked)} />
          회사소개서 링크 넣기
        </label>
        <label className="check">
          <input type="checkbox" checked={withReport} disabled={!report} onChange={(e) => setWithReport(e.target.checked)} />
          리포트 링크 넣기
        </label>
        <label className="check">
          <input type="checkbox" checked={withMock} disabled={!mock} onChange={(e) => setWithMock(e.target.checked)} />
          시안 링크 넣기
        </label>
        <button className="btn" disabled={!!busy} onClick={draft}>
          {busy === "draft" ? "Claude가 쓰는 중... (30초 정도)" : p.draft ? "초안 다시 쓰기" : "Claude로 초안 쓰기"}
        </button>
      </div>

      {(p.companyId || p.introCode) && (
        <p className="small muted" style={{ marginTop: 8 }}>
          {p.companyId && (
            <>
              <Link href={`/company/?id=${p.companyId}`}>타겟 기업에서 보기</Link> (거기서 맞춤 제안서를 만들면 메일 초안이 그 제안서를 기준으로 쓰입니다)
            </>
          )}
          {p.introId && (
            <>
              {" · "}
              <Link href={`/proposal/?id=${p.introId}`}>이 곳 전용 회사소개서</Link>
            </>
          )}
        </p>
      )}
      {(p.draft || subject) && (
        <div className="form" style={{ marginTop: 12 }}>
          {p.draft?.observation && <p className="small muted">짚은 점: {p.draft.observation}</p>}
          <label>
            <span className="small muted">받는 사람 (공개된 업무용 메일만)</span>
            <input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="비즈니스 메일" />
          </label>
          {p.emailSource && (
            <p className="small muted">
              메일 출처:{" "}
              <a href={p.emailSource} target="_blank" rel="noreferrer">
                {p.emailSource}
              </a>{" "}
              (보내기 전에 지금도 공개돼 있는지 확인하세요)
            </p>
          )}
          <label>
            <span className="small muted">제목 ("(광고)"는 자동으로 붙습니다)</span>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </label>
          <label>
            <span className="small muted">본문 (링크, 보내는 사람 정보, 수신거부 안내는 자동으로 붙습니다)</span>
            <textarea rows={12} value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          {dirty && (
            <div className="row">
              <button className="btn small" disabled={!!busy} onClick={saveDraft}>
                고친 내용 저장
              </button>
            </div>
          )}
        </div>
      )}

      {mail && !dirty && (
        <div className="ot-final">
          <h3 className="ot-h3">실제로 보낼 메일</h3>
          <p>
            <strong>{mail.subject}</strong>
          </p>
          <pre className="ot-pre">{mail.body}</pre>
          {night && <p className="notice">지금은 밤 9시~아침 8시입니다. 이 시간대 광고 메일은 따로 야간 동의를 받아야 하니 아침에 보내 주세요.</p>}
          <div className="row" style={{ marginTop: 8 }}>
            <a className="btn" href={mailto} aria-disabled={!to}>
              메일 앱으로 열기
            </a>
            <a className="btn ghost" href={gmail} target="_blank" rel="noreferrer">
              Gmail로 열기
            </a>
            <button className="btn ghost" onClick={() => copy("subject", mail.subject)}>
              {copied === "subject" ? "복사됨" : "제목 복사"}
            </button>
            <button className="btn ghost" onClick={() => copy("body", mail.body)}>
              {copied === "body" ? "복사됨" : "본문 복사"}
            </button>
            <button className="btn ghost" disabled={!!busy || !to} onClick={markSent}>
              보냈어요 (기록)
            </button>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            메일은 자동으로 나가지 않습니다. 메일 앱에서 직접 보낸 뒤 "보냈어요"를 눌러 기록하세요. 기록하면 타겟 기업과 영업 건(발굴)에도 자동으로 등록됩니다.
          </p>
        </div>
      )}

      <div className="row ot-more">
        <span className="small muted">메일 대신</span>
        <button className="btn small ghost" disabled={!!busy} onClick={() => logContact("전화")}>
          전화 기록
        </button>
        <button className="btn small ghost" disabled={!!busy} onClick={() => logContact("문의 폼")}>
          문의 폼 기록
        </button>
        <button className="btn small ghost" disabled={!!busy} onClick={() => logContact("DM")}>
          DM 기록
        </button>
        <span style={{ flex: 1 }} />
        {!p.companyId && (
          <button className="btn small ghost" disabled={!!busy} onClick={promote}>
            타겟 기업으로 등록
          </button>
        )}
        <button className="btn small danger" disabled={!!busy} onClick={remove}>
          목록에서 지우기
        </button>
      </div>
      {p.log && p.log.length > 0 && (
        <ul className="ot-plain small">
          {p.log
            .slice()
            .reverse()
            .map((l, i) => (
              <li key={i}>
                {fmtDate(l.at)} · {l.type}
                {l.to ? ` → ${l.to}` : ""}
                {l.subject ? ` "${l.subject}"` : ""}
                {l.body ? ` ${l.body}` : ""}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
