"use client";

// 방송: 매주 금요일 녹화하는 토크 방송을 준비하고 기록합니다.
// 목요일 09:00에 지난 7일 AI 롱폼 유튜브 영상(한국어·영어)을 모아 점수를 매기고, 상위 영상을 요약해 주제 후보 3개와 말하기 대본을 만들어 둡니다.
// 주제를 고르고 대본을 고친 뒤 "녹화 모드"로 프롬프터를 띄워 녹화하고, 올린 뒤에는 방송 기록에 유튜브 링크를 넣어 조회수와 문의 수를 봅니다.
import { useEffect, useMemo, useState } from "react";
import { api, errorText } from "@/lib/api";
import { useData } from "@/lib/useData";

type Summary = { points: string[]; evidence: string; quote: string; quoteAt: string; counter: string; forSmb: string; tokens?: number };
type Video = {
  id: string;
  title: string;
  channel: string;
  publishedAt: string;
  seconds: number;
  lang: string;
  query: string;
  pinned?: boolean;
  thumb: string;
  views: number;
  perDay: number;
  score: number;
  subs: number;
  summary?: Summary;
  picked?: boolean;
};
type Topic = { title: string; altTitle: string; why: string; hook: string; chunks: { head: string; talk: string; ref: string }[]; story: string; dotmate: string; cta: string; shorts: string; thumbnail: string };
type Week = {
  key: string;
  videos: Video[];
  topics: Topic[];
  chosen?: number;
  script?: string;
  episodeId?: string;
  aiCost?: number;
  topicsAt?: string;
  run?: { at: string; by: string; found: number; errors: { source: string; code: string; detail?: string }[] };
};
type Episode = {
  id: string;
  no: number;
  title: string;
  format: "talk" | "project";
  recordDate: string;
  script?: string;
  youtubeUrl?: string;
  videoId?: string;
  views?: number;
  likes?: number;
  comments?: number;
  viewsAt?: string;
  shortsUrls?: string;
  description?: string;
  pinnedComment?: string;
  thumbnailText?: string;
  tags?: string;
  memo?: string;
  refs?: { id: string; title: string; channel: string }[];
  trackUrl: string;
  leads: number;
};
type Idea = { id: string; text: string; kind: string; used: boolean; createdAt: string };
type Settings = { ko: string; en: string; channels: string; minMinutes: number; days: number; topN: number; weekday: number; auto: boolean; geminiKey: string; googleKey: string };
type Data = {
  airDate: string;
  week: Week | null;
  weeks: { sk: string; found: number; topics: number; chosen: string; episodeId?: string }[];
  episodes: Episode[];
  ideas: Idea[];
  settings: Settings;
  formats: Record<string, string>;
};

