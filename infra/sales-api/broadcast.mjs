// 방송: 매주 금요일 녹화하는 토크 방송(첫 주제 "AI 시대, 어떻게 대응할까")을 준비하고 기록합니다.
//
// 매주 목요일 09:00 자동(무료 출처만):
//  1) YouTube Data API로 지난 7일 동안 올라온 AI 관련 롱폼 영상(한국어·영어)을 모으고, 하루 조회수·반응으로 점수를 매깁니다.
//  2) 상위 몇 개는 Gemini API가 유튜브 링크를 직접 보고 요약합니다(무료 등급 안에서 돌도록 화면은 거의 보지 않고 말 위주로).
//  3) Claude가 요약을 읽고 이번 주 방송 주제 후보 3개와 말하기 대본(오프닝 → 덩어리 3개 → 마무리)을 만듭니다.
// 대표님은 관리자 "방송"에서 주제를 고르고 대본을 고친 뒤, 녹화 모드(프롬프터)로 녹화합니다.
// 올린 뒤에는 방송 기록에 유튜브 링크를 넣으면 조회수를 따라가고, 회차별 추적 링크(?src=o-…)로 들어온 문의 수를 셉니다.
//
// 예약: EventBridge 규칙 dotmate-bids-daily(매일 09:00)의 대상 Id=broadcast가 {"job":"broadcast"}로 부릅니다.
//       요일 설정(기본 목요일)과 맞는 날만 수집하고, 다른 날은 올린 영상 조회수만 갱신합니다. 같은 규칙이라 IAM을 바꾸지 않아도 됩니다.
//
// 저장:  pk=BCWEEK    sk=<방송 금요일 YYYY-MM-DD>  그 주의 영상 후보·요약·주제 후보·고른 주제·대본
//        pk=BCEP      sk=<회차 4자리>              방송 기록 한 회
//        pk=BCIDEA    sk=<id>                      주제 창고
//        pk=OCODE     sk=<10자 코드>               kind=broadcast, episodeId (문의 폼 Lambda가 출처를 찾을 때 씀)
//        pk=SETTINGS  sk=broadcast                 검색어, 고정 채널, 요일, Gemini 키
import Anthropic from "@anthropic-ai/sdk";
import { randomBytes } from "node:crypto";
import { AiError } from "./ai-score.mjs";

export const FORMATS = { talk: "토크 (얼굴만)", project: "프로젝트 (화면+얼굴+목소리)" };
export const DEFAULT_KO = ["AI 시대 대응", "AI 일자리 변화", "AI 에이전트 활용", "생성형 AI 비즈니스", "AI 창업", "AI 업무 자동화"];
export const DEFAULT_EN = ["AI agents business", "future of work AI", "AI startup strategy", "AI for small business", "AI strategy CEO"];
// 게임·음악·영화·스포츠·코미디·엔터테인먼트 등은 뺍니다(유튜브 카테고리 ID). 교육·과학기술·뉴스·사람과 블로그·노하우는 남김.
const SKIP_CATEGORIES = new Set(["1", "2", "10", "15", "17", "19", "20", "23", "24", "43", "44"]);
const OTHER_SCRIPT = /[\u0400-\u04FF\u0900-\u097F\u0980-\u09FF\u0600-\u06FF\u0E00-\u0E7F\u3040-\u30FF\u4E00-\u9FFF]/; // 키릴·힌디·벵골·아랍·태국·일본·한자
// 드라마·영화 몰아보기, 음악 같은 것은 카테고리가 "사람과 블로그"로 들어와도 제목으로 뺍니다.
const NOISE = /드라마|단편극|웹툰|몰아보기|full movie|\bmovie\b|\bdrama\b|playlist|asmr|\bmusic\b|노래|플레이리스트/i;
const HANGUL = /[\uAC00-\uD7A3]/;
const OTHER_LATIN = /\b(?:para|como|está|você|meu|não|pour|avec|c'est|voici|und|der|die|das|que|por|ganhar|dinheiro)\b/i;
// 언어 판정: 오디오 언어 표시가 있으면 그것, 없으면 제목 글자로 (한국어는 한글, 영어는 다른 문자·다른 라틴 언어 낱말이 없을 때)
export function langOf(title, audio = "") {
  if (/^ko/i.test(audio)) return "ko";
  if (/^en/i.test(audio)) return OTHER_SCRIPT.test(title) || HANGUL.test(title) ? "" : "en";
  if (audio) return "";
  if (HANGUL.test(title) && !OTHER_SCRIPT.test(title)) return "ko";
  if (!HANGUL.test(title) && !OTHER_SCRIPT.test(title) && !OTHER_LATIN.test(title)) return "en";
  return "";
}
const TOPIC_MODEL = { id: "claude-sonnet-5-5", price: [2, 10] }; // 주제·대본은 글맛이 중요해 Sonnet (주 1회, 약 100원)
const DRAFT_MODEL = { id: "claude-haiku-5-5", price: [0.1, 0.5] }; // 설명란 초안 같은 짧은 글
const GEMINI_MODEL = "gemini-flash-latest";
const SITE = "https://dotmate.co.kr";

const kstNow = () => new Date(Date.now() + 9 * 3600_000);
const ymd = (d) => d.toISOString().slice(0, 10);
// 이번 방송 금요일(한국 시간): 오늘이 금요일이면 오늘, 토요일부터는 다음 주 금요일
export function airDate(from = kstNow()) {
  const d = new Date(from);
  const add = (5 - d.getUTCDay() + 7) % 7;
  d.setUTCDate(d.getUTCDate() + add);
  return ymd(d);
}
// PT1H2M3S → 초
export function isoSeconds(v) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(v || ""));
  if (!m) return 0;
  return (Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 3600 + Number(m[3] || 0) * 60 + Number(m[4] || 0);
}
// 점수: 하루 조회수(로그), 반응(좋아요·댓글 비율), 채널 크기 대비 반응, 고정 채널 가산
export function scoreVideo(v, nowMs = Date.now()) {
  const days = Math.max(0.5, (nowMs - Date.parse(v.publishedAt)) / 86400_000);
  const perDay = v.views / days;
  const engage = (v.likes + 3 * v.comments) / Math.max(v.views, 1);
  const ratio = v.views / Math.max(v.subs || 0, 1000);
  const score = Math.log10(perDay + 1) * 20 + Math.min(engage * 400, 20) + Math.min(Math.log10(ratio * 10 + 1) * 8, 15) + (v.pinned ? 10 : 0);
  return { perDay: Math.round(perDay), score: Math.round(score * 10) / 10 };
}

