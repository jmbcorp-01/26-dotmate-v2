// 유튜브 매일 발행: @dotmateai 채널에 하루 쇼츠 1편 + 홍보 영상 1편
//
// 매일 09:00(한국 시간) 자동:
//  1) 오늘 주제를 고릅니다. 관리자가 적어 둔 "주제 창고" → 포트폴리오 사례 → 자주 받는 질문 → 방송 주제 순으로 돌리고, 최근 30일에 쓴 소재는 건너뜁니다.
//  2) Claude가 그 소재의 사실만으로 쇼츠·홍보 영상 대본(장면별 내레이션·화면 문구·이미지·포즈)과 제목·설명·태그를 씁니다.
//  3) 영상 Lambda(dotmate-video)가 대표님 목소리(ElevenLabs)로 읽고 움직이는 글자·실제 화면·비교·대화 장면으로 편집해 mp4를 만듭니다.
// 대표님은 관리자 "유튜브"에서 미리 보고 고친 뒤 "승인"을 누르면, 정해 둔 시간(기본 쇼츠 12:00, 홍보 19:00)에 공개되도록 예약 업로드합니다.
// 설명란에는 영상마다 추적 링크(무료 점검 신청 ?src=o-…)를 넣어 어떤 영상에서 문의가 왔는지 리드에 남깁니다.
//
// 저장:  pk=YTV       sk=<YYYY-MM-DD>#shorts|promo   영상 한 편 (주제, 대본, 렌더 결과, 유튜브 업로드 상태, 조회수)
//        pk=SETTINGS  sk=youtube                     구글 연결(클라이언트·refresh token), 채널, ElevenLabs 키·목소리, 시간, 주제 창고
//        pk=OCODE     sk=<10자 코드>                 kind=youtube, label (문의 폼 Lambda가 출처를 찾을 때 씀)
// 필요한 권한(역할 dotmate-sales-api-role): lambda:InvokeFunction on dotmate-video (infra/video/README.md)
import { randomBytes } from "node:crypto";
import { AiError } from "./ai-score.mjs";
import { BRAND, askClaude } from "./broadcast.mjs";

const SITE = "https://dotmate.co.kr";
const REVIEW_URL = `${SITE}/start/review/`;
const VIDEO_FN = process.env.VIDEO_FN || "dotmate-video";
const SCRIPT_MODEL = { id: "claude-sonnet-5-5", price: [2, 10] }; // 대본은 말맛이 중요해 Sonnet (하루 1회, 두 편 합쳐 약 60~100원)
const KINDS = ["shorts", "promo"];
const SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly";
export const STATUS = {
  scripting: "대본 쓰는 중",
  rendering: "영상 만드는 중",
  ready: "검토 대기",
  edited: "고친 대본 (다시 만들기 필요)",
  uploading: "올리는 중",
  scheduled: "예약됨",
  published: "공개됨",
  failed: "실패",
  skipped: "건너뜀",
};

// 소재가 떨어지지 않게 늘 쓸 수 있는 질문들 (닷메이트가 실제로 하는 일과 절차만)
export const EVERGREEN = [
  "외주 개발 견적이 업체마다 몇 배씩 차이 나는 이유",
  "계약 전에 무료 MVP부터 보는 게 왜 안전한가",
  "MVP가 정확히 뭔지, 시제품·데모와 무엇이 다른지",
  "요구사항 정리가 안 된 상태로 개발을 맡기면 생기는 일",
  "다른 업체가 만들다 멈춘 프로젝트, 이어받을 수 있을까",
  "AI로 직접 만들다 멈춘 서비스, 어디서부터 점검해야 할까",
  "사내 시스템(ERP) 만들기 전에 꼭 정해야 할 세 가지",
  "쇼핑몰을 직접 개발할지 솔루션을 쓸지 고르는 기준",
  "앱부터 만들까, 웹부터 만들까",
  "개발 업체와 일할 때 일정이 밀리는 진짜 이유",
  "기획서 없이도 개발 상담을 받을 수 있을까",
  "중소기업이 AI를 업무에 붙일 때 작게 시작하는 법",
  "개발 완료 후 운영·유지보수는 어떻게 맡겨야 할까",
  "플랫폼 아이디어를 가장 적은 비용으로 검증하는 순서",
];

const kstNow = () => new Date(Date.now() + 9 * 3600_000);
const ymd = (d) => d.toISOString().slice(0, 10);
const todayKst = () => ymd(kstNow());
const s = { type: "string" };
const int = { type: "integer" };
const arr = (items) => ({ type: "array", items });
const obj = (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });

const TYPES = ["say", "image", "big", "list", "compare", "chat"];
const MOODS = ["tense", "curious", "calm", "warm", "bright", "drive"]; // 배경 음악 분위기(infra/video assets/music)
const SCENE = obj({ type: { type: "string", enum: TYPES }, say: s, cap: s, items: arr(s), image: int, mood: { type: "string", enum: MOODS } });
const VIDEO = obj({ title: s, hook: s, thumb: s, scenes: arr(SCENE), description: s, tags: arr(s) });
const SCRIPT_SCHEMA = obj({ topic: s, shorts: VIDEO, promo: VIDEO, facts: arr(s) });
const ONE_SCHEMA = obj({ video: VIDEO });