const TABS = ["브리핑", "대본", "방송 기록", "주제 창고", "설정"] as const;
type Tab = (typeof TABS)[number];
const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const ERR: Record<string, string> = {
  google_key_missing: "Google API 키가 없습니다. 홍보 대상 > \"보내는 사람·검색 키\"에 넣은 키를 같이 씁니다.",
  gemini_key_missing: "요약용 Gemini 키가 없습니다. 설정 탭에서 넣어 주세요.",
  gemini_key_invalid: "Gemini 키가 올바르지 않습니다. 설정 탭에서 AI Studio 키를 넣어 주세요.",
  gemini_disabled: "이 Google 키로는 Gemini API를 쓸 수 없습니다. 설정 탭에 AI Studio에서 받은 Gemini 키를 따로 넣어 주세요.",
  gemini_quota: "Gemini 무료 한도에 걸렸습니다. 1~2분 뒤 다시 요약해 주세요.",
  gemini_video_failed: "이 영상은 요약하지 못했습니다(비공개·연령 제한일 수 있음).",
  gemini_unreachable: "Gemini에 연결하지 못했습니다.",
  gemini_error: "Gemini 요약 중 오류가 났습니다.",
  youtube_quota: "오늘 YouTube 검색 한도를 다 썼습니다. 내일 다시 해 주세요.",
  youtube_key_invalid: "Google API 키에 YouTube Data API가 켜져 있지 않습니다.",
  ai_key_missing: "Claude API 키가 없어 주제 후보를 만들지 못했습니다.",
  ai_budget: "이번 달 AI 예산을 다 써서 주제 후보를 만들지 못했습니다.",
  bad_step: "잘못된 요청입니다.",
};
const msg = (e: unknown) => {
  const code = (e as { code?: string })?.code || "";
  return ERR[code] || errorText(e);
};
const runErr = (e: { source: string; code: string; detail?: string }) => `${e.source}${e.detail ? `(${e.detail})` : ""}: ${ERR[e.code] || e.code}`;
const mmss = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)}시간 ${Math.round((s % 3600) / 60)}분` : `${Math.round(s / 60)}분`);
const num = (n?: number) => (n ? (n >= 10000 ? `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}만` : n.toLocaleString("ko-KR")) : "0");
const fmtDay = (d: string) => {
  const [y, m, dd] = d.split("-").map(Number);
  return `${m}월 ${dd}일(${DAYS[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]})`;
};
const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short" }) : "-");

// "## 제목" 줄로 대본을 덩어리로 나눕니다(녹화 모드용).
function splitScript(text: string) {
  const parts: { head: string; body: string }[] = [];
  for (const line of String(text || "").split("\n")) {
    const m = /^##\s+(.*)$/.exec(line);
    if (m) parts.push({ head: m[1].trim(), body: "" });
    else if (parts.length) parts[parts.length - 1].body += `${line}\n`;
    else if (line.trim()) parts.push({ head: "", body: `${line}\n` });
  }
  return parts.map((p) => ({ ...p, body: p.body.trim() })).filter((p) => p.head || p.body);
}

function Prompter({ script, onClose }: { script: string; onClose: () => void }) {
  const parts = useMemo(() => splitScript(script), [script]);
  const [i, setI] = useState(0);
  const [size, setSize] = useState(44);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        setI((v) => Math.min(parts.length - 1, v + 1));
      }
      if (e.key === "ArrowLeft" || e.key === "PageUp") setI((v) => Math.max(0, v - 1));
      if (e.key === "+" || e.key === "=") setSize((v) => Math.min(96, v + 4));
      if (e.key === "-") setSize((v) => Math.max(24, v - 4));
    };
    window.addEventListener("keydown", onKey);
    document.documentElement.requestFullscreen?.().catch(() => {});
    return () => {
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [parts.length, onClose]);
  const p = parts[i];
  return (
    <div className="prompter" onClick={() => setI((v) => Math.min(parts.length - 1, v + 1))}>
      <div className="prompter-top" onClick={(e) => e.stopPropagation()}>
        <span>
          {i + 1} / {parts.length} · {p?.head}
        </span>
        <span className="row">
          <button className="btn ghost small" onClick={() => setSize((v) => Math.max(24, v - 4))}>
            글씨 작게
          </button>
          <button className="btn ghost small" onClick={() => setSize((v) => Math.min(96, v + 4))}>
            글씨 크게
          </button>
          <button className="btn ghost small" onClick={() => setI((v) => Math.max(0, v - 1))}>
            이전
          </button>
          <button className="btn small" onClick={onClose}>
            닫기 (Esc)
          </button>
        </span>
      </div>
      <div className="prompter-body" style={{ fontSize: size }}>
        {p?.body.split(/\n+/).map((l, k) => (
          <p key={k}>{l}</p>
        ))}
      </div>
      <div className="prompter-foot">화면을 누르거나 → / 스페이스로 다음 덩어리, ← 이전, +/- 글씨 크기</div>
    </div>
  );
}

function VideoRow({ v, onSummary, busy, onPick }: { v: Video; onSummary: () => void; busy: boolean; onPick: (on: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="bc-video">
      <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="bc-thumb">
        {v.thumb && <img src={v.thumb} alt="" loading="lazy" />}
        <span>{mmss(v.seconds)}</span>
      </a>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontWeight: 600 }}>
          <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer">
            {v.title}
          </a>
        </div>
        <div className="small muted">
          {v.lang === "en" ? "🇺🇸 " : v.lang === "ko" ? "🇰🇷 " : ""}
          {v.channel} · 구독 {num(v.subs)} · 조회 {num(v.views)} (하루 {num(v.perDay)}) · {v.publishedAt.slice(5, 10).replace("-", "/")} · 점수 {v.score}
          {v.pinned ? " · 고정 채널" : ""}
        </div>
        {v.summary ? (
          <>
            <button className="linkish small" onClick={() => setOpen(!open)}>
              {open ? "요약 접기" : "요약 보기"}
            </button>
            {open && (
              <div className="small bc-summary">
                <ul>
                  {v.summary.points.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
                {v.summary.evidence && <p>근거: {v.summary.evidence}</p>}
                {v.summary.quote && (
                  <p>
                    인용: &ldquo;{v.summary.quote}&rdquo;{" "}
                    {v.summary.quoteAt && (
                      <a href={`https://www.youtube.com/watch?v=${v.id}&t=${v.summary.quoteAt.split(":").reduce((a, b) => a * 60 + Number(b), 0)}s`} target="_blank" rel="noopener noreferrer">
                        ({v.summary.quoteAt})
                      </a>
                    )}
                  </p>
                )}
                {v.summary.counter && <p>반론 거리: {v.summary.counter}</p>}
                {v.summary.forSmb && <p>중소기업에 의미: {v.summary.forSmb}</p>}
              </div>
            )}
          </>
        ) : (
          <button className="linkish small" disabled={busy} onClick={onSummary}>
            {busy ? "요약 중... (20~40초)" : "이 영상 요약하기"}
          </button>
        )}
      </div>
      <label className="check small" style={{ flexShrink: 0 }}>
        <input type="checkbox" checked={!!v.picked} onChange={(e) => onPick(e.target.checked)} /> 참고 자료
      </label>
    </li>
  );
}