const s = { type: "string" };
const arr = (items) => ({ type: "array", items });
const obj = (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });

export const BRAND = `닷메이트는 2017년부터 웹·앱·쇼핑몰·사내 시스템을 만들어 온 3인 개발 회사입니다.
진행자는 닷메이트의 20년 경력 기획자·PM입니다(개발자나 대표로 소개하지 마세요). 요구사항을 듣고, 분석하고, 설계·계획을 세워 끝까지 만드는 사람입니다.
닷메이트의 첫 제안은 계약 전 무료 MVP입니다. 요구사항 → 분석 → 설계·계획 → 정성껏 제작이라는 정식 개발 절차를 그대로 밟아 핵심 화면과 기능이 동작하는 MVP를 먼저 보여 주고, 고객이 써 본 뒤 계약을 정합니다. 핵심 말: "먼저 보고, 그다음에 정하세요."
지켜야 할 말투: "24시간 만에", "AI로 뚝딱"처럼 쉽게 찍어 내는 인상은 쓰지 마세요. AI는 속도를 돕는 도구일 뿐이고, 완성도는 사람의 기획과 경험에서 나온다는 관점입니다. "국내 최초" 같은 과장, 지어낸 수치는 쓰지 마세요.`;

const SUMMARY_PROMPT = `이 유튜브 영상을 한국 중소기업 대표·창업자가 볼 방송을 준비하는 사람을 위해 한국어로 요약하세요.
JSON 한 개로만 답하세요:
{"points":["핵심 주장 3개, 각 한두 문장"],"evidence":"영상이 든 근거·숫자·사례 한두 문장(없으면 빈 문자열)","quote":"인용할 만한 한 문장(한국어로 옮겨서)","quoteAt":"그 말이 나온 시각 mm:ss 또는 h:mm:ss","counter":"반론하거나 덧붙일 거리 한 문장","forSmb":"중소기업·창업자에게 주는 의미 한 문장"}
영상에 없는 내용은 지어내지 마세요.`;

let claude = null;
const anthropic = (apiKey) => {
  if (!apiKey) throw new AiError("ai_key_missing");
  claude ??= new Anthropic({ apiKey, timeout: 120_000, maxRetries: 0 });
  return claude;
};

export async function askClaude({ apiKey, model, system, input, schema, maxTokens = 6000, effort }) {
  let res;
  try {
    res = await anthropic(apiKey).messages.create({
      model: model.id,
      max_tokens: maxTokens,
      output_config: { ...(effort ? { effort } : {}), format: { type: "json_schema", schema } },
      system,
      messages: [{ role: "user", content: input }],
    }, { timeout: 240_000 });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new AiError("ai_key_invalid");
    if (e instanceof Anthropic.RateLimitError) throw new AiError("ai_rate_limited");
    if (e instanceof Anthropic.APIConnectionError) throw new AiError("ai_unreachable");
    if (e instanceof Anthropic.APIError) {
      console.error("anthropic", e.status, e.message?.slice(0, 300));
      throw new AiError(e.status === 400 && /credit|billing/i.test(e.message || "") ? "ai_billing" : "ai_error");
    }
    throw e;
  }
  const cost = ((res.usage?.input_tokens || 0) * model.price[0] + (res.usage?.output_tokens || 0) * model.price[1]) / 1e6;
  if (res.stop_reason === "refusal") throw Object.assign(new AiError("ai_refused"), { cost });
  const text = res.content.map((b) => b.text || "").join("");
  try {
    return { out: JSON.parse(text), cost };
  } catch {
    console.error("anthropic bad json", res.stop_reason);
    throw Object.assign(new AiError("ai_error"), { cost });
  }
}

// 말하기 대본 텍스트: "## 제목" 줄로 덩어리를 나눕니다(녹화 모드가 이 줄로 화면을 넘깁니다).
export function scriptText(t) {
  const parts = [`## 오프닝\n${t.hook}`];
  (t.chunks || []).forEach((c, i) => parts.push(`## ${i + 1}. ${c.head}\n${c.talk}`));
  if (t.story) parts.push(`## 내 경험에서 꺼낼 이야기\n${t.story}`);
  parts.push(`## 마무리\n${[t.dotmate, t.cta].filter(Boolean).join("\n\n")}`);
  return parts.join("\n\n");
}

// ---------- 라우트·예약 실행 ----------

