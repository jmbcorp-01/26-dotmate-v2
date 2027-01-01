"use client";

// 유튜브: 매일 09:00에 쇼츠 1편과 홍보 영상 1편을 만들어 두고, 여기서 보고 고친 뒤 승인하면 정한 시간에 공개되도록 예약 업로드합니다.
import { useEffect, useRef, useState } from "react";
import { api, errorText } from "@/lib/api";
import { useData } from "@/lib/useData";

type Scene = { type: string; say: string; cap: string; items: string[]; image: string; demo?: string; mood: string };
type Item = {
  key: string;
  date: string;
  kind: "shorts" | "promo";
  status: string;
  error?: string;
  topic: { source: string; title: string; facts: string[] };
  images: { url: string; alt: string }[];
  script: { title: string; hook: string; thumb: string; scenes: Scene[]; description: string; tags: string[] };
  publishAt: string;
  video?: { url: string; thumb: string; seconds: string };
  youtube?: { id: string; url: string; publishAt: string; views?: number; likes?: number; comments?: number; thumbSet?: boolean };
  aiCost?: number;
  trackUrl: string;
  leads: number;
  description: string;
};
type Settings = {
  clientId: string;
  clientSecret: string;
  connected: boolean;
  channel: { title: string; handle: string; thumb: string; subs: number } | null;
  elevenKey: string;
  voiceId: string;
  voiceModel: string;
  voiceSpeed: number;
  auto: boolean;
  shortsTime: string;
  promoTime: string;
  kinds: string[];
  ideas: string;
  usedIdeas: string[];
  aiLabel: boolean;
};
type Data = { today: string; items: Item[]; settings: Settings; status: Record<string, string>; demos?: Record<string, string>; usage: { usd: number; cap: number } };

const TABS = ["영상", "주제 창고", "설정"] as const;
const KIND: Record<string, string> = { shorts: "쇼츠", promo: "홍보 영상" };
const MOOD: Record<string, string> = { tense: "음악: 긴장", curious: "음악: 궁금함", calm: "음악: 차분함", warm: "음악: 따뜻함", bright: "음악: 밝음", drive: "음악: 경쾌함" };
const SCENE: Record<string, string> = { say: "말하는 글자", demo: "MVP 화면 녹화", image: "사진 보여 주기", big: "큰 글자", list: "목록 쌓기", compare: "둘 비교", chat: "예시 대화" };
const SOURCE: Record<string, string> = { portfolio: "포트폴리오", faq: "자주 받는 질문", broadcast: "방송 주제", idea: "주제 창고", manual: "직접 입력" };
const ERR: Record<string, string> = {
  voice_missing: "ElevenLabs 키가 없습니다. 설정 탭에 넣어 주세요.",
  voice_key_invalid: "ElevenLabs 키가 올바르지 않거나 음성 권한이 없습니다.",
  voice_quota: "이번 달 ElevenLabs 글자 수를 다 썼습니다.",
  voice_error: "음성을 만들지 못했습니다. 다시 만들어 주세요.",
  render_failed: "영상을 만들지 못했습니다. 다시 만들어 주세요.",
  render_timeout: "영상 만들기가 15분 안에 끝나지 않았습니다. 다시 만들어 주세요.",
  encode_failed: "영상을 만들지 못했습니다. 다시 만들어 주세요.",
  video_not_ready: "영상이 아직 준비되지 않았습니다. 처음이라면 AWS 권한 추가가 필요합니다.",
  video_failed: "영상 만들기를 시작하지 못했습니다. 잠시 뒤 다시 해 주세요.",
  video_fetch_failed: "만든 영상 파일을 불러오지 못했습니다.",
  yt_client_missing: "구글 클라이언트 ID와 보안 비밀번호를 먼저 저장해 주세요.",
  yt_not_connected: "유튜브 채널이 연결되지 않았습니다. 설정 탭에서 연결해 주세요.",
  yt_reconnect: "유튜브 연결이 만료됐습니다. 설정 탭에서 다시 연결해 주세요.",
  yt_token_failed: "구글 로그인 갱신에 실패했습니다. 다시 연결해 주세요.",
  yt_code_failed: "구글 연결에 실패했습니다. 클라이언트 ID, 비밀번호, 리디렉션 주소를 확인해 주세요.",
  yt_no_refresh: "구글이 계속 쓸 수 있는 권한을 주지 않았습니다. 다시 연결해 주세요.",
  yt_no_channel: "이 구글 계정에는 유튜브 채널이 없습니다. 채널을 고를 때 닷메이트 채널을 골라 주세요.",
  yt_already_uploaded: "이미 유튜브에 올린 영상입니다.",
  yt_upload_failed: "유튜브에 올리지 못했습니다. 잠시 뒤 다시 승인해 주세요.",
  youtube_quota: "오늘 유튜브 업로드 한도에 걸렸습니다.",
};
const text = (code = "") => ERR[code] || code;
const msg = (e: unknown) => ERR[(e as { code?: string })?.code || ""] || errorText(e);
const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Seoul" });
// 날짜 입력칸(한국 시간) ↔ ISO
const toInput = (iso: string) => new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 16);
const fromInput = (v: string) => new Date(`${v}:00+09:00`).toISOString();
const redirectUri = () => `${window.location.origin}/youtube/`;