function TopicCard({ t, i, chosen, videos, onChoose, onIdea }: { t: Topic; i: number; chosen: boolean; videos: Video[]; onChoose: () => void; onIdea: () => void }) {
  const [open, setOpen] = useState(chosen);
  const ref = (id: string) => videos.find((v) => v.id === id);
  return (
    <section className={`card bc-topic${chosen ? " on" : ""}`}>
      <div className="spread" style={{ alignItems: "flex-start", gap: 12 }}>
        <div>
          <div className="small muted">후보 {i + 1}</div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>{t.title}</div>
          <div className="small muted">다른 제목: {t.altTitle}</div>
        </div>
        <div className="row" style={{ flexShrink: 0 }}>
          <button className="btn ghost small" onClick={onIdea}>
            창고에 두기
          </button>
          <button className={`btn small${chosen ? "" : " ghost"}`} onClick={onChoose}>
            {chosen ? "이번 주 주제 ✓" : "이걸로 할게요"}
          </button>
        </div>
      </div>
      <p className="small" style={{ margin: "8px 0 0" }}>
        {t.why}
      </p>
      <button className="linkish small" onClick={() => setOpen(!open)}>
        {open ? "구성 접기" : "구성 보기"}
      </button>
      {open && (
        <div className="small bc-summary">
          <p>
            <b>오프닝</b> {t.hook}
          </p>
          {t.chunks.map((c, k) => (
            <p key={k}>
              <b>
                {k + 1}. {c.head}
              </b>{" "}
              {c.talk}
              {ref(c.ref) && <span className="muted"> (근거: {ref(c.ref)!.channel})</span>}
            </p>
          ))}
          <p>
            <b>내 경험에서</b> {t.story}
          </p>
          <p>
            <b>닷메이트 연결</b> {t.dotmate}
          </p>
          <p>
            <b>마무리</b> {t.cta}
          </p>
          <p className="muted">
            쇼츠: {t.shorts} · 썸네일 글씨: {t.thumbnail}
          </p>
        </div>
      )}
    </section>
  );
}