const RULES = `${BRAND}

당신은 닷메이트 유튜브 채널(@dotmateai)의 작가입니다. 영상의 목소리는 닷메이트 기획자 본인이 1인칭으로 직접 말하는 것처럼 씁니다("저희는", "제가 보기엔").
- 말로 읽는 글입니다. 짧은 문장, 입말, 존댓말(~요/~습니다 섞기). 한 장면의 say는 1~2문장, 50자 안팎.
- 영상 전체의 say를 이어서 한 번에 녹음합니다. 장면이 바뀌어도 한 사람이 이야기하듯 이어지게 쓰고(그러면, 그래서, 그런데 같은 이음말), 쉼표는 숨 쉬는 곳에만 아껴 쓰세요.
- type은 장면 종류입니다. 사람이 편집한 영상처럼 계속 바꿔 주세요(같은 종류를 연달아 쓰지 않기).
  say: 말하는 글자. say의 낱말이 목소리에 맞춰 하나씩 크게 나타남. 첫 장면과 마지막 장면은 say로. 한 편에 2~4번.
  image: 실제 화면을 보여 줌. 주어진 이미지가 그 말과 정말 맞을 때만. 맞는 게 없으면 쓰지 마세요.
  big: 화면 가득 큰 글자 한 방. 반전·핵심 문장에만, 한 편에 1~2번.
  compare: 흔한 방식과 닷메이트 방식 비교. items에 정확히 2개(앞이 흔한 방식, 뒤가 닷메이트 방식, 각 10자 이내), say에서 두 낱말을 그 순서로 말함. 한 편에 1번까지.
  chat: 고객과 외주사의 흔한 대화를 말풍선으로 보여 줌. items에 2~4개(각 20자 이내), 첫째·셋째는 외주사, 둘째·넷째는 고객. 화면에 "예시 대화"라고 표시됨. 실제 고객이나 회사 이름은 쓰지 않음. 한 편에 1번까지.
  list: 항목 2~4개가 말에 맞춰 쌓임. items에 말하는 순서대로 짧게(12자 이내), 첫 낱말은 say에 나오는 낱말과 같게.
- cap은 화면에 크게 뜨는 핵심 문구(16자 이내, 마침표 없이). 자막이 따로 나오니 say를 그대로 반복하지 마세요. 단, say 장면의 cap은 화면에 뜨지 않고 빨간색으로 강조할 낱말 1~2개를 say에 나온 그대로 띄어쓰기로 적습니다.
- items는 list·compare·chat이 아니면 빈 배열, image는 image 장면의 이미지 번호(0부터), 아니면 -1.
- mood는 그 장면에 깔리는 배경 음악입니다. 내용의 흐름에 맞추세요: tense 문제·위기, curious 질문·흔한 실수, calm 차분한 설명·절차, warm 사례·공감, bright 해결책·제안·마무리, drive 빠른 전개·비교.
  이어지는 장면은 같은 mood를 유지하고, 이야기가 바뀌는 곳에서만 바꿉니다(쇼츠 1번, 홍보 영상 2번까지).
- 소재에 "고객이 계약했다, 성과가 났다"가 없으면 그렇게 들리게 말하지 마세요. 시안이나 MVP는 시안·MVP라고 말합니다.
- 주어진 소재에 없는 사실·숫자·고객 이름·기간을 지어내지 마세요. 모르면 일반적인 절차와 관점으로 말하세요.
- 광고처럼 들리지 않게, 시청자(중소기업 대표·창업자·기획 담당자)의 고민에서 시작해 도움이 되는 관점을 주고, 마지막에만 닷메이트를 짧게 연결합니다.
- 마지막 장면은 행동 유도: "계약 전 무료 MVP 점검, 설명란 링크에서 신청하실 수 있어요" 같은 한 문장.
- 매일 올라가는 영상이라 같은 틀로 찍어 낸 느낌이 나지 않게, 시작 방식(질문·사례·반전·숫자 없는 비교 등)과 전개를 소재마다 바꾸세요.

쇼츠(세로, 35~45초): 장면 5~7개, say 합계 230~300자. 첫 장면 2초 안에 궁금증을 거는 문장. title은 40자 이내 + 끝에 " #shorts". hook은 화면 맨 위 제목(14자 이내). thumb은 빈 문자열이어도 됩니다.
홍보 영상(가로, 70~100초): 장면 8~11개, say 합계 480~650자. 문제 → 흔한 실수 → 닷메이트의 방식(요구사항 → 분석 → 설계·계획 → 제작, 계약 전 무료 MVP) → 사례(소재에 있을 때만) → 행동 유도. title은 50자 이내. hook은 화면 위 제목(20자 이내). thumb은 썸네일 큰 글씨(2줄, 줄당 7자 안팎, 줄바꿈은 \\n).
description: 3~5문장 요약(링크는 넣지 마세요, 시스템이 붙입니다). tags: 한국어 태그 6~10개(# 없이).
facts: 대본에 쓴 사실의 출처를 "소재의 어느 부분" 형태로 짧게.`;