export function makeBroadcastRoutes(ctx) {
  const { db, TABLE, HttpError, GetCommand, PutCommand, DeleteCommand, queryAll, strip, now, newId, str, aiUsage, addAiUsage, AI_KEY, googleKey } = ctx;
  const get = async (pk, sk) => (await db.send(new GetCommand({ TableName: TABLE, Key: { pk, sk } }))).Item;
  const put = (Item) => db.send(new PutCommand({ TableName: TABLE, Item }));
  const del = (pk, sk) => db.send(new DeleteCommand({ TableName: TABLE, Key: { pk, sk } }));
  const all = (pk) => queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": pk } });
  const lines = (v, max = 30) =>
    String(v || "")
      .split(/[,\n]/)
      .map((w) => w.trim())
      .filter(Boolean)
      .slice(0, max);
  const aiLeft = async () => {
    if (!AI_KEY) return false;
    const u = await aiUsage();
    return u.usd < (u.cap ?? Infinity);
  };
  const useAi = async (kindCost) => {
    if (kindCost) await addAiUsage(kindCost, "broadcast");
  };

  // ----- 설정 -----
  async function settings() {
    const r = (await get("SETTINGS", "broadcast")) || {};
    return {
      ko: r.ko ?? DEFAULT_KO.join(", "),
      en: r.en ?? DEFAULT_EN.join(", "),
      channels: r.channels ?? "",
      minMinutes: r.minMinutes ?? 20,
      days: r.days ?? 7,
      topN: r.topN ?? 5,
      weekday: r.weekday ?? 4,
      auto: r.auto ?? true,
      geminiKey: r.geminiKey || "",
      raw: r,
    };
  }
  const mask = (k) => (k ? `${k.slice(0, 3)}…${k.slice(-3)}` : "");
  const publicSettings = (st, gk) => ({
    ko: st.ko,
    en: st.en,
    channels: st.channels,
    minMinutes: st.minMinutes,
    days: st.days,
    topN: st.topN,
    weekday: st.weekday,
    auto: st.auto,
    geminiKey: mask(st.geminiKey),
    googleKey: gk ? "홍보 대상 설정의 Google 키 사용" : "",
  });

  // ----- YouTube -----
  async function yt(path, params, key) {
    const qs = new URLSearchParams({ ...params, key });
    let res;
    try {
      res = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${qs}`, { signal: AbortSignal.timeout(10_000) });
    } catch {
      throw new HttpError(502, "youtube_unreachable");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const reason = data?.error?.errors?.[0]?.reason || "";
      console.error("youtube", res.status, reason);
      if (/quota/i.test(reason)) throw new HttpError(429, "youtube_quota");
      if (res.status === 400 || res.status === 403) throw new HttpError(502, "youtube_key_invalid");
      throw new HttpError(502, "youtube_error");
    }
    return data;
  }

  // 고정 채널: 채널 ID(UC…), @핸들, 채널 주소 무엇이든 한 줄에 하나
  async function channelUploads(entries, key) {
    const out = [];
    for (const raw of entries.slice(0, 20)) {
      const id = /(UC[\w-]{22})/.exec(raw)?.[1];
      const handle = id ? "" : /@([\w.\-가-힣]+)/.exec(raw)?.[1] || (/^[\w.\-가-힣]+$/.test(raw) ? raw : "");
      if (!id && !handle) continue;
      const r = await yt("channels", { part: "contentDetails", ...(id ? { id } : { forHandle: `@${handle}` }) }, key);
      const ch = r.items?.[0];
      const pl = ch?.contentDetails?.relatedPlaylists?.uploads;
      if (pl) out.push({ channelId: ch.id, playlist: pl });
    }
    return out;
  }

  async function findVideos(st, key, errors) {
    const after = new Date(Date.now() - st.days * 86400_000).toISOString();
    const hits = new Map(); // id → { lang, query, pinned }
    const searches = [...lines(st.ko, 10).map((q) => ["ko", q]), ...lines(st.en, 10).map((q) => ["en", q])];
    for (const [lang, q] of searches) {
      try {
        const r = await yt(
          "search",
          { part: "snippet", type: "video", q, videoDuration: "long", publishedAfter: after, order: "viewCount", maxResults: "15", relevanceLanguage: lang, regionCode: lang === "ko" ? "KR" : "US" },
          key,
        );
        for (const it of r.items || []) if (it.id?.videoId && !hits.has(it.id.videoId)) hits.set(it.id.videoId, { lang, query: q });
      } catch (e) {
        if (e.code === "youtube_quota" || e.code === "youtube_key_invalid") throw e;
        errors.push({ source: "youtube", code: e.code || "error", detail: q });
      }
    }
    try {
      for (const ch of await channelUploads(lines(st.channels, 20), key)) {
        const r = await yt("playlistItems", { part: "contentDetails", playlistId: ch.playlist, maxResults: "10" }, key);
        for (const it of r.items || []) {
          const id = it.contentDetails?.videoId;
          if (!id || String(it.contentDetails?.videoPublishedAt || "") < after) continue;
          hits.set(id, { ...(hits.get(id) || { lang: "", query: "고정 채널" }), pinned: true });
        }
      }
    } catch (e) {
      if (e.code === "youtube_quota" || e.code === "youtube_key_invalid") throw e;
      errors.push({ source: "channels", code: e.code || "error" });
    }

    const ids = [...hits.keys()];
    const videos = [];
    for (let i = 0; i < ids.length; i += 50) {
      const r = await yt("videos", { part: "snippet,statistics,contentDetails", id: ids.slice(i, i + 50).join(","), maxResults: "50" }, key);
      for (const v of r.items || []) {
        const sn = v.snippet || {};
        if (sn.liveBroadcastContent && sn.liveBroadcastContent !== "none") continue;
        if (SKIP_CATEGORIES.has(String(sn.categoryId || "")) || NOISE.test(sn.title || "")) continue;
        const h0 = hits.get(v.id);
        const lang = langOf(sn.title || "", sn.defaultAudioLanguage || "");
        if (!lang && !h0.pinned) continue; // 한국어·영어가 아닌 영상은 고정 채널일 때만
        const seconds = isoSeconds(v.contentDetails?.duration);
        if (seconds < st.minMinutes * 60 || seconds > 4 * 3600) continue;
        videos.push({
          id: v.id,
          title: str(sn.title, 200) || v.id,
          channel: str(sn.channelTitle, 100) || "",
          channelId: sn.channelId,
          publishedAt: sn.publishedAt,
          seconds,
          lang,
          query: h0.query,
          pinned: !!h0.pinned,
          desc: str(sn.description, 600) || "",
          thumb: sn.thumbnails?.medium?.url || sn.thumbnails?.default?.url || "",
          views: Number(v.statistics?.viewCount || 0),
          likes: Number(v.statistics?.likeCount || 0),
          comments: Number(v.statistics?.commentCount || 0),
        });
      }
    }
    // 채널 구독자 수 (작은 채널에서 터진 영상 가산)
    const chIds = [...new Set(videos.map((v) => v.channelId).filter(Boolean))];
    const subs = new Map();
    for (let i = 0; i < chIds.length; i += 50) {
      const r = await yt("channels", { part: "statistics", id: chIds.slice(i, i + 50).join(","), maxResults: "50" }, key);
      for (const c of r.items || []) subs.set(c.id, c.statistics?.hiddenSubscriberCount ? 0 : Number(c.statistics?.subscriberCount || 0));
    }
    const nowMs = Date.now();
    for (const v of videos) Object.assign(v, { subs: subs.get(v.channelId) || 0 }, scoreVideo({ ...v, subs: subs.get(v.channelId) || 0 }, nowMs));
    videos.sort((a, b) => b.score - a.score);
    // 한 채널이 목록을 다 차지하지 않게 채널당 2개까지
    const per = new Map();
    const kept = videos.filter((v) => {
      const n = (per.get(v.channelId) || 0) + 1;
      per.set(v.channelId, n);
      return n <= 2;
    });
    // 미국 영상이 조회수로 한국 영상을 다 밀어내지 않게, 한국어·영어를 번갈아 놓습니다(고정 채널은 맨 앞).
    const pinned = kept.filter((v) => v.pinned);
    const ko = kept.filter((v) => !v.pinned && v.lang === "ko");
    const en = kept.filter((v) => !v.pinned && v.lang !== "ko");
    const mixed = [...pinned];
    for (let i = 0; i < Math.max(ko.length, en.length); i++) mixed.push(...[ko[i], en[i]].filter(Boolean));
    return mixed.slice(0, 40);
  }

  // ----- Gemini 요약 -----
  async function geminiKeyOf(st) {
    return st.geminiKey || (await googleKey());
  }
  async function summarize(video, key) {
    if (!key) throw new HttpError(400, "gemini_key_missing");
    const body = {
      contents: [{ parts: [{ file_data: { file_uri: `https://www.youtube.com/watch?v=${video.id}` }, video_metadata: { fps: 0.05 } }, { text: SUMMARY_PROMPT }] }],
      generationConfig: { responseMimeType: "application/json", mediaResolution: "MEDIA_RESOLUTION_LOW" },
    };
    let res;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90_000),
      });
    } catch {
      throw new HttpError(502, "gemini_unreachable");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = String(data?.error?.message || "");
      const reason = JSON.stringify(data?.error?.details || "");
      console.error("gemini", res.status, data?.error?.status, msg.slice(0, 200));
      if (res.status === 429) throw new HttpError(429, "gemini_quota");
      if (/API_KEY_INVALID/.test(reason) || /API key not valid/i.test(msg)) throw new HttpError(502, "gemini_key_invalid");
      if (res.status === 403) throw new HttpError(502, "gemini_disabled");
      if (res.status === 400) throw new HttpError(502, "gemini_video_failed");
      throw new HttpError(502, "gemini_error");
    }
    const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
    let out;
    try {
      out = JSON.parse(text.replace(/^```json\s*|```$/g, ""));
    } catch {
      throw new HttpError(502, "gemini_error");
    }
    return {
      points: (Array.isArray(out.points) ? out.points : []).map((p) => str(p, 400)).filter(Boolean).slice(0, 4),
      evidence: str(out.evidence, 400) || "",
      quote: str(out.quote, 300) || "",
      quoteAt: str(out.quoteAt, 12) || "",
      counter: str(out.counter, 300) || "",
      forSmb: str(out.forSmb, 300) || "",
      tokens: data.usageMetadata?.promptTokenCount || 0,
      at: now(),
    };
  }

  // ----- 주제 후보와 대본 (Claude) -----
  const TOPIC_SCHEMA = obj({
    topics: arr(
      obj({
        title: s, // 방송 제목 (검색되는 말)
        altTitle: s, // 궁금증을 부르는 다른 제목
        why: s, // 왜 이번 주에 이 주제인지
        hook: s, // 오프닝 30초 말
        chunks: arr(obj({ head: s, talk: s, ref: s })), // 덩어리 3개 (각 2~4분 분량, ref = 근거 영상 id)
        story: s, // 진행자 경험에서 꺼낼 질문 1~2개
        dotmate: s, // 닷메이트로 자연스럽게 잇는 말
        cta: s, // 마무리 멘트
        shorts: s, // 쇼츠로 자르기 좋은 덩어리와 이유
        thumbnail: s, // 썸네일에 넣을 글씨 (10자 안팎)
      }),
    ),
  });
  const TOPIC_SYSTEM = `${BRAND}

당신은 이 진행자의 주간 방송 작가입니다. 방송은 매주 금요일에 녹화하는 얼굴만 나오는 토크 방송(화면 자료 없음)이고, 시청자는 한국의 중소기업 대표·창업자·기획자입니다.
목표는 진행자의 관점에 공감하는 팬을 만드는 것입니다. 정보 정리 방송이 아니라 "이 소식, 저는 이렇게 봅니다"라는 관점 방송입니다.

이번 주 AI 관련 인기 롱폼 영상 요약을 읽고 방송 주제 후보 3개를 만드세요. 후보끼리 각도가 겹치지 않게 하세요(예: 하나는 지금 일어나는 변화, 하나는 대표가 당장 할 일, 하나는 오해 바로잡기).
대본 규칙:
- 말로만 전달됩니다. 짧은 문장, 숫자는 덩어리당 1~2개만, 예시는 이야기로. 표·목록을 읽게 하지 마세요.
- 덩어리(chunks)는 3개, 각 2~4분 분량(talk 6~10문장). 덩어리 하나만 떼어 쇼츠로 올려도 말이 되게 시작하세요.
- 다른 채널 영상은 "미국 ○○ 채널에서 이런 얘기가 나왔는데요"처럼 출처를 밝혀 짧게 인용하고, 진행자의 해석을 더하세요. ref에 근거 영상 id를 넣으세요(없으면 빈 문자열).
- story에는 진행자가 20년 기획·PM 경험에서 꺼내면 좋을 질문을 1~2개 쓰세요(진행자가 직접 답할 자리라 답을 지어내지 마세요).
- dotmate는 광고처럼 들리지 않게 한두 문장: 방송에서 다룬 아이디어를 직접 해 보고 싶은 사람에게 요구사항만 보내면 정식 절차로 MVP를 먼저 만들어 보여 준다는 정도.
- cta는 구독·다음 주 예고·댓글로 사연 받기 중 자연스러운 것.
- 이미 다룬 주제는 피하고, 주제 창고의 아이디어나 시청자 질문이 이번 주 흐름과 맞으면 살려 쓰세요.`;

  async function makeTopics(week, { instruction } = {}) {
    const ideas = (await all("BCIDEA")).filter((x) => !x.used).slice(0, 20);
    const eps = (await all("BCEP")).sort((a, b) => b.no - a.no).slice(0, 12);
    const top = week.videos.filter((v) => v.summary).slice(0, 8);
    const rest = week.videos.filter((v) => !v.summary).slice(0, 15);
    const input = [
      `방송일: ${week.sk} (금)`,
      eps.length ? `지난 방송 주제(피하세요):\n${eps.map((e) => `- ${e.no}화 ${e.title}`).join("\n")}` : "첫 방송입니다. 첫 회는 \"AI 시대, 어떻게 대응해 나가야 하는가\"라는 큰 주제로 시작하면 좋습니다.",
      ideas.length ? `주제 창고:\n${ideas.map((x) => `- [${x.kind || "아이디어"}] ${x.text}`).join("\n")}` : null,
      `요약한 영상:\n${top
        .map(
          (v) =>
            `### id=${v.id} | ${v.lang === "en" ? "미국·영어" : "한국"} | ${v.channel} | ${v.title} | 조회 ${v.views.toLocaleString()}\n` +
            `- 주장: ${v.summary.points.join(" / ")}\n- 근거: ${v.summary.evidence}\n- 인용: ${v.summary.quote} (${v.summary.quoteAt})\n- 반론 거리: ${v.summary.counter}\n- 중소기업에 의미: ${v.summary.forSmb}`,
        )
        .join("\n")}`,
      rest.length ? `그 밖의 인기 영상 제목:\n${rest.map((v) => `- id=${v.id} | ${v.channel} | ${v.title}${v.desc ? ` | ${v.desc.slice(0, 120)}` : ""}`).join("\n")}` : null,
      instruction ? `진행자 요청(가장 우선): ${instruction}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");
    const r = await askClaude({ apiKey: AI_KEY, model: TOPIC_MODEL, system: TOPIC_SYSTEM, input, schema: TOPIC_SCHEMA, maxTokens: 12000 });
    return { topics: (r.out.topics || []).slice(0, 3), cost: r.cost };
  }

  // 고른 주제 대본만 진행자 지시대로 다시 쓰기
  async function rewriteScript(week, instruction) {
    const schema = obj({ script: s });
    const system = `${BRAND}

당신은 이 진행자의 방송 작가입니다. 얼굴만 나오는 토크 방송의 말하기 대본을 진행자 요청대로 고치세요.
형식은 그대로 지키세요: "## 제목" 줄로 덩어리를 나누고(오프닝, 1~3 덩어리, 내 경험에서 꺼낼 이야기, 마무리), 짧은 말 문장으로 씁니다.`;
    const input = `지금 대본:\n${week.script}\n\n진행자 요청: ${instruction}`;
    const r = await askClaude({ apiKey: AI_KEY, model: TOPIC_MODEL, system, input, schema, maxTokens: 8000 });
    return { script: str(r.out.script, 20000) || week.script, cost: r.cost };
  }

  // ----- 한 주 준비 -----
  async function getWeek(key) {
    return get("BCWEEK", key);
  }
  const weekView = (w) => (w ? { ...strip(w), key: w.sk } : null);

  // step: videos(모으기·점수) → summary(영상 하나 요약) → topics(주제 후보). 예약 실행은 한 번에 다 합니다.
  async function runVideos(by) {
    const st = await settings();
    const key = await googleKey();
    if (!key) throw new HttpError(400, "google_key_missing");
    const sk = airDate();
    const prev = (await getWeek(sk)) || {};
    const errors = [];
    const started = Date.now();
    const found = await findVideos(st, key, errors);
    // 이미 요약한 영상은 요약을 이어 씁니다.
    const old = new Map((prev.videos || []).map((v) => [v.id, v]));
    const videos = found.map((v) => ({ ...v, summary: old.get(v.id)?.summary, picked: old.get(v.id)?.picked }));
    const week = {
      ...prev,
      pk: "BCWEEK",
      sk,
      videos,
      topics: prev.topics || [],
      run: { at: now(), by, found: videos.length, errors, ms: Date.now() - started },
      createdAt: prev.createdAt || now(),
      updatedAt: now(),
    };
    await put(week);
    return week;
  }

  async function runSummary(sk, videoId) {
    const week = await getWeek(sk);
    if (!week) throw new HttpError(404, "not_found");
    const v = week.videos.find((x) => x.id === videoId);
    if (!v) throw new HttpError(404, "not_found");
    const st = await settings();
    v.summary = await summarize(v, await geminiKeyOf(st));
    week.updatedAt = now();
    await put(week);
    return week;
  }

  async function runTopics(sk, instruction) {
    const week = await getWeek(sk);
    if (!week) throw new HttpError(404, "not_found");
    if (!(await aiLeft())) throw new HttpError(402, AI_KEY ? "ai_budget" : "ai_key_missing");
    let r;
    try {
      r = await makeTopics(week, { instruction: str(instruction, 500) });
    } catch (e) {
      if (e.cost) await useAi(e.cost);
      throw e;
    }
    await useAi(r.cost);
    week.topics = r.topics;
    week.topicsAt = now();
    week.aiCost = Math.round(((week.aiCost || 0) + r.cost) * 10000) / 10000;
    week.updatedAt = now();
    await put(week);
    return week;
  }

  // 예약 실행: 요일이 맞으면 모으기 → 상위 N개 요약 → 주제 후보. 매일 올린 영상 조회수 갱신.
  async function scheduled({ force = false } = {}) {
    const st = await settings();
    const out = { views: await refreshViews().catch((e) => ({ error: e.code || e.message })) };
    const today = kstNow().getUTCDay();
    if (!force && (!st.auto || today !== st.weekday)) return { ...out, skipped: "not_today" };
    let week = await runVideos("schedule");
    const gk = await geminiKeyOf(st);
    const summaryErrors = [];
    if (gk) {
      for (const v of week.videos.slice(0, st.topN)) {
        if (v.summary) continue;
        try {
          week = await runSummary(week.sk, v.id);
        } catch (e) {
          summaryErrors.push({ source: "gemini", code: e.code || "error", detail: v.title.slice(0, 40) });
          if (e.code === "gemini_key_invalid" || e.code === "gemini_disabled") break;
          if (e.code === "gemini_quota") await new Promise((r) => setTimeout(r, 20_000));
        }
      }
    } else summaryErrors.push({ source: "gemini", code: "gemini_key_missing" });
    try {
      week = await runTopics(week.sk);
    } catch (e) {
      summaryErrors.push({ source: "claude", code: e.code || e.message });
    }
    week.run = { ...week.run, errors: [...(week.run?.errors || []), ...summaryErrors] };
    await put(week);
    console.log("broadcast", JSON.stringify({ sk: week.sk, found: week.videos.length, summarized: week.videos.filter((v) => v.summary).length, topics: week.topics.length, errors: week.run.errors }));
    return { ...out, sk: week.sk, found: week.videos.length, topics: week.topics.length, errors: week.run.errors };
  }

  // ----- 방송 기록 -----
  const videoIdOf = (url) => /(?:youtu\.be\/|v=|\/shorts\/|\/live\/|\/embed\/)([\w-]{11})/.exec(String(url || ""))?.[1] || "";
  // 문의 폼 Lambda는 GetItem만 할 수 있어, 회차·제목을 코드에 같이 적어 둡니다(제목을 바꾸면 같이 고침).
  const putCode = (ep) => put({ pk: "OCODE", sk: ep.code, kind: "broadcast", episodeId: ep.id, no: ep.no, title: ep.title });
  async function newCode() {
    for (let i = 0; i < 5; i++) {
      const code = randomBytes(8).toString("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 10);
      if (code.length === 10 && !(await get("OCODE", code))) return code;
    }
    throw new HttpError(500, "code_failed");
  }
  const trackUrl = (code) => `${SITE}/?src=o-${code}`;

  async function refreshViews() {
    const key = await googleKey();
    if (!key) return { updated: 0 };
    const eps = (await all("BCEP")).filter((e) => e.videoId);
    let updated = 0;
    for (let i = 0; i < eps.length; i += 50) {
      const chunk = eps.slice(i, i + 50);
      const r = await yt("videos", { part: "statistics", id: chunk.map((e) => e.videoId).join(","), maxResults: "50" }, key);
      const by = new Map((r.items || []).map((v) => [v.id, v.statistics || {}]));
      for (const e of chunk) {
        const stt = by.get(e.videoId);
        if (!stt) continue;
        await put({ ...e, views: Number(stt.viewCount || 0), likes: Number(stt.likeCount || 0), comments: Number(stt.commentCount || 0), viewsAt: now() });
        updated++;
      }
    }
    return { updated };
  }

  function cleanEpisode(b, prev) {
    const url = b.youtubeUrl === undefined ? prev.youtubeUrl : str(b.youtubeUrl, 300) || "";
    return {
      ...prev,
      title: str(b.title, 200) ?? prev.title,
      format: Object.keys(FORMATS).includes(b.format) ? b.format : prev.format,
      recordDate: /^\d{4}-\d{2}-\d{2}$/.test(b.recordDate || "") ? b.recordDate : prev.recordDate,
      script: typeof b.script === "string" ? str(b.script, 20000) : prev.script,
      youtubeUrl: url,
      videoId: videoIdOf(url) || (url ? prev.videoId : ""),
      shortsUrls: typeof b.shortsUrls === "string" ? str(b.shortsUrls, 2000) : prev.shortsUrls,
      description: typeof b.description === "string" ? str(b.description, 5000) : prev.description,
      pinnedComment: typeof b.pinnedComment === "string" ? str(b.pinnedComment, 1000) : prev.pinnedComment,
      thumbnailText: typeof b.thumbnailText === "string" ? str(b.thumbnailText, 200) : prev.thumbnailText,
      tags: typeof b.tags === "string" ? str(b.tags, 500) : prev.tags,
      memo: typeof b.memo === "string" ? str(b.memo, 3000) : prev.memo,
      updatedAt: now(),
    };
  }

  async function createEpisode(b, user) {
    const eps = await all("BCEP");
    const no = eps.reduce((m, e) => Math.max(m, e.no || 0), 0) + 1;
    const week = b.weekKey ? await getWeek(str(b.weekKey, 10)) : null;
    const t = week && Number.isInteger(week.chosen) ? week.topics[week.chosen] : null;
    const id = newId();
    const code = await newCode();
    const refs = week ? week.videos.filter((v) => v.picked || (t?.chunks || []).some((c) => c.ref === v.id)).map((v) => ({ id: v.id, title: v.title, channel: v.channel })) : [];
    const ep = cleanEpisode(b, {
      pk: "BCEP",
      sk: String(no).padStart(4, "0"),
      id,
      no,
      title: t?.title || `${no}화`,
      format: "talk",
      recordDate: week?.sk || airDate(),
      script: week?.script || (t ? scriptText(t) : ""),
      thumbnailText: t?.thumbnail || "",
      weekKey: week?.sk,
      refs,
      code,
      youtubeUrl: "",
      createdAt: now(),
      by: user.email,
    });
    await put(ep);
    await putCode(ep);
    if (week) await put({ ...week, episodeId: id, updatedAt: now() });
    return ep;
  }

  async function findEpisode(id) {
    const ep = (await all("BCEP")).find((e) => e.id === id);
    if (!ep) throw new HttpError(404, "not_found");
    return ep;
  }

  // 설명란·고정 댓글·태그 초안 (대본 기준, Haiku로 짧게)
  async function draftAssets(ep) {
    if (!(await aiLeft())) throw new HttpError(402, AI_KEY ? "ai_budget" : "ai_key_missing");
    const schema = obj({ description: s, pinnedComment: s, tags: s, thumbnailText: s });
    const system = `${BRAND}

유튜브에 올릴 토크 방송의 설명란, 고정 댓글, 태그, 썸네일 글씨를 쓰세요.
- description: 첫 두 줄에 이 회차에서 얻는 것, 이어서 다룬 내용 3~4줄, 참고 영상 출처(제목·채널), 마지막에 "요구사항만 보내 주시면 정식 절차대로 MVP를 먼저 만들어 보여 드립니다" 안내와 링크 자리 {{LINK}}.
- pinnedComment: 시청자 사연·질문을 받는 한두 문장.
- tags: 쉼표로 10개 안팎.
- thumbnailText: 10자 안팎 큰 글씨.`;
    const input = `${ep.no}화 ${ep.title}\n\n대본:\n${String(ep.script || "").slice(0, 8000)}\n\n참고 영상:\n${(ep.refs || []).map((r) => `- ${r.title} (${r.channel}) https://youtu.be/${r.id}`).join("\n") || "없음"}`;
    let r;
    try {
      r = await askClaude({ apiKey: AI_KEY, model: DRAFT_MODEL, system, input, schema, maxTokens: 3000 });
    } catch (e) {
      if (e.cost) await useAi(e.cost);
      throw e;
    }
    await useAi(r.cost);
    const link = trackUrl(ep.code);
    const next = {
      ...ep,
      description: String(r.out.description || "").replaceAll("{{LINK}}", link).slice(0, 5000),
      pinnedComment: str(r.out.pinnedComment, 1000),
      tags: str(r.out.tags, 500),
      thumbnailText: ep.thumbnailText || str(r.out.thumbnailText, 200),
      updatedAt: now(),
    };
    await put(next);
    return next;
  }

  async function overview() {
    const sk = airDate();
    const [week, weeks, eps, ideas, st, leads, gk] = await Promise.all([getWeek(sk), all("BCWEEK"), all("BCEP"), all("BCIDEA"), settings(), all("LEAD"), googleKey()]);
    const count = new Map();
    for (const l of leads) if (l.broadcast?.episodeId) count.set(l.broadcast.episodeId, (count.get(l.broadcast.episodeId) || 0) + 1);
    const latest = week || weeks.sort((a, b) => b.sk.localeCompare(a.sk))[0] || null;
    return {
      airDate: sk,
      week: weekView(latest),
      weeks: weeks.map((w) => ({ sk: w.sk, found: w.videos?.length || 0, topics: w.topics?.length || 0, chosen: Number.isInteger(w.chosen) ? w.topics?.[w.chosen]?.title : "", episodeId: w.episodeId })).sort((a, b) => b.sk.localeCompare(a.sk)),
      episodes: eps.sort((a, b) => b.no - a.no).map((e) => ({ ...strip(e), trackUrl: trackUrl(e.code), leads: count.get(e.id) || 0 })),
      ideas: ideas.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map(strip),
      settings: publicSettings(st, gk),
      formats: FORMATS,
    };
  }

  async function authed(method, seg, body, user) {
    if (method === "GET" && seg.length === 1) return overview();
    if (method === "GET" && seg[1] === "weeks" && seg.length === 3) return { week: weekView(await getWeek(seg[2])) };

    // 단계별 실행 (관리자 버튼: 한 요청이 Lambda 시간 안에 끝나게 나눕니다)
    if (method === "POST" && seg[1] === "run" && seg.length === 2) {
      const step = body.step;
      if (step === "videos") return { week: weekView(await runVideos(user.email)) };
      const sk = str(body.weekKey, 10) || airDate();
      if (step === "summary") return { week: weekView(await runSummary(sk, str(body.videoId, 20))) };
      if (step === "topics") return { week: weekView(await runTopics(sk, body.instruction)) };
      throw new HttpError(400, "bad_step");
    }

    // PUT /broadcast/weeks/<sk> { chosen, script, picked }
    if (method === "PUT" && seg[1] === "weeks" && seg.length === 3) {
      const week = await getWeek(seg[2]);
      if (!week) throw new HttpError(404, "not_found");
      if (Number.isInteger(body.chosen) && week.topics[body.chosen]) {
        if (week.chosen !== body.chosen || !week.script) week.script = scriptText(week.topics[body.chosen]);
        week.chosen = body.chosen;
      }
      if (body.chosen === null) {
        delete week.chosen;
        delete week.script;
      }
      if (typeof body.script === "string") week.script = str(body.script, 20000);
      if (Array.isArray(body.picked)) {
        const set = new Set(body.picked);
        week.videos = week.videos.map((v) => ({ ...v, picked: set.has(v.id) }));
      }
      week.updatedAt = now();
      await put(week);
      return { week: weekView(week) };
    }
    if (method === "POST" && seg[1] === "weeks" && seg[3] === "rewrite" && seg.length === 4) {
      const week = await getWeek(seg[2]);
      if (!week?.script) throw new HttpError(404, "not_found");
      const instruction = str(body.instruction, 1000);
      if (!instruction) throw new HttpError(400, "body_required");
      if (!(await aiLeft())) throw new HttpError(402, AI_KEY ? "ai_budget" : "ai_key_missing");
      let r;
      try {
        r = await rewriteScript(week, instruction);
      } catch (e) {
        if (e.cost) await useAi(e.cost);
        throw e;
      }
      await useAi(r.cost);
      week.script = r.script;
      week.updatedAt = now();
      await put(week);
      return { week: weekView(week) };
    }

    // 방송 기록
    if (method === "POST" && seg[1] === "episodes" && seg.length === 2) {
      const ep = await createEpisode(body, user);
      return { episode: { ...strip(ep), trackUrl: trackUrl(ep.code), leads: 0 } };
    }
    if (seg[1] === "episodes" && seg.length >= 3) {
      const ep = await findEpisode(seg[2]);
      if (method === "PUT" && seg.length === 3) {
        const next = cleanEpisode(body, ep);
        await put(next);
        if (next.title !== ep.title) await putCode(next);
        if (next.videoId && next.videoId !== ep.videoId) await refreshViews().catch(() => {});
        return { episode: { ...strip((await get("BCEP", ep.sk)) || next), trackUrl: trackUrl(ep.code) } };
      }
      if (method === "POST" && seg[3] === "draft" && seg.length === 4) {
        const next = await draftAssets(ep);
        return { episode: { ...strip(next), trackUrl: trackUrl(ep.code) } };
      }
      if (method === "DELETE" && seg.length === 3) {
        await del("BCEP", ep.sk);
        await del("OCODE", ep.code);
        return { ok: true };
      }
    }

    // 주제 창고
    if (method === "POST" && seg[1] === "ideas" && seg.length === 2) {
      const text = str(body.text, 1000);
      if (!text) throw new HttpError(400, "body_required");
      const id = newId();
      const item = { pk: "BCIDEA", sk: id, id, text, kind: ["아이디어", "주제 후보", "시청자 질문"].includes(body.kind) ? body.kind : "아이디어", used: false, createdAt: now() };
      await put(item);
      return { idea: strip(item) };
    }
    if (seg[1] === "ideas" && seg.length === 3) {
      const prev = await get("BCIDEA", seg[2]);
      if (!prev) throw new HttpError(404, "not_found");
      if (method === "DELETE") {
        await del("BCIDEA", seg[2]);
        return { ok: true };
      }
      if (method === "PUT") {
        const item = { ...prev, text: str(body.text, 1000) || prev.text, used: typeof body.used === "boolean" ? body.used : prev.used, updatedAt: now() };
        await put(item);
        return { idea: strip(item) };
      }
    }

    if (method === "PUT" && seg[1] === "settings" && seg.length === 2) {
      const prev = await settings();
      let geminiKey = prev.raw.geminiKey || "";
      if (body.geminiKey === "") geminiKey = "";
      else if (typeof body.geminiKey === "string" && !body.geminiKey.includes("…")) {
        if (!/^[A-Za-z0-9_-]{20,80}$/.test(body.geminiKey.trim())) throw new HttpError(400, "key_invalid");
        geminiKey = body.geminiKey.trim();
      }
      const n = (v, min, max, d) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Math.round(Number(v)))) : d);
      const item = {
        pk: "SETTINGS",
        sk: "broadcast",
        ko: str(body.ko, 1000) ?? prev.ko,
        en: str(body.en, 1000) ?? prev.en,
        channels: typeof body.channels === "string" ? str(body.channels, 3000) : prev.channels,
        minMinutes: n(body.minMinutes, 5, 120, prev.minMinutes),
        days: n(body.days, 1, 14, prev.days),
        topN: n(body.topN, 0, 8, prev.topN),
        weekday: n(body.weekday, 0, 6, prev.weekday),
        auto: typeof body.auto === "boolean" ? body.auto : prev.auto,
        geminiKey: geminiKey || undefined,
        updatedAt: now(),
        by: user.email,
      };
      await put(item);
      return { settings: publicSettings(await settings(), await googleKey()) };
    }
    throw new HttpError(404, "not_found");
  }

  return { authed, scheduled, refreshViews };
}