function EpisodeCard({ ep, formats, onSaved, onDeleted }: { ep: Episode; formats: Record<string, string>; onSaved: (e: Episode) => void; onDeleted: () => void }) {
  const [f, setF] = useState(ep);
  const [open, setOpen] = useState(!ep.youtubeUrl);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [prompt, setPrompt] = useState(false);
  useEffect(() => setF(ep), [ep]);
  async function save() {
    setBusy("save");
    setNote("");
    try {
      const r = await api<{ episode: Episode }>(`/broadcast/episodes/${ep.id}`, { method: "PUT", body: f });
      onSaved({ ...r.episode, leads: ep.leads });
      setNote("저장했습니다.");
    } catch (e) {
      setNote(msg(e));
    } finally {
      setBusy("");
    }
  }
  async function draft() {
    setBusy("draft");
    setNote("");
    try {
      const r = await api<{ episode: Episode }>(`/broadcast/episodes/${ep.id}/draft`, { method: "POST", body: {} });
      onSaved({ ...r.episode, leads: ep.leads });
      setNote("설명란·고정 댓글·태그 초안을 넣었습니다. 고친 뒤 저장하세요.");
    } catch (e) {
      setNote(msg(e));
    } finally {
      setBusy("");
    }
  }
  async function remove() {
    if (!confirm(`${ep.no}화 기록을 지울까요? 추적 링크도 함께 사라집니다.`)) return;
    await api(`/broadcast/episodes/${ep.id}`, { method: "DELETE" });
    onDeleted();
  }
  const copy = (t: string) => navigator.clipboard?.writeText(t).then(() => setNote("복사했습니다."));
  return (
    <section className="card">
      {prompt && <Prompter script={f.script || ""} onClose={() => setPrompt(false)} />}
      <div className="spread" style={{ alignItems: "flex-start", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>
            {ep.no}화 {ep.title} <span className="badge">{ep.format === "project" ? "프로젝트" : "토크"}</span>
          </div>
          <div className="small muted">
            녹화 {fmtDay(ep.recordDate)}
            {ep.videoId ? ` · 조회 ${num(ep.views)} · 좋아요 ${num(ep.likes)} · 댓글 ${num(ep.comments)} (${fmt(ep.viewsAt)} 기준)` : " · 아직 안 올림"}
            {" · "}
            <b style={{ color: ep.leads ? "var(--good)" : undefined }}>이 방송으로 들어온 문의 {ep.leads}건</b>
          </div>
        </div>
        <div className="row" style={{ flexShrink: 0 }}>
          {ep.youtubeUrl && (
            <a className="btn ghost small" href={ep.youtubeUrl} target="_blank" rel="noopener noreferrer">
              영상 보기
            </a>
          )}
          <button className="btn ghost small" onClick={() => setOpen(!open)}>
            {open ? "접기" : "열기"}
          </button>
        </div>
      </div>
      {open && (
        <div className="form" style={{ marginTop: 12 }}>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label className="field" style={{ flex: 2, minWidth: 220 }}>
              제목
              <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            </label>
            <label className="field" style={{ flex: 1, minWidth: 160 }}>
              형식
              <select value={f.format} onChange={(e) => setF({ ...f, format: e.target.value as Episode["format"] })}>
                {Object.entries(formats).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="field" style={{ width: 160 }}>
              녹화일
              <input type="date" value={f.recordDate} onChange={(e) => setF({ ...f, recordDate: e.target.value })} />
            </label>
          </div>
          <label className="field">
            유튜브 링크 (올린 뒤 넣으면 조회수를 매일 갱신합니다)
            <input value={f.youtubeUrl || ""} onChange={(e) => setF({ ...f, youtubeUrl: e.target.value })} placeholder="https://youtu.be/..." />
          </label>
          <div className="field">
            추적 링크 (설명란·고정 댓글에 넣으면 이 링크로 들어온 문의가 &quot;방송: {ep.no}화&quot;로 표시됩니다)
            <div className="row">
              <code className="small" style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                {ep.trackUrl}
              </code>
              <button className="btn ghost small" onClick={() => copy(ep.trackUrl)}>
                복사
              </button>
            </div>
          </div>
          <label className="field">
            설명란
            <textarea rows={6} value={f.description || ""} onChange={(e) => setF({ ...f, description: e.target.value })} />
          </label>
          <label className="field">
            고정 댓글
            <textarea rows={2} value={f.pinnedComment || ""} onChange={(e) => setF({ ...f, pinnedComment: e.target.value })} />
          </label>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label className="field" style={{ flex: 1, minWidth: 200 }}>
              썸네일 글씨
              <input value={f.thumbnailText || ""} onChange={(e) => setF({ ...f, thumbnailText: e.target.value })} />
            </label>
            <label className="field" style={{ flex: 2, minWidth: 220 }}>
              태그 (쉼표로 구분)
              <input value={f.tags || ""} onChange={(e) => setF({ ...f, tags: e.target.value })} />
            </label>
          </div>
          <label className="field">
            쇼츠 링크 (한 줄에 하나)
            <textarea rows={2} value={f.shortsUrls || ""} onChange={(e) => setF({ ...f, shortsUrls: e.target.value })} />
          </label>
          <label className="field">
            대본
            <textarea rows={8} value={f.script || ""} onChange={(e) => setF({ ...f, script: e.target.value })} />
          </label>
          {!!ep.refs?.length && (
            <div className="small muted">
              참고 영상:{" "}
              {ep.refs.map((r, k) => (
                <span key={r.id}>
                  {k > 0 && ", "}
                  <a href={`https://youtu.be/${r.id}`} target="_blank" rel="noopener noreferrer">
                    {r.channel} · {r.title}
                  </a>
                </span>
              ))}
            </div>
          )}
          <label className="field">
            메모
            <textarea rows={2} value={f.memo || ""} onChange={(e) => setF({ ...f, memo: e.target.value })} />
          </label>
          <div className="row">
            <button className="btn" disabled={!!busy} onClick={save}>
              {busy === "save" ? "저장 중..." : "저장"}
            </button>
            <button className="btn ghost" disabled={!!busy} onClick={draft}>
              {busy === "draft" ? "쓰는 중..." : "설명란·태그 AI 초안 (약 5원)"}
            </button>
            {f.script && (
              <button className="btn ghost" onClick={() => setPrompt(true)}>
                녹화 모드
              </button>
            )}
            <button className="btn ghost" onClick={remove} style={{ marginLeft: "auto" }}>
              지우기
            </button>
          </div>
          {note && <p className="small muted">{note}</p>}
        </div>
      )}
    </section>
  );
}

export default function Broadcast() {
  const { data, error, setData, reload } = useData<Data>("/broadcast");
  const [tab, setTab] = useState<Tab>("브리핑");
  const [running, setRunning] = useState("");
  const [err, setErr] = useState("");
  const [busyVideo, setBusyVideo] = useState("");
  const [script, setScript] = useState("");
  const [instruction, setInstruction] = useState("");
  const [topicHint, setTopicHint] = useState("");
  const [prompt, setPrompt] = useState(false);
  const [note, setNote] = useState("");
  const [idea, setIdea] = useState({ text: "", kind: "아이디어" });
  const [st, setSt] = useState<Settings | null>(null);
  const week = data?.week || null;
  useEffect(() => setScript(week?.script || ""), [week?.key, week?.script]);
  useEffect(() => {
    if (data && !st) setSt(data.settings);
  }, [data, st]);

  const setWeek = (w: Week) => data && setData({ ...data, week: w });

  // 지금 모으기: 영상 모으기 → 상위 N개 요약(하나씩) → 주제 후보
  async function runAll() {
    if (!data) return;
    setErr("");
    try {
      setRunning("유튜브에서 영상을 모으는 중...");
      let w = (await api<{ week: Week }>("/broadcast/run", { method: "POST", body: { step: "videos" } })).week;
      setWeek(w);
      const todo = w.videos.slice(0, data.settings.topN).filter((v) => !v.summary);
      for (let i = 0; i < todo.length; i++) {
        setRunning(`상위 영상 요약 중... ${i + 1}/${todo.length} (영상당 20~40초)`);
        try {
          w = (await api<{ week: Week }>("/broadcast/run", { method: "POST", body: { step: "summary", weekKey: w.key, videoId: todo[i].id } })).week;
          setWeek(w);
        } catch (e) {
          setErr(msg(e));
          const code = (e as { code?: string })?.code || "";
          if (["gemini_key_missing", "gemini_key_invalid", "gemini_disabled"].includes(code)) break;
        }
      }
      setRunning("주제 후보와 대본을 쓰는 중... (1분 안팎)");
      w = (await api<{ week: Week }>("/broadcast/run", { method: "POST", body: { step: "topics", weekKey: w.key, instruction: topicHint } })).week;
      setWeek(w);
    } catch (e) {
      setErr(msg(e));
    } finally {
      setRunning("");
    }
  }
  async function retopic() {
    if (!week) return;
    setErr("");
    setRunning("주제 후보와 대본을 다시 쓰는 중... (1분 안팎)");
    try {
      setWeek((await api<{ week: Week }>("/broadcast/run", { method: "POST", body: { step: "topics", weekKey: week.key, instruction: topicHint } })).week);
    } catch (e) {
      setErr(msg(e));
    } finally {
      setRunning("");
    }
  }
  async function summary(v: Video) {
    if (!week) return;
    setBusyVideo(v.id);
    setErr("");
    try {
      setWeek((await api<{ week: Week }>("/broadcast/run", { method: "POST", body: { step: "summary", weekKey: week.key, videoId: v.id } })).week);
    } catch (e) {
      setErr(msg(e));
    } finally {
      setBusyVideo("");
    }
  }
  async function updateWeek(body: Record<string, unknown>) {
    if (!week) return;
    try {
      setWeek((await api<{ week: Week }>(`/broadcast/weeks/${week.key}`, { method: "PUT", body })).week);
      return true;
    } catch (e) {
      setErr(msg(e));
    }
  }
  async function choose(i: number) {
    if (await updateWeek({ chosen: week?.chosen === i ? null : i })) if (week?.chosen !== i) setTab("대본");
  }
  async function pick(v: Video, on: boolean) {
    if (!week) return;
    const ids = week.videos.filter((x) => (x.id === v.id ? on : x.picked)).map((x) => x.id);
    await updateWeek({ picked: ids });
  }
  async function saveScript() {
    setNote("");
    if (await updateWeek({ script })) setNote("저장했습니다.");
  }
  async function rewrite() {
    if (!week || !instruction.trim()) return;
    setNote("");
    setRunning("대본을 고쳐 쓰는 중...");
    try {
      await updateWeek({ script });
      setWeek((await api<{ week: Week }>(`/broadcast/weeks/${week.key}/rewrite`, { method: "POST", body: { instruction } })).week);
      setInstruction("");
      setNote("고쳐 썼습니다.");
    } catch (e) {
      setNote(msg(e));
    } finally {
      setRunning("");
    }
  }
  async function toEpisode() {
    if (!week || !data) return;
    await updateWeek({ script });
    try {
      const r = await api<{ episode: Episode }>("/broadcast/episodes", { method: "POST", body: { weekKey: week.key } });
      setData({ ...data, episodes: [r.episode, ...data.episodes], week: { ...week, script, episodeId: r.episode.id } });
      setTab("방송 기록");
    } catch (e) {
      setErr(msg(e));
    }
  }
  async function newEpisode() {
    if (!data) return;
    try {
      const r = await api<{ episode: Episode }>("/broadcast/episodes", { method: "POST", body: {} });
      setData({ ...data, episodes: [r.episode, ...data.episodes] });
    } catch (e) {
      setErr(msg(e));
    }
  }
  async function addIdea(text: string, kind: string) {
    if (!data || !text.trim()) return;
    try {
      const r = await api<{ idea: Idea }>("/broadcast/ideas", { method: "POST", body: { text, kind } });
      setData({ ...data, ideas: [r.idea, ...data.ideas] });
      setNote("주제 창고에 넣었습니다.");
    } catch (e) {
      setErr(msg(e));
    }
  }
  async function toggleIdea(x: Idea) {
    if (!data) return;
    const r = await api<{ idea: Idea }>(`/broadcast/ideas/${x.id}`, { method: "PUT", body: { used: !x.used } });
    setData({ ...data, ideas: data.ideas.map((i) => (i.id === x.id ? r.idea : i)) });
  }
  async function delIdea(x: Idea) {
    if (!data) return;
    await api(`/broadcast/ideas/${x.id}`, { method: "DELETE" });
    setData({ ...data, ideas: data.ideas.filter((i) => i.id !== x.id) });
  }
  async function saveSettings() {
    if (!st || !data) return;
    setNote("");
    try {
      const r = await api<{ settings: Settings }>("/broadcast/settings", { method: "PUT", body: st });
      setData({ ...data, settings: r.settings });
      setSt(r.settings);
      setNote("저장했습니다. 다음 수집부터 반영됩니다.");
    } catch (e) {
      setNote(msg(e));
    }
  }

  const s = data?.settings;
  const chosen = week && Number.isInteger(week.chosen) ? week.topics[week.chosen!] : null;
  const isThisWeek = week?.key === data?.airDate;
  return (
    <>
      {prompt && <Prompter script={script} onClose={() => setPrompt(false)} />}
      <div className="head">
        <div>
          <h1>방송</h1>
          <p className="muted">
            매주 {s ? DAYS[s.weekday] : "목"}요일 오전 9시에 지난 {s?.days ?? 7}일 동안 올라온 AI 롱폼 영상(한국어·영어)을 모아 요약하고, 금요일 방송 주제 후보 3개와 말하기 대본을
            만들어 둡니다.
          </p>
        </div>
        <div className="row">
          <button className="btn" disabled={!!running} onClick={runAll}>
            {running ? "준비 중..." : "지금 모으기"}
          </button>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t}
            {t === "방송 기록" && data?.episodes.length ? ` ${data.episodes.length}` : ""}
            {t === "주제 창고" && data?.ideas.filter((i) => !i.used).length ? ` ${data.ideas.filter((i) => !i.used).length}` : ""}
          </button>
        ))}
      </div>

      {running && <p className="notice">{running}</p>}
      {err && <p className="notice">{err}</p>}
      {error && <p className="notice">{error}</p>}
      {!data && !error && <p className="muted">불러오는 중...</p>}

      {data && tab === "브리핑" && (
        <>
          <p className="small muted" style={{ marginBottom: 8 }}>
            {week ? (
              <>
                {fmtDay(week.key)} 방송 준비{!isThisWeek && " (지난 방송)"} · 마지막 수집 {fmt(week.run?.at)} ({week.run?.by === "schedule" ? "자동" : "직접"}) · 영상 {week.videos.length}개 · 요약{" "}
                {week.videos.filter((v) => v.summary).length}개{week.aiCost ? ` · AI 약 ${Math.max(1, Math.round(week.aiCost * 1450))}원` : ""}
              </>
            ) : (
              <>아직 모은 영상이 없습니다. &quot;지금 모으기&quot;를 누르면 바로 모읍니다({fmtDay(data.airDate)} 방송용).</>
            )}
          </p>
          {week?.run?.errors?.map((e, i) => (
            <p key={i} className="notice" style={{ marginBottom: 8 }}>
              {runErr(e)}
            </p>
          ))}
          {week && (
            <>
              <h2 style={{ fontSize: 18, margin: "16px 0 8px" }}>이번 주 주제 후보</h2>
              {week.topics.length === 0 && <p className="empty">아직 주제 후보가 없습니다. 영상 요약이 끝나면 만들어집니다.</p>}
              <div className="grid" style={{ gap: 12 }}>
                {week.topics.map((t, i) => (
                  <TopicCard key={`${week.topicsAt}-${i}`} t={t} i={i} chosen={week.chosen === i} videos={week.videos} onChoose={() => choose(i)} onIdea={() => addIdea(`${t.title} — ${t.why}`, "주제 후보")} />
                ))}
              </div>
              <div className="row" style={{ margin: "12px 0 0" }}>
                <input value={topicHint} onChange={(e) => setTopicHint(e.target.value)} placeholder="원하는 방향이 있으면 (예: 이번 주는 AI 에이전트 오해 바로잡기로)" style={{ flex: 1, minWidth: 240 }} />
                <button className="btn ghost" disabled={!!running || !week.videos.length} onClick={retopic}>
                  주제 후보 다시 받기 (약 100원)
                </button>
              </div>
              <h2 style={{ fontSize: 18, margin: "24px 0 8px" }}>이번 주 AI 롱폼 영상</h2>
              <p className="small muted">점수 = 하루 조회수 + 좋아요·댓글 반응 + 채널 크기 대비 반응. 상위 {data.settings.topN}개는 자동으로 요약합니다. &quot;참고 자료&quot;를 체크하면 방송 기록에 출처로 남습니다.</p>
              <ul className="bc-videos">
                {week.videos.map((v) => (
                  <VideoRow key={v.id} v={v} busy={busyVideo === v.id} onSummary={() => summary(v)} onPick={(on) => pick(v, on)} />
                ))}
              </ul>
            </>
          )}
        </>
      )}

      {data && tab === "대본" && (
        <>
          {!chosen ? (
            <p className="empty">브리핑에서 이번 주 주제를 먼저 골라 주세요.</p>
          ) : (
            <section className="card form">
              <div className="spread" style={{ alignItems: "flex-start" }}>
                <div>
                  <div className="small muted">{week && fmtDay(week.key)} 방송</div>
                  <div style={{ fontWeight: 700, fontSize: 18 }}>{chosen.title}</div>
                </div>
                <div className="row">
                  <button className="btn ghost" onClick={() => setPrompt(true)} disabled={!script.trim()}>
                    녹화 모드
                  </button>
                  {week?.episodeId ? (
                    <button className="btn ghost" onClick={() => setTab("방송 기록")}>
                      방송 기록 보기
                    </button>
                  ) : (
                    <button className="btn" onClick={toEpisode}>
                      녹화했어요 → 방송 기록에 추가
                    </button>
                  )}
                </div>
              </div>
              <p className="small muted" style={{ margin: 0 }}>
                &quot;## 제목&quot; 줄이 덩어리를 나눕니다. 녹화 모드는 한 덩어리씩 큰 글씨로 띄우고, 덩어리 하나가 쇼츠 하나가 되게 구성되어 있습니다.
              </p>
              <textarea rows={24} value={script} onChange={(e) => setScript(e.target.value)} style={{ fontSize: 15, lineHeight: 1.7 }} />
              <div className="row">
                <button className="btn" onClick={saveScript}>
                  저장
                </button>
                <input value={instruction} onChange={(e) => setInstruction(e.target.value)} placeholder="AI에게 고쳐 달라고 하기 (예: 오프닝을 더 짧게, 2번에 제조업 예시 넣기)" style={{ flex: 1, minWidth: 240 }} />
                <button className="btn ghost" disabled={!!running || !instruction.trim()} onClick={rewrite}>
                  고쳐 쓰기 (약 50원)
                </button>
              </div>
              {note && <p className="small muted">{note}</p>}
            </section>
          )}
        </>
      )}

      {data && tab === "방송 기록" && (
        <>
          <div className="row" style={{ marginBottom: 12 }}>
            <p className="small muted" style={{ margin: 0, flex: 1 }}>
              회차마다 추적 링크가 하나씩 생깁니다. 설명란과 고정 댓글에 넣으면, 그 링크로 들어와 남긴 상담·의뢰가 받은 문의에 &quot;방송: N화&quot;로 표시되고 여기 문의 수에 잡힙니다.
            </p>
            <button className="btn ghost" onClick={newEpisode}>
              빈 회차 추가
            </button>
          </div>
          {data.episodes.length === 0 && <p className="empty">아직 기록이 없습니다. 대본 탭에서 &quot;녹화했어요&quot;를 누르면 회차가 만들어집니다.</p>}
          <div className="grid" style={{ gap: 12 }}>
            {data.episodes.map((ep) => (
              <EpisodeCard
                key={ep.id}
                ep={ep}
                formats={data.formats}
                onSaved={(e) => setData({ ...data, episodes: data.episodes.map((x) => (x.id === e.id ? e : x)) })}
                onDeleted={() => reload()}
              />
            ))}
          </div>
        </>
      )}

      {data && tab === "주제 창고" && (
        <>
          <section className="card form" style={{ marginBottom: 12 }}>
            <div className="row" style={{ alignItems: "flex-end" }}>
              <label className="field" style={{ flex: 1, minWidth: 240 }}>
                떠오른 주제, 시청자 질문
                <input value={idea.text} onChange={(e) => setIdea({ ...idea, text: e.target.value })} placeholder="예: 직원 5명 회사가 AI로 먼저 바꿀 업무 하나" />
              </label>
              <select value={idea.kind} onChange={(e) => setIdea({ ...idea, kind: e.target.value })} style={{ width: "auto" }} aria-label="종류">
                <option>아이디어</option>
                <option>시청자 질문</option>
                <option>주제 후보</option>
              </select>
              <button
                className="btn"
                onClick={async () => {
                  await addIdea(idea.text, idea.kind);
                  setIdea({ ...idea, text: "" });
                }}
              >
                넣기
              </button>
            </div>
            <p className="small muted" style={{ margin: 0 }}>
              안 쓴 것은 다음 주 주제 후보를 만들 때 같이 고려합니다. 다룬 것은 &quot;다뤘음&quot;으로 표시하세요.
            </p>
          </section>
          {data.ideas.length === 0 && <p className="empty">아직 비어 있습니다.</p>}
          <ul className="bc-ideas">
            {data.ideas.map((x) => (
              <li key={x.id} style={{ opacity: x.used ? 0.5 : 1 }}>
                <span className="badge">{x.kind}</span> {x.text}
                <span className="row" style={{ marginLeft: "auto" }}>
                  <button className="linkish small" onClick={() => toggleIdea(x)}>
                    {x.used ? "다시 후보로" : "다뤘음"}
                  </button>
                  <button className="linkish small" onClick={() => delIdea(x)}>
                    지우기
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {data && tab === "설정" && st && (
        <section className="card form">
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label className="field" style={{ width: 140 }}>
              자동 수집 요일
              <select value={st.weekday} onChange={(e) => setSt({ ...st, weekday: Number(e.target.value) })}>
                {DAYS.map((d, i) => (
                  <option key={d} value={i}>
                    {d}요일 09:00
                  </option>
                ))}
              </select>
            </label>
            <label className="field" style={{ width: 120 }}>
              최근 며칠
              <input type="number" min={1} max={14} value={st.days} onChange={(e) => setSt({ ...st, days: Number(e.target.value) })} />
            </label>
            <label className="field" style={{ width: 140 }}>
              최소 길이(분)
              <input type="number" min={5} max={120} value={st.minMinutes} onChange={(e) => setSt({ ...st, minMinutes: Number(e.target.value) })} />
            </label>
            <label className="field" style={{ width: 140 }}>
              자동 요약 개수
              <input type="number" min={0} max={8} value={st.topN} onChange={(e) => setSt({ ...st, topN: Number(e.target.value) })} />
            </label>
            <label className="check">
              <input type="checkbox" checked={st.auto} onChange={(e) => setSt({ ...st, auto: e.target.checked })} /> 자동 수집 켜기
            </label>
          </div>
          <label className="field">
            한국어 검색어 (쉼표로 구분)
            <input value={st.ko} onChange={(e) => setSt({ ...st, ko: e.target.value })} />
          </label>
          <label className="field">
            영어 검색어 (쉼표로 구분, 미국 영상)
            <input value={st.en} onChange={(e) => setSt({ ...st, en: e.target.value })} />
          </label>
          <label className="field">
            꼭 볼 채널 (한 줄에 하나: @핸들, 채널 주소, UC로 시작하는 채널 ID)
            <textarea rows={4} value={st.channels} onChange={(e) => setSt({ ...st, channels: e.target.value })} placeholder={"@채널핸들\nhttps://www.youtube.com/@channel"} />
          </label>
          <label className="field">
            Gemini API 키 (영상 요약용, 비우면 홍보 대상의 Google 키로 시도)
            <input value={st.geminiKey} onChange={(e) => setSt({ ...st, geminiKey: e.target.value })} placeholder={s?.googleKey || "AI Studio에서 받은 키"} />
          </label>
          <p className="small muted" style={{ margin: 0 }}>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">
              Google AI Studio
            </a>
            에서 무료로 받을 수 있습니다. 무료 등급은 하루 유튜브 영상 8시간 분량까지 요약할 수 있어 주 1회 5개면 충분합니다. 무료 등급에서는 입력이 Google 서비스 개선에 쓰일 수
            있습니다(공개 영상이라 문제는 없습니다). 유튜브 검색은 홍보 대상 &quot;보내는 사람·검색 키&quot;의 Google 키를 같이 씁니다
            {s?.googleKey ? " (등록됨)" : " (아직 없음)"}.
          </p>
          <div className="row">
            <button className="btn" onClick={saveSettings}>
              저장
            </button>
            {note && <span className="small muted">{note}</span>}
          </div>
        </section>
      )}
    </>
  );
}