function VideoCard({ it, status, demos, connected, onChange, onRemoved }: { it: Item; status: Record<string, string>; demos: Record<string, string>; connected: boolean; onChange: (i: Item) => void; onRemoved: () => void }) {
  const [edit, setEdit] = useState(false);
  const [sc, setSc] = useState(it.script);
  const [at, setAt] = useState(toInput(it.publishAt));
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const rev = JSON.stringify(it.script) + it.publishAt;
  useEffect(() => {
    setSc(it.script);
    setAt(toInput(it.publishAt));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev]);
  const uploaded = !!it.youtube;
  const working = it.status === "rendering" || it.status === "uploading";

  async function run(name: string, fn: () => Promise<Item | void>, done = "") {
    setBusy(name);
    setNote("");
    try {
      const r = await fn();
      if (r) onChange({ ...r, leads: it.leads });
      setNote(done);
    } catch (e) {
      setNote(msg(e));
    } finally {
      setBusy("");
    }
  }
  const call = async (path: string, method: string, body: unknown = {}) => (await api<{ item: Item }>(`/youtube/items/${it.key}${path}`, { method, body })).item;
  const save = () => call("", "PUT", { script: sc, publishAt: fromInput(at) });
  const approve = () => {
    const now = Date.parse(it.publishAt) <= Date.now() + 10 * 60_000;
    if (!confirm(now ? "공개 시간이 지나 승인하면 바로 공개됩니다. 올릴까요?" : `${when(it.publishAt)}에 공개되도록 예약할까요?`)) return;
    run("approve", () => call("/approve", "POST"), "유튜브에 올렸습니다.");
  };
  const scene = (i: number, patch: Partial<Scene>) => setSc({ ...sc, scenes: sc.scenes.map((x, k) => (k === i ? { ...x, ...patch } : x)) });

  return (
    <section className="card yt-item">
      <div className={`yt-media ${it.kind}`}>
        {it.video && it.status !== "rendering" ? <video key={it.video.url} src={it.video.url} poster={it.video.thumb} controls preload="none" playsInline /> : <span className="small muted">{status[it.status] || it.status}</span>}
      </div>
      <div className="yt-body">
        <div className="small muted">
          {it.date.slice(5).replace("-", "/")} · {KIND[it.kind]} · {SOURCE[it.topic.source] || it.topic.source}
          {it.video ? ` · ${Math.round(Number(it.video.seconds))}초` : ""}
        </div>
        <h2 style={{ margin: "4px 0 6px" }}>{it.script.title}</h2>
        <p className="small" style={{ margin: 0 }}>
          <b>{status[it.status] || it.status}</b>
          {it.status === "rendering" && " (3~6분 걸립니다)"}
          {!uploaded && ` · 공개 예정 ${when(it.publishAt)}`}
          {uploaded && ` · ${when(it.youtube!.publishAt)} · 조회 ${(it.youtube!.views || 0).toLocaleString("ko-KR")} · 문의 ${it.leads}`}
        </p>
        {it.error && <p className="notice">{text(it.error)}</p>}
        {it.topic.facts.length > 0 && (
          <details className="small">
            <summary>대본 근거 보기</summary>
            <ul>
              {it.topic.facts.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </details>
        )}
        <div className="row" style={{ marginTop: 10 }}>
          {it.status === "ready" && (
            <button className="btn" disabled={!!busy || !connected} onClick={approve} title={connected ? "" : "설정 탭에서 유튜브 채널을 먼저 연결하세요"}>
              {busy === "approve" ? "올리는 중..." : connected ? "승인하고 올리기" : "채널 연결 후 승인 가능"}
            </button>
          )}
          {["edited", "failed"].includes(it.status) && (
            <button className="btn" disabled={!!busy} onClick={() => run("render", () => call("/render", "POST"))}>
              영상 다시 만들기
            </button>
          )}
          {uploaded && (
            <a className="btn ghost" href={it.youtube!.url} target="_blank" rel="noopener noreferrer">
              유튜브에서 보기
            </a>
          )}
          {!uploaded && !working && (
            <button className="btn ghost" onClick={() => setEdit(!edit)}>
              {edit ? "접기" : "고치기"}
            </button>
          )}
          {["ready", "skipped"].includes(it.status) && (
            <button className="btn ghost" disabled={!!busy} onClick={() => run("skip", () => call("/skip", "POST"))}>
              {it.status === "skipped" ? "되살리기" : "오늘은 안 올리기"}
            </button>
          )}
        </div>
        {note && <p className="small">{note}</p>}

        {edit && !uploaded && !working && (
          <div className="form" style={{ marginTop: 12 }}>
            <div className="row">
              <input aria-label="다시 쓰기 지시" style={{ flex: 1, minWidth: 180 }} value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="예: 첫 문장을 더 세게, 사례를 빼고" />
              <button className="btn ghost" disabled={!!busy || !ask.trim()} onClick={() => run("rewrite", () => call("/rewrite", "POST", { instruction: ask }), "새 대본으로 영상을 만들고 있습니다.")}>
                {busy === "rewrite" ? "쓰는 중... (1분 안팎)" : "AI가 다시 쓰기"}
              </button>
            </div>
            <label className="field">
              제목
              <input value={sc.title} maxLength={100} onChange={(e) => setSc({ ...sc, title: e.target.value })} />
            </label>
            <label className="field">
              썸네일 글씨
              <textarea rows={2} value={sc.thumb} onChange={(e) => setSc({ ...sc, thumb: e.target.value })} />
            </label>
            <label className="field">
              공개 시간 (한국 시간)
              <input type="datetime-local" value={at} onChange={(e) => e.target.value && setAt(e.target.value)} />
            </label>
            {sc.scenes.map((x, i) => (
              <fieldset key={i} className="yt-scene">
                <legend className="small">장면 {i + 1}</legend>
                <div className="row">
                  <select aria-label="장면 종류" value={x.type} onChange={(e) => scene(i, { type: e.target.value })}>
                    {Object.entries(SCENE).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  {x.type === "demo" && (
                    <select aria-label="화면 녹화" value={x.demo || ""} onChange={(e) => scene(i, { demo: e.target.value })}>
                      <option value="">녹화를 고르세요 (없으면 큰 글자로 표시)</option>
                      {Object.entries(demos).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  )}
                  {x.type === "image" && (
                    <select aria-label="이미지" value={x.image} onChange={(e) => scene(i, { image: e.target.value })}>
                      <option value="">이미지 없음 (큰 글자로 표시)</option>
                      {it.images.map((im) => (
                        <option key={im.url} value={im.url}>
                          {im.alt || im.url.split("/").pop()}
                        </option>
                      ))}
                    </select>
                  )}
                  <select aria-label="배경 음악" value={x.mood || "calm"} onChange={(e) => scene(i, { mood: e.target.value })}>
                    {Object.entries(MOOD).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <button className="linkish small" disabled={sc.scenes.length < 2} onClick={() => setSc({ ...sc, scenes: sc.scenes.filter((_, k) => k !== i) })}>
                    장면 빼기
                  </button>
                </div>
                <label className="field">
                  말
                  <textarea rows={2} value={x.say} onChange={(e) => scene(i, { say: e.target.value })} />
                </label>
                <label className="field">
                  {x.type === "say" ? "빨갛게 강조할 낱말" : "화면 글자"}
                  <textarea rows={1} value={x.cap} onChange={(e) => scene(i, { cap: e.target.value })} />
                </label>
                {["list", "compare", "chat"].includes(x.type) && (
                  <label className="field">
                    목록 (한 줄에 하나, 2~4개)
                    <textarea rows={4} value={x.items.join("\n")} onChange={(e) => scene(i, { items: e.target.value.split("\n") })} />
                  </label>
                )}
              </fieldset>
            ))}
            <label className="field">
              설명란 (신청 링크와 회사 소개는 자동으로 붙습니다)
              <textarea rows={4} value={sc.description} onChange={(e) => setSc({ ...sc, description: e.target.value })} />
            </label>
            <div className="row">
              <button className="btn" disabled={!!busy} onClick={() => run("save", save, "저장했습니다. 장면을 고쳤다면 영상 다시 만들기를 눌러 주세요.")}>
                {busy === "save" ? "저장 중..." : "저장"}
              </button>
              <button
                className="linkish small"
                onClick={() => confirm("이 영상을 목록에서 지울까요?") && run("del", async () => { await api(`/youtube/items/${it.key}`, { method: "DELETE" }); onRemoved(); })}
              >
                지우기
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function Youtube() {
  const { data, error, setData, reload } = useData<Data>("/youtube");
  const [tab, setTab] = useState<(typeof TABS)[number]>("영상");
  const [topic, setTopic] = useState("");
  const [running, setRunning] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [st, setSt] = useState<Settings | null>(null);
  const once = useRef(false);

  useEffect(() => {
    if (data && !st) setSt(data.settings);
  }, [data, st]);

  // 구글 로그인에서 돌아왔을 때: 주소의 code를 서버에 넘겨 채널을 연결합니다.
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const q = new URLSearchParams(window.location.search);
    if (!q.has("code") && !q.has("error")) return;
    const ok = q.get("state") && q.get("state") === sessionStorage.getItem("yt-state");
    sessionStorage.removeItem("yt-state");
    window.history.replaceState(null, "", "/youtube/");
    setTab("설정");
    if (!q.get("code") || !ok) return setErr("구글 연결이 취소됐거나 만료됐습니다. 다시 연결해 주세요.");
    setRunning("유튜브 채널을 연결하는 중...");
    api<{ settings: Settings }>("/youtube/oauth", { method: "POST", body: { code: q.get("code"), redirectUri: redirectUri() } })
      .then((r) => {
        setSt(r.settings);
        setNote(`${r.settings.channel?.title} 채널을 연결했습니다.`);
        return reload();
      })
      .catch((e) => setErr(msg(e)))
      .finally(() => setRunning(""));
  }, [reload]);

  // 영상을 만드는 동안 20초마다 새로 고침
  const rendering = data?.items.some((i) => i.status === "rendering");
  useEffect(() => {
    if (!rendering) return;
    const t = setInterval(reload, 20_000);
    return () => clearInterval(t);
  }, [rendering, reload]);

  async function make() {
    setErr("");
    setRunning("주제를 고르고 대본을 쓰는 중... (1분 안팎)");
    try {
      await api("/youtube/make", { method: "POST", body: { topic } });
      setTopic("");
      await reload();
    } catch (e) {
      setErr(msg(e));
    } finally {
      setRunning("");
    }
  }
  async function saveSettings(patch: Partial<Settings> & { resetUsedIdeas?: boolean }) {
    setErr("");
    setNote("");
    try {
      const r = await api<{ settings: Settings }>("/youtube/settings", { method: "PUT", body: patch });
      setSt(r.settings);
      if (data) setData({ ...data, settings: r.settings });
      setNote("저장했습니다.");
      return true;
    } catch (e) {
      setErr(msg(e));
      return false;
    }
  }
  async function connect() {
    if (!st || !(await saveSettings(st))) return;
    try {
      const state = crypto.randomUUID();
      sessionStorage.setItem("yt-state", state);
      window.location.href = (await api<{ url: string }>("/youtube/oauth-url", { method: "POST", body: { redirectUri: redirectUri(), state } })).url;
    } catch (e) {
      setErr(msg(e));
    }
  }
  const todayDone = data?.items.some((i) => i.date === data.today && i.youtube);
  const todayAny = data?.items.some((i) => i.date === data.today);

  return (
    <>
      <div className="head">
        <div>
          <h1>유튜브</h1>
          <p className="muted">매일 오전 9시에 쇼츠 1편과 홍보 영상 1편을 만들어 둡니다. 보고 승인하면 정한 시간에 공개됩니다.</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {running && <p className="notice">{running}</p>}
      {err && <p className="notice">{err}</p>}
      {note && <p className="notice">{note}</p>}
      {error && <p className="notice">{error}</p>}
      {!data && !error && <p className="muted">불러오는 중...</p>}

      {data && tab === "영상" && (
        <>
          {(!data.settings.connected || !data.settings.elevenKey) && (
            <p className="notice">
              시작하려면 설정이 더 필요합니다:{" "}
              {[!data.settings.elevenKey && "ElevenLabs 키", !data.settings.connected && "유튜브 채널 연결"].filter(Boolean).join(", ")}.{" "}
              <button className="linkish" onClick={() => setTab("설정")}>
                설정 열기
              </button>
            </p>
          )}
          {!todayDone && (
            <div className="card row" style={{ flexWrap: "wrap" }}>
              <input aria-label="오늘 주제" style={{ flex: 1, minWidth: 200 }} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="오늘 주제 (비워 두면 알아서 고릅니다)" />
              <button className="btn" disabled={!!running || rendering} onClick={() => (!todayAny || confirm("오늘 만든 영상을 새로 만든 것으로 바꿀까요?")) && make()}>
                {todayAny ? "오늘 영상 새로 만들기" : "지금 만들기"}
              </button>
            </div>
          )}
          {data.items.length === 0 && <p className="muted">아직 만든 영상이 없습니다.</p>}
          {data.items.map((it) => (
            <VideoCard
              key={it.key}
              it={it}
              status={data.status}
              demos={data.demos || {}}
              connected={data.settings.connected}
              onChange={(n) => setData({ ...data, items: data.items.map((x) => (x.key === n.key ? n : x)) })}
              onRemoved={() => setData({ ...data, items: data.items.filter((x) => x.key !== it.key) })}
            />
          ))}
        </>
      )}

      {st && tab === "주제 창고" && (
        <section className="card form">
          <label className="field">
            다루고 싶은 주제 (한 줄에 하나, 위에서부터 하루에 하나씩 씁니다)
            <textarea rows={12} value={st.ideas} onChange={(e) => setSt({ ...st, ideas: e.target.value })} placeholder={"외주 견적이 업체마다 다른 이유\nERP를 바꾸기 전에 확인할 것"} />
          </label>
          <p className="small muted">비어 있으면 홈페이지에 공개한 포트폴리오, 자주 받는 질문, 방송 주제를 돌려 씁니다. 이미 쓴 주제 {st.usedIdeas.length}개.</p>
          <div className="row">
            <button className="btn" onClick={() => saveSettings({ ideas: st.ideas })}>
              저장
            </button>
          </div>
        </section>
      )}

      {st && tab === "설정" && (
        <section className="card form">
          <h2>유튜브 채널</h2>
          <p className="small">{st.connected ? `연결됨: ${st.channel?.title} ${st.channel?.handle} · 구독 ${st.channel?.subs ?? 0}` : "아직 연결되지 않았습니다."}</p>
          <label className="field">
            구글 클라이언트 ID
            <input value={st.clientId} onChange={(e) => setSt({ ...st, clientId: e.target.value })} placeholder="….apps.googleusercontent.com" />
          </label>
          <label className="field">
            구글 클라이언트 보안 비밀번호
            <input autoComplete="off" value={st.clientSecret} onChange={(e) => setSt({ ...st, clientSecret: e.target.value })} />
          </label>
          <div className="row">
            <button className="btn" disabled={!!running} onClick={connect}>
              {st.connected ? "다시 연결" : "저장하고 채널 연결"}
            </button>
          </div>
          <h2>영상 만들기</h2>
          <label className="field">
            ElevenLabs API 키 (대표님 목소리)
            <input autoComplete="off" value={st.elevenKey} onChange={(e) => setSt({ ...st, elevenKey: e.target.value })} />
          </label>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label className="field" style={{ width: 220 }}>
              목소리 방식
              <select value={st.voiceModel} onChange={(e) => setSt({ ...st, voiceModel: e.target.value })}>
                <option value="eleven_multilingual_v2">A 안정적인 목소리</option>
                <option value="eleven_v3">B 감정이 풍부한 목소리</option>
              </select>
            </label>
            <label className="field" style={{ width: 130 }}>
              말하기 속도
              <input type="number" min={0.8} max={1.2} step={0.02} value={st.voiceSpeed} onChange={(e) => setSt({ ...st, voiceSpeed: Number(e.target.value) })} />
            </label>
            <label className="field" style={{ width: 140 }}>
              쇼츠 공개 시간
              <input type="time" value={st.shortsTime} onChange={(e) => setSt({ ...st, shortsTime: e.target.value })} />
            </label>
            <label className="field" style={{ width: 140 }}>
              홍보 영상 공개 시간
              <input type="time" value={st.promoTime} onChange={(e) => setSt({ ...st, promoTime: e.target.value })} />
            </label>
          </div>
          <label className="check">
            <input type="checkbox" checked={st.auto} onChange={(e) => setSt({ ...st, auto: e.target.checked })} /> 매일 오전 9시에 자동으로 만들기 (올리는 것은 승인 후)
          </label>
          <label className="check">
            <input type="checkbox" checked={st.aiLabel} onChange={(e) => setSt({ ...st, aiLabel: e.target.checked })} /> 유튜브에 AI 사용 표시하기
          </label>
          <div className="row">
            <button className="btn" onClick={() => saveSettings(st)}>
              저장
            </button>
          </div>
        </section>
      )}
    </>
  );
}