const noAngle = (v, n) => String(v || "").replace(/[<>]/g, "").trim().slice(0, n);
function sceneClean(x, images) {
  const say = String(x?.say || "").trim().slice(0, 240);
  if (!say) return null;
  const i = Number.isInteger(x?.image) ? x.image : Number(x?.image);
  return {
    type: TYPES.includes(x?.type) ? x.type : "say",
    say,
    cap: String(x?.cap || "").trim().slice(0, 40),
    items: (Array.isArray(x?.items) ? x.items : []).map((v) => String(v).trim().slice(0, 24)).filter(Boolean).slice(0, 4),
    image: Number.isInteger(i) && i >= 0 && i < images.length ? images[i].url : typeof x?.image === "string" && /^https:\/\//.test(x.image) ? x.image.slice(0, 500) : "",
    mood: MOODS.includes(x?.mood) ? x.mood : "calm",
  };
}

export function makeYoutubeRoutes(ctx) {
  const { db, TABLE, HttpError, GetCommand, PutCommand, DeleteCommand, queryAll, strip, now, str, aiUsage, addAiUsage, AI_KEY } = ctx;
  const get = async (pk, sk) => (await db.send(new GetCommand({ TableName: TABLE, Key: { pk, sk } }))).Item;
  const put = (Item) => db.send(new PutCommand({ TableName: TABLE, Item }));
  const del = (pk, sk) => db.send(new DeleteCommand({ TableName: TABLE, Key: { pk, sk } }));
  const all = (pk) => queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": pk } });
  const lines = (v, max = 100) =>
    String(v || "")
      .split("\n")
      .map((w) => w.trim())
      .filter(Boolean)
      .slice(0, max);
  const mask = (k) => (k ? `${k.slice(0, 4)}…${k.slice(-4)}` : "");

  // ----- 설정 -----
  async function settings() {
    const r = (await get("SETTINGS", "youtube")) || {};
    return {
      clientId: r.clientId || "",
      clientSecret: r.clientSecret || "",
      refreshToken: r.refreshToken || "",
      channel: r.channel || null,
      elevenKey: r.elevenKey || "",
      voiceId: r.voiceId || "bqylkXdwLNLiZFUHEqxl", // 대표님 목소리 (2027-01-02 새해 인사 영상으로 학습)
      voiceModel: r.voiceModel || "eleven_multilingual_v2", // 대표님 선택(2027-01-02): 안정적인 A
      voiceSpeed: r.voiceSpeed || 1.08,
      auto: r.auto ?? true,
      shortsTime: r.shortsTime || "12:00",
      promoTime: r.promoTime || "19:00",
      kinds: r.kinds || ["shorts", "promo"],
      ideas: r.ideas || "",
      usedIdeas: r.usedIdeas || [],
      aiLabel: r.aiLabel ?? false,
      raw: r,
    };
  }
  const publicSettings = (st) => ({
    clientId: st.clientId,
    clientSecret: mask(st.clientSecret),
    connected: !!st.refreshToken,
    channel: st.channel,
    elevenKey: mask(st.elevenKey),
    voiceId: st.voiceId,
    voiceModel: st.voiceModel,
    voiceSpeed: st.voiceSpeed,
    auto: st.auto,
    shortsTime: st.shortsTime,
    promoTime: st.promoTime,
    kinds: st.kinds,
    ideas: st.ideas,
    usedIdeas: st.usedIdeas,
    aiLabel: st.aiLabel,
  });
  async function saveSettings(patch) {
    const cur = (await get("SETTINGS", "youtube")) || { pk: "SETTINGS", sk: "youtube" };
    await put({ ...cur, ...patch, updatedAt: now() });
  }

  // ----- 구글 로그인 (OAuth) -----
  async function googleToken(st) {
    if (!st.refreshToken) throw new HttpError(400, "yt_not_connected");
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: st.clientId, client_secret: st.clientSecret, refresh_token: st.refreshToken, grant_type: "refresh_token" }),
      signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok || !data.access_token) {
      console.error("google token", res?.status, data?.error);
      throw new HttpError(502, data?.error === "invalid_grant" ? "yt_reconnect" : "yt_token_failed");
    }
    return data.access_token;
  }
  async function ytApi(token, path, { method = "GET", query = {}, body } = {}) {
    const qs = new URLSearchParams(query);
    const res = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${qs}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20_000),
    }).catch(() => null);
    if (!res) throw new HttpError(502, "youtube_unreachable");
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const reason = data?.error?.errors?.[0]?.reason || data?.error?.status || "";
      console.error("youtube api", path, res.status, reason, data?.error?.message?.slice(0, 200));
      if (/quota/i.test(reason)) throw new HttpError(429, "youtube_quota");
      if (/youtubeSignupRequired|channelNotFound/i.test(reason)) throw new HttpError(400, "yt_no_channel");
      throw new HttpError(502, "youtube_error");
    }
    return data;
  }
  function authUrl(st, redirectUri, state) {
    if (!st.clientId || !st.clientSecret) throw new HttpError(400, "yt_client_missing");
    const q = new URLSearchParams({
      client_id: st.clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: SCOPES,
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      state,
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
  }
  async function connect(code, redirectUri) {
    const st = await settings();
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: st.clientId, client_secret: st.clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
      signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res?.ok || !data.refresh_token) {
      console.error("google code", res?.status, data?.error, data?.error_description);
      throw new HttpError(400, data.access_token ? "yt_no_refresh" : "yt_code_failed");
    }
    const ch = await ytApi(data.access_token, "channels", { query: { part: "snippet,statistics", mine: "true" } });
    const c = ch.items?.[0];
    if (!c) throw new HttpError(400, "yt_no_channel");
    const channel = { id: c.id, title: c.snippet?.title, handle: c.snippet?.customUrl || "", thumb: c.snippet?.thumbnails?.default?.url || "", subs: Number(c.statistics?.subscriberCount || 0) };
    await saveSettings({ refreshToken: data.refresh_token, channel, connectedAt: now() });
    return channel;
  }

  // ----- 소재 고르기 -----
  async function materials() {
    const [ports, weeks] = await Promise.all([all("PORT"), all("BCWEEK").catch(() => [])]);
    const cases = ports
      .filter((p) => p.publish === true && !p.hidden && p.title) // 홈페이지에 공개한 사례만
      .map((p) => {
        const images = [];
        const push = (url, alt) => url && /^https:\/\//.test(url) && images.length < 6 && !images.some((x) => x.url === url) && images.push({ url, alt: alt || "" });
        push(p.image, "대표 화면");
        for (const x of p.mvpCase?.build?.screens || []) push(x.src, x.alt);
        const m = p.mvpCase;
        const facts = [
          `사례: ${p.title || ""} (${p.client || "고객사 비공개"}, 상태 ${p.status || "표시 없음"}, ${p.category || p.industry || ""}, ${p.period || ""})`,
          p.summary && `요약: ${p.summary}`,
          p.problem?.length && `문제: ${p.problem.join(" / ")}`,
          p.solution?.length && `해결: ${p.solution.join(" / ")}`,
          p.results?.length && `결과: ${p.results.join(" / ")}`,
          m?.requirement?.summary && `요구사항: ${m.requirement.summary}`,
          m?.analysis?.problem && `분석한 핵심 문제: ${m.analysis.problem}`,
          m?.analysis?.scope?.length && `MVP 범위: ${m.analysis.scope.join(" / ")}`,
          m?.design?.flow?.length && `화면 흐름: ${m.design.flow.map((f) => f.name).join(" → ")}`,
          m?.build?.features?.length && `핵심 기능: ${m.build.features.join(" / ")}`,
          p.mvp && "이 사례는 계약 전 무료 MVP로 만든 것입니다. 고객 반응·계약 여부는 소재에 적힌 것만 말하세요.",
        ].filter(Boolean);
        return { source: "portfolio", ref: `port:${p.sk}`, title: p.title || p.client, facts, images };
      });
    const shows = weeks
      .filter((w) => Number.isInteger(w.chosen) && w.topics?.[w.chosen])
      .map((w) => {
        const t = w.topics[w.chosen];
        return {
          source: "broadcast",
          ref: `bc:${w.sk}`,
          title: t.title,
          facts: [`금요일 방송 주제: ${t.title}`, t.why, t.hook, ...(t.chunks || []).map((c) => `${c.head}: ${c.talk}`), t.dotmate].filter(Boolean),
          images: [],
        };
      });
    return { cases, shows };
  }

  async function pickTopic(st, recentRefs, forced) {
    if (forced) return { source: "manual", ref: `manual:${forced.slice(0, 40)}`, title: forced, facts: [`관리자가 정한 주제: ${forced}`], images: [] };
    const ideas = lines(st.ideas).filter((x) => !st.usedIdeas.includes(x));
    if (ideas.length) return { source: "idea", ref: `idea:${ideas[0].slice(0, 60)}`, title: ideas[0], facts: [`주제 창고에 적어 둔 주제: ${ideas[0]}`], images: [], idea: ideas[0] };
    const { cases, shows } = await materials();
    const fresh = (list) => list.filter((x) => !recentRefs.has(x.ref));
    const day = Math.floor(Date.now() / 86400_000);
    const order = [
      ["portfolio", fresh(cases)],
      ["faq", fresh(EVERGREEN.map((q) => ({ source: "faq", ref: `faq:${q}`, title: q, facts: [`자주 받는 질문: ${q}`], images: [] })))],
      ["portfolio", fresh(cases)],
      ["broadcast", fresh(shows)],
    ];
    for (let k = 0; k < order.length; k++) {
      const [, list] = order[(day + k) % order.length];
      if (list.length) return list[(day * 7) % list.length];
    }
    // 다 썼으면 가장 오래전에 쓴 질문부터 다시
    return { source: "faq", ref: `faq:${EVERGREEN[day % EVERGREEN.length]}`, title: EVERGREEN[day % EVERGREEN.length], facts: [`자주 받는 질문: ${EVERGREEN[day % EVERGREEN.length]}`], images: [] };
  }

  // 그림이 없는 소재엔 닷메이트 포트폴리오 대표 화면을 곁들일 수 있게 몇 장 붙입니다(설명과 맞을 때만 고르라고 지시).
  async function withFillerImages(topic) {
    if (topic.images.length >= 3) return topic;
    const { cases } = await materials();
    const extra = cases
      .flatMap((c) => c.images.slice(0, 1).map((im) => ({ url: im.url, alt: `닷메이트 포트폴리오 "${c.title}" 화면 (이 사례를 말할 때만)` })))
      .slice(0, 6 - topic.images.length);
    return { ...topic, images: [...topic.images, ...extra] };
  }

  const aiLeft = async () => {
    if (!AI_KEY) throw new HttpError(503, "ai_key_missing");
    const u = await aiUsage();
    if (u.usd >= (u.cap ?? Infinity)) throw new HttpError(402, "ai_budget");
  };
  async function claude(system, input, schema) {
    try {
      const r = await askClaude({ apiKey: AI_KEY, model: SCRIPT_MODEL, system, input, schema, maxTokens: 16000, effort: "medium" }); // 생각하는 토큰도 한도에 들어가므로 넉넉히
      await addAiUsage(r.cost, "youtube");
      return r;
    } catch (e) {
      if (e.cost) await addAiUsage(e.cost, "youtube");
      if (e instanceof AiError) throw new HttpError(e.code === "ai_key_missing" ? 503 : 502, e.code);
      throw e;
    }
  }
  function topicInput(topic, recentTitles, instruction) {
    return [
      `오늘 소재: ${topic.title}`,
      `소재 내용:\n${topic.facts.map((f) => `- ${f}`).join("\n")}`,
      `쓸 수 있는 이미지(번호: 설명):\n${topic.images.map((im, i) => `${i}: ${im.alt || "화면"}`).join("\n") || "(없음: 모든 장면 image=-1)"}`,
      recentTitles.length ? `최근에 올린 제목(겹치지 않게):\n${recentTitles.slice(0, 20).join("\n")}` : "",
      instruction ? `추가 지시: ${instruction}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  // ----- 영상 항목 -----
  const itemKey = (date, kind) => `${date}#${kind}`;
  const publishAtOf = (date, hhmm) => {
    const [h, m] = String(hhmm || "12:00").split(":").map(Number);
    return new Date(Date.UTC(...date.split("-").map((v, i) => (i === 1 ? Number(v) - 1 : Number(v))), (h || 0) - 9, m || 0)).toISOString();
  };
  async function newCode() {
    for (let i = 0; i < 5; i++) {
      const code = randomBytes(8).toString("base64url").replace(/[^A-Za-z0-9]/g, "").slice(0, 10);
      if (code.length === 10 && !(await get("OCODE", code))) return code;
    }
    throw new HttpError(500, "code_failed");
  }
  const trackUrl = (code) => `${REVIEW_URL}?src=o-${code}`;
  const KIND_LABEL = { shorts: "쇼츠", promo: "홍보 영상" };

  function fullDescription(it) {
    const sc = it.script || {};
    const tags = (sc.tags || []).slice(0, 6).map((t) => `#${String(t).replace(/\s+/g, "")}`);
    return [
      sc.description || "",
      "",
      `▶ 계약 전 무료 MVP 점검 신청: ${trackUrl(it.code)}`,
      `▶ 닷메이트: ${SITE}`,
      "",
      "닷메이트는 요구사항 → 분석 → 설계·계획 → 제작의 정식 절차로, 계약 전에 핵심 화면이 동작하는 MVP를 먼저 보여 드립니다.",
      "",
      [it.kind === "shorts" ? "#shorts" : "", ...tags].filter(Boolean).join(" "),
    ]
      .join("\n")
      .slice(0, 4900);
  }

  async function invokeRender(it) {
    try {
      const { LambdaClient, InvokeCommand } = await import("@aws-sdk/client-lambda");
      const lambda = new LambdaClient({});
      await lambda.send(new InvokeCommand({ FunctionName: VIDEO_FN, InvocationType: "Event", Payload: Buffer.from(JSON.stringify({ key: { pk: "YTV", sk: it.sk } })) }));
    } catch (e) {
      console.error("video invoke", e?.name);
      throw new HttpError(503, e?.name === "AccessDeniedException" || e?.name === "ResourceNotFoundException" ? "video_not_ready" : "video_failed");
    }
  }
  async function startRender(it) {
    it.rev = (it.rev || 0) + 1;
    it.status = "rendering";
    it.error = undefined;
    it.renderAt = now();
    it.updatedAt = now();
    await put(it);
    try {
      await invokeRender(it);
    } catch (e) {
      it.status = "failed";
      it.error = e.code || "video_failed";
      await put(it);
      throw e;
    }
    return it;
  }

  async function recent() {
    const items = await all("YTV");
    return items.sort((a, b) => (a.sk < b.sk ? 1 : -1));
  }

  // 오늘(또는 지정한 날) 두 편 만들기: 소재 고르기 → 대본 → 렌더 시작
  async function make({ date = todayKst(), topic: forced = "", kinds, by = "schedule", instruction = "" } = {}) {
    const st = await settings();
    kinds = (kinds || st.kinds).filter((k) => KINDS.includes(k));
    if (!kinds.length) throw new HttpError(400, "bad_kind");
    if (!st.elevenKey) throw new HttpError(400, "voice_missing"); // 대본 비용이 나가기 전에 확인
    await aiLeft();
    const items = await recent();
    const since = ymd(new Date(Date.now() - 30 * 86400_000));
    const recentRefs = new Set(items.filter((x) => x.sk >= since).map((x) => x.topic?.ref).filter(Boolean));
    const recentTitles = [...new Set(items.map((x) => x.script?.title).filter(Boolean))];
    const topic = await withFillerImages(await pickTopic(st, recentRefs, str(forced, 200)));
    const { out, cost } = await claude(RULES, topicInput(topic, recentTitles, instruction), SCRIPT_SCHEMA);
    if (topic.idea) await saveSettings({ usedIdeas: [...st.usedIdeas, topic.idea].slice(-300) });
    const made = [];
    for (const kind of kinds) {
      const v = out[kind];
      const scenes = (v?.scenes || []).map((x) => sceneClean(x, topic.images)).filter(Boolean).slice(0, 14);
      const prev = await get("YTV", itemKey(date, kind));
      if (prev?.youtube?.id) continue; // 이미 올린 날은 덮지 않습니다
      const it = {
        pk: "YTV",
        sk: itemKey(date, kind),
        date,
        kind,
        code: prev?.code || (await newCode()),
        topic: { source: topic.source, ref: topic.ref, title: out.topic || topic.title, facts: out.facts || [], material: topic.facts.slice(0, 20) },
        images: topic.images,
        script: {
          title: noAngle(v?.title, 100),
          hook: String(v?.hook || "").slice(0, 40),
          thumb: String(v?.thumb || "").slice(0, 40),
          scenes,
          description: String(v?.description || "").slice(0, 2000),
          tags: (v?.tags || []).map((t) => String(t).slice(0, 30)).slice(0, 12),
        },
        publishAt: publishAtOf(date, kind === "shorts" ? st.shortsTime : st.promoTime),
        aiCost: Math.round((cost / kinds.length) * 10000) / 10000,
        by,
        rev: prev?.rev || 0,
        createdAt: prev?.createdAt || now(),
      };
      await put({ pk: "OCODE", sk: it.code, kind: "youtube", label: `유튜브 ${KIND_LABEL[kind]}: ${it.script.title}`.slice(0, 120), date, videoKind: kind });
      // 렌더를 시작하지 못해도 대본은 남습니다(항목이 실패로 표시되고 화면에서 다시 만들 수 있음)
      made.push(await startRender(it).catch(() => it));
    }
    return made;
  }

  async function rewrite(it, instruction) {
    await aiLeft();
    const topic = { title: it.topic?.title || "", facts: it.topic?.material || it.topic?.facts || [], images: it.images || [] };
    const input = `${topicInput(topic, [], instruction)}\n\n지금 대본(${it.kind === "shorts" ? "쇼츠" : "홍보 영상"}):\n${JSON.stringify(it.script)}\n\n위 지시에 맞게 이 ${it.kind === "shorts" ? "쇼츠" : "홍보 영상"} 한 편만 다시 쓰세요.`;
    const { out, cost } = await claude(RULES, input, ONE_SCHEMA);
    const v = out.video || {};
    it.script = {
      title: noAngle(v.title || it.script.title, 100),
      hook: String(v.hook || "").slice(0, 40),
      thumb: String(v.thumb || "").slice(0, 40),
      scenes: (v.scenes || []).map((x) => sceneClean(x, it.images || [])).filter(Boolean).slice(0, 14),
      description: String(v.description || "").slice(0, 2000),
      tags: (v.tags || []).map((t) => String(t).slice(0, 30)).slice(0, 12),
    };
    it.aiCost = Math.round(((it.aiCost || 0) + cost) * 10000) / 10000;
    return startRender(it);
  }

  // ----- 유튜브 업로드 (승인) -----
  async function upload(it) {
    const st = await settings();
    if (!it.video?.url) throw new HttpError(400, "video_not_ready");
    const token = await googleToken(st);
    const file = await fetch(it.video.url, { signal: AbortSignal.timeout(60_000) }).catch(() => null);
    if (!file?.ok) throw new HttpError(502, "video_fetch_failed");
    const bytes = Buffer.from(await file.arrayBuffer());
    const future = Date.parse(it.publishAt) > Date.now() + 10 * 60_000;
    const meta = {
      snippet: { title: it.script.title.slice(0, 100), description: fullDescription(it), tags: it.script.tags, categoryId: "28", defaultLanguage: "ko", defaultAudioLanguage: "ko" },
      status: {
        privacyStatus: future ? "private" : "public",
        ...(future ? { publishAt: new Date(it.publishAt).toISOString() } : {}),
        selfDeclaredMadeForKids: false,
        embeddable: true,
        containsSyntheticMedia: !!st.aiLabel,
      },
    };
    const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": String(bytes.length) },
      body: JSON.stringify(meta),
      signal: AbortSignal.timeout(20_000),
    }).catch(() => null);
    const loc = init?.headers.get("location");
    if (!init?.ok || !loc) {
      const err = init ? await init.json().catch(() => ({})) : {};
      const reason = err?.error?.errors?.[0]?.reason || "";
      console.error("yt upload init", init?.status, reason, err?.error?.message?.slice(0, 200));
      if (/quota|uploadLimitExceeded/i.test(reason)) throw new HttpError(429, "youtube_quota");
      throw new HttpError(502, "yt_upload_failed");
    }
    const up = await fetch(loc, { method: "PUT", headers: { "Content-Type": "video/mp4", "Content-Length": String(bytes.length) }, body: bytes, signal: AbortSignal.timeout(200_000) }).catch(() => null);
    const data = up ? await up.json().catch(() => ({})) : {};
    if (!up?.ok || !data.id) {
      console.error("yt upload put", up?.status, data?.error?.message?.slice(0, 200));
      throw new HttpError(502, "yt_upload_failed");
    }
    const youtube = { id: data.id, url: it.kind === "shorts" ? `https://www.youtube.com/shorts/${data.id}` : `https://youtu.be/${data.id}`, uploadedAt: now(), publishAt: future ? it.publishAt : now() };
    // 가로 영상은 만든 썸네일을 붙입니다(채널 전화번호 인증 전이면 실패해도 업로드는 그대로 둡니다).
    if (it.kind === "promo" && it.video.thumb) {
      try {
        const img = await fetch(it.video.thumb, { signal: AbortSignal.timeout(20_000) });
        const buf = Buffer.from(await img.arrayBuffer());
        const t = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${data.id}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "image/jpeg" },
          body: buf,
          signal: AbortSignal.timeout(30_000),
        });
        youtube.thumbSet = t.ok;
        if (!t.ok) youtube.thumbError = (await t.json().catch(() => ({})))?.error?.errors?.[0]?.reason || String(t.status);
      } catch {
        youtube.thumbSet = false;
      }
    }
    return youtube;
  }

  async function refreshStats() {
    const st = await settings();
    if (!st.refreshToken) return { updated: 0 };
    const items = (await recent()).filter((x) => x.youtube?.id && x.sk >= ymd(new Date(Date.now() - 60 * 86400_000)));
    if (!items.length) return { updated: 0 };
    const token = await googleToken(st);
    let updated = 0;
    for (let i = 0; i < items.length; i += 50) {
      const part = items.slice(i, i + 50);
      const r = await ytApi(token, "videos", { query: { part: "statistics,status", id: part.map((x) => x.youtube.id).join(",") } });
      const byId = new Map((r.items || []).map((v) => [v.id, v]));
      for (const it of part) {
        const v = byId.get(it.youtube.id);
        if (!v) continue;
        it.youtube = { ...it.youtube, views: Number(v.statistics?.viewCount || 0), likes: Number(v.statistics?.likeCount || 0), comments: Number(v.statistics?.commentCount || 0), privacy: v.status?.privacyStatus, statsAt: now() };
        if (it.status === "scheduled" && v.status?.privacyStatus === "public") it.status = "published";
        await put(it);
        updated++;
      }
    }
    if (st.channel?.id) {
      const ch = await ytApi(token, "channels", { query: { part: "statistics", id: st.channel.id } }).catch(() => null);
      const c = ch?.items?.[0];
      if (c) await saveSettings({ channel: { ...st.channel, subs: Number(c.statistics?.subscriberCount || 0), views: Number(c.statistics?.viewCount || 0) } });
    }
    return { updated };
  }

  // 렌더가 15분 넘게 끝나지 않으면 실패로 표시(화면에서 다시 만들기)
  const view = (it, leadsByCode) => {
    const stuck = it.status === "rendering" && Date.now() - Date.parse(it.renderAt || it.updatedAt || 0) > 15 * 60_000;
    return { ...strip(it), key: it.sk.replace("#", "~"), status: stuck ? "failed" : it.status, error: stuck ? "render_timeout" : it.error, trackUrl: trackUrl(it.code), leads: leadsByCode.get(it.code) || 0, description: fullDescription(it) };
  };

  async function overview() {
    const [items, st, leads] = await Promise.all([recent(), settings(), all("LEAD").catch(() => [])]);
    const leadsByCode = new Map();
    for (const l of leads) {
      const code = l.youtube?.code;
      if (code) leadsByCode.set(code, (leadsByCode.get(code) || 0) + 1);
    }
    return {
      today: todayKst(),
      items: items.slice(0, 60).map((it) => view(it, leadsByCode)),
      settings: publicSettings(st),
      status: STATUS,
      usage: await aiUsage(),
    };
  }
  async function findItem(sk) {
    const it = await get("YTV", String(sk || "").replace(/~/g, "#"));
    if (!it) throw new HttpError(404, "not_found");
    return it;
  }

  async function authed(method, seg, body, user) {
    if (method === "GET" && seg.length === 1) return overview();

    if (method === "PUT" && seg[1] === "settings" && seg.length === 2) {
      const patch = {};
      const t = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : undefined);
      if (t(body.clientId, 200) !== undefined) patch.clientId = t(body.clientId, 200);
      if (t(body.clientSecret, 200) && !body.clientSecret.includes("…")) patch.clientSecret = t(body.clientSecret, 200);
      if (t(body.elevenKey, 200) && !body.elevenKey.includes("…")) patch.elevenKey = t(body.elevenKey, 200);
      if (t(body.voiceId, 40)) patch.voiceId = t(body.voiceId, 40);
      if (["eleven_v3", "eleven_multilingual_v2"].includes(body.voiceModel)) patch.voiceModel = body.voiceModel;
      if (Number(body.voiceSpeed) >= 0.8 && Number(body.voiceSpeed) <= 1.2) patch.voiceSpeed = Math.round(Number(body.voiceSpeed) * 100) / 100;
      if (typeof body.auto === "boolean") patch.auto = body.auto;
      if (typeof body.aiLabel === "boolean") patch.aiLabel = body.aiLabel;
      if (/^\d{2}:\d{2}$/.test(body.shortsTime || "")) patch.shortsTime = body.shortsTime;
      if (/^\d{2}:\d{2}$/.test(body.promoTime || "")) patch.promoTime = body.promoTime;
      if (Array.isArray(body.kinds)) patch.kinds = body.kinds.filter((k) => KINDS.includes(k));
      if (typeof body.ideas === "string") patch.ideas = body.ideas.slice(0, 20000);
      if (body.resetUsedIdeas === true) patch.usedIdeas = [];
      await saveSettings(patch);
      return { settings: publicSettings(await settings()) };
    }
    if (method === "POST" && seg[1] === "oauth-url" && seg.length === 2) {
      return { url: authUrl(await settings(), str(body.redirectUri, 300), str(body.state, 100)) };
    }
    if (method === "POST" && seg[1] === "oauth" && seg.length === 2) {
      const channel = await connect(str(body.code, 1000), str(body.redirectUri, 300));
      return { channel, settings: publicSettings(await settings()) };
    }
    if (method === "POST" && seg[1] === "disconnect" && seg.length === 2) {
      await saveSettings({ refreshToken: "", channel: null });
      return { settings: publicSettings(await settings()) };
    }
    if (method === "POST" && seg[1] === "make" && seg.length === 2) {
      const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || "") ? body.date : todayKst();
      const kinds = Array.isArray(body.kinds) ? body.kinds : undefined;
      const made = await make({ date, topic: body.topic || "", kinds, by: user.email, instruction: str(body.instruction, 500) || "" });
      return { items: made.map(strip) };
    }
    if (method === "POST" && seg[1] === "stats" && seg.length === 2) return refreshStats();

    if (seg[1] === "items" && seg.length >= 3) {
      const it = await findItem(seg[2]);
      if (method === "DELETE" && seg.length === 3) {
        await del("YTV", it.sk);
        return { ok: true };
      }
      if (method === "PUT" && seg.length === 3) {
        if (it.youtube?.id) throw new HttpError(409, "yt_already_uploaded");
        const sc = body.script || {};
        const before = JSON.stringify([it.script.hook, it.script.thumb, it.script.scenes]);
        it.script = {
          ...it.script,
          title: noAngle(sc.title, 100) || it.script.title,
          hook: str(sc.hook, 40) ?? it.script.hook,
          thumb: typeof sc.thumb === "string" ? sc.thumb.slice(0, 40) : it.script.thumb,
          description: typeof sc.description === "string" ? sc.description.slice(0, 2000) : it.script.description,
          tags: Array.isArray(sc.tags) ? sc.tags.map((t) => String(t).trim().slice(0, 30)).filter(Boolean).slice(0, 12) : it.script.tags,
          scenes: Array.isArray(sc.scenes) ? sc.scenes.map((x) => sceneClean(x, [])).filter(Boolean).slice(0, 14) : it.script.scenes,
        };
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(body.publishAt || "")) it.publishAt = new Date(body.publishAt).toISOString();
        const changed = JSON.stringify([it.script.hook, it.script.thumb, it.script.scenes]) !== before;
        if (changed && ["ready", "failed"].includes(it.status)) it.status = "edited";
        it.updatedAt = now();
        await put(it);
        await put({ pk: "OCODE", sk: it.code, kind: "youtube", label: `유튜브 ${KIND_LABEL[it.kind]}: ${it.script.title}`.slice(0, 120), date: it.date, videoKind: it.kind });
        return { item: view(it, new Map()) };
      }
      if (method === "POST" && seg[3] === "render") {
        if (it.youtube?.id) throw new HttpError(409, "yt_already_uploaded");
        return { item: view(await startRender(it), new Map()) };
      }
      if (method === "POST" && seg[3] === "rewrite") {
        if (it.youtube?.id) throw new HttpError(409, "yt_already_uploaded");
        return { item: view(await rewrite(it, str(body.instruction, 800) || "더 흥미롭게"), new Map()) };
      }
      if (method === "POST" && seg[3] === "approve") {
        if (it.youtube?.id) throw new HttpError(409, "yt_already_uploaded");
        const stale = it.status === "uploading" && Date.now() - Date.parse(it.approvedAt || 0) > 10 * 60_000;
        if (it.status !== "ready" && !stale) throw new HttpError(409, "video_not_ready");
        it.status = "uploading";
        it.approvedBy = user.email;
        it.approvedAt = now();
        await put(it);
        try {
          it.youtube = await upload(it);
          it.status = Date.parse(it.youtube.publishAt) > Date.now() ? "scheduled" : "published";
          it.error = undefined;
        } catch (e) {
          it.status = "ready";
          it.error = e.code || "yt_upload_failed";
          await put(it);
          throw e;
        }
        await put(it);
        return { item: view(it, new Map()) };
      }
      if (method === "POST" && seg[3] === "skip") {
        it.status = it.status === "skipped" ? "ready" : "skipped";
        await put(it);
        return { item: view(it, new Map()) };
      }
    }
    throw new HttpError(404, "not_found");
  }

  // 매일 09:00 (EventBridge 규칙 dotmate-bids-daily의 대상 Id=youtube)
  async function scheduled({ force = false } = {}) {
    const st = await settings();
    const out = { stats: await refreshStats().catch((e) => ({ error: e.code || e.message })) };
    if (!st.auto && !force) return { ...out, skipped: "auto_off" };
    const date = todayKst();
    const have = await Promise.all(st.kinds.map((k) => get("YTV", itemKey(date, k))));
    const kinds = st.kinds.filter((k, i) => !have[i]);
    if (!kinds.length) return { ...out, skipped: "already_made" };
    try {
      const made = await make({ date, kinds, by: "schedule" });
      return { ...out, made: made.map((x) => x.sk) };
    } catch (e) {
      console.error("youtube schedule", e.code || e.message);
      return { ...out, error: e.code || e.message };
    }
  }

  return { authed, scheduled, refreshStats };
}
