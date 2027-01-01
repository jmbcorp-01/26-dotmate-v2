// 홍보 대상: 먼저 연락할 묶음(병원, 약국, 유튜버 ...)을 만들고, 그들이 모이는 곳(채널·업체)을 찾아,
// 한 곳씩 맞춤 제안 메일을 써서 대표가 직접 보냅니다. 소개·제휴 파트너 추적도 여기 있습니다.
//
// 저장 구조
//   묶음:       pk=OGROUP        sk=<gid>
//   모이는 곳:  pk=OG#<gid>      sk=PLACE#<pid>
//   진단 리포트: pk=OG#<gid>     sk=REPORT#<pid>
//   시안:       pk=OG#<gid>      sk=MOCK#<pid>
//   추적 코드:  pk=OCODE         sk=<code>  { kind: place|partner, groupId, placeId | partnerId }
//   수신거부:   pk=OPTOUT        sk=<이메일 소문자>
//   하루 기록:  pk=OSENT         sk=<YYYY-MM-DD>
//   설정:       pk=SETTINGS      sk=outreach  (보내는 사람, 검색 키(Google·공공데이터·카카오), 하루 한도)
//   파트너:     pk=PARTNER       sk=<id>
//
// 법 기준(정보통신망법 제50조, 시행령 제61조): 제목 앞 "(광고)", 본문에 보내는 사람 명칭·주소·연락처, 무료 수신거부 방법.
// 메일은 서버가 보내지 않습니다. 관리자가 확인한 뒤 자기 메일 앱으로 한 통씩 보내고 "보냄"으로 기록합니다.
import { randomBytes } from "node:crypto";
import { SOURCE_KINDS } from "./outreach-ai.mjs";
import { findHira, findKakao, SourceError } from "./outreach-sources.mjs";

export const PLACE_STATUS = ["새로 찾음", "검토", "연락함", "회신", "미팅", "제외", "수신거부"];
const OPEN_STATUS = ["새로 찾음", "검토", "연락함", "회신", "미팅"];
export const GROUP_STATUS = ["추천", "활성", "보관"];
// 홈페이지 업종별 안내 페이지 (dotmate.co.kr/industry/<slug>/)
export const LANDINGS = {
  hospital: "병원",
  "aesthetic-clinic": "피부과·성형외과",
  pharmacy: "약국",
  creator: "유튜버·크리에이터",
  "local-store": "동네 가게",
  academy: "학원",
  manufacturing: "제조",
  wholesale: "도매·유통",
  "beauty-brand": "뷰티 브랜드",
  "agri-food": "농식품",
};
export const PARTNER_TYPES = ["기존 고객", "마케팅 대행사", "개인 소개자", "협력사"];

const SITE = "https://dotmate.co.kr";
const ADMIN = "https://admin.dotmate.co.kr";

export const DEFAULT_SENDER = {
  company: "닷메이트",
  name: "이은정",
  title: "대표",
  address: "경기도 고양시 일산동구 중앙로1275번길 60-30 B동 401-103호",
  phone: "031-812-0706",
  email: "dotmate@dotmate.co.kr",
  site: SITE,
};

const kst = () => new Date(Date.now() + 9 * 3600_000);
const today = () => kst().toISOString().slice(0, 10);
const code10 = () => {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return [...randomBytes(10)].map((b) => abc[b % abc.length]).join("");
};
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_RE = /https?:\/\/[^\s<>"')]+/g;
const isEmail = (v) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const httpUrl = (v) => {
  if (typeof v !== "string" || !v.trim()) return undefined;
  const t = v.trim();
  const u = /^https?:\/\//i.test(t) ? t : /^[\w-]+(\.[\w-]+)+/.test(t) ? `https://${t}` : "";
  try {
    const x = new URL(u);
    return x.protocol === "http:" || x.protocol === "https:" ? x.toString().slice(0, 300) : undefined;
  } catch {
    return undefined;
  }
};
const urlKey = (u) => {
  try {
    const x = new URL(httpUrl(u) || u);
    return (x.hostname.replace(/^(www|m)\./, "") + x.pathname.replace(/\/+$/, "")).toLowerCase();
  } catch {
    return String(u || "").toLowerCase();
  }
};
const nameKey = (v) => String(v || "").toLowerCase().replace(/\s|\(주\)|주식회사|㈜/g, "");

// 제안 메일의 맺음 정보: 이 부분은 AI가 쓰지 않고 항상 코드가 붙입니다.
export function footer(sender, code, origin) {
  const x = { ...DEFAULT_SENDER, ...sender };
  return [
    "",
    "──────────",
    `보내는 사람: ${x.company} ${x.title} ${x.name}`,
    `주소: ${x.address}`,
    `전화: ${x.phone} · 메일: ${x.email} · ${x.site}`,
    origin ? `이 메일 주소는 ${origin}에 업무용으로 공개된 연락처입니다.` : null,
    `더 받지 않으시려면 아래 링크를 누르시거나 이 메일에 "수신거부"라고 회신해 주세요. 수신거부는 무료입니다.`,
    `수신거부: ${ADMIN}/u/?c=${code}`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export function composeMail({ sender, place, draft, links, landing }) {
  const subject = `(광고) ${String(draft.subject || "").replace(/^\s*\(광고\)\s*/, "")}`.trim();
  const add = [
    links.proposal && `${place.name} 맞춤 제안서: ${ADMIN}/p/?c=${links.proposal}`,
    links.intro && place.introCode && `닷메이트 회사소개서: ${ADMIN}/p/?c=${place.introCode}`,
    links.report && `무료 점검 리포트: ${ADMIN}/r/?c=${place.code}`,
    links.mock && `메인 화면 시안: ${ADMIN}/m/?c=${place.code}`,
    landing && LANDINGS[landing] && `닷메이트 ${LANDINGS[landing]} 안내: ${SITE}/industry/${landing}/?src=o-${place.code}`,
    `요구사항 보내기 · 24시간 MVP: ${SITE}/start/request/?src=o-${place.code}`,
  ].filter(Boolean);
  const origin = place.kind === "youtube" ? "유튜브 채널 정보란" : place.emailSource ? "공개된 홈페이지·게시물" : "";
  const body = [String(draft.body || "").trim(), "", ...add, footer(sender, place.code, origin)].join("\n");
  return { subject, body };
}

export function makeOutreachRoutes(ctx) {
  const { db, TABLE, HttpError, GetCommand, PutCommand, DeleteCommand, BatchWriteCommand, queryAll, strip, now, newId, str, num, oneOf, putCompany, addActivity, INDUSTRIES, aiUsage, addAiUsage, AI_KEY, AI_MONTHLY_USD } = ctx;

  const get = async (pk, sk) => (await db.send(new GetCommand({ TableName: TABLE, Key: { pk, sk } }))).Item;
  const put = (Item) => db.send(new PutCommand({ TableName: TABLE, Item }));
  const del = (pk, sk) => db.send(new DeleteCommand({ TableName: TABLE, Key: { pk, sk } }));

  // 타겟 기업에 만든 맞춤 제안서(미니) 중 가장 최근 것. 닫힌 것은 뺍니다.
  async function latestProposal(companyId) {
    if (!companyId) return null;
    const items = await queryAll({
      KeyConditionExpression: "pk = :p",
      FilterExpression: "companyId = :c AND kind = :k AND #s <> :closed",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":p": "PROP", ":c": companyId, ":k": "mini", ":closed": "closed" },
    });
    return items.sort((a, b) => String(b.sentAt || b.createdAt).localeCompare(String(a.sentAt || a.createdAt)))[0] || null;
  }
  const proposalBrief = (x) => (x ? { id: x.id, title: x.title, code: x.code || null, status: x.status } : null);

  // ---------- 설정 ----------
  async function settings() {
    const r = (await get("SETTINGS", "outreach")) || {};
    return { sender: { ...DEFAULT_SENDER, ...(r.sender || {}) }, googleKey: r.googleKey || process.env.GOOGLE_API_KEY || "", dataKey: r.dataKey || process.env.DATA_GO_KR_KEY || "", kakaoKey: r.kakaoKey || "", dailyCap: r.dailyCap || 30, raw: r };
  }
  const mask = (k) => (k ? `${k.slice(0, 4)}…${k.slice(-4)}` : "");
  const publicSettings = (st) => ({ sender: st.sender, dailyCap: st.dailyCap, googleKey: mask(st.googleKey), dataKey: st.raw.dataKey ? mask(st.dataKey) : st.dataKey ? "서버 기본 키 사용 중" : "", kakaoKey: mask(st.kakaoKey) });

  // ---------- AI 공통 ----------
  async function withAi(fn) {
    const usage = await aiUsage();
    if (usage.usd >= usage.cap) throw new HttpError(429, "ai_budget");
    const { AiError } = await import("./ai-score.mjs");
    try {
      const r = await fn();
      await addAiUsage(r.cost || 0, "outreach");
      return r;
    } catch (e) {
      if (e instanceof AiError) {
        if (e.cost) await addAiUsage(e.cost, "outreach");
        throw new HttpError(e.code === "ai_key_missing" ? 503 : 502, e.code);
      }
      throw e;
    }
  }

  // ---------- 묶음 ----------
  function cleanGroup(b, prev = {}) {
    const name = str(b.name, 80) ?? prev.name;
    if (!name) throw new HttpError(400, "name_required");
    const list = (v, max, len) => (Array.isArray(v) ? v.map((x) => str(x, len)).filter(Boolean).slice(0, max) : undefined);
    return {
      name,
      status: oneOf(b.status, GROUP_STATUS) ?? prev.status ?? "활성",
      industry: oneOf(b.industry, INDUSTRIES) ?? prev.industry ?? "기타",
      tags: list(b.tags, 8, 20) ?? prev.tags ?? [],
      audience: str(b.audience, 200) ?? prev.audience,
      description: str(b.description, 600) ?? prev.description,
      whyFit: str(b.whyFit, 600) ?? prev.whyFit,
      pitch: str(b.pitch, 600) ?? prev.pitch,
      keywords: list(b.keywords, 12, 40) ?? prev.keywords ?? [],
      landing: b.landing === "" ? "" : LANDINGS[b.landing] ? b.landing : prev.landing,
      sources: (Array.isArray(b.sources) ? b.sources.filter((x) => SOURCE_KINDS[x]).slice(0, 6) : undefined) ?? prev.sources ?? ["youtube"],
      // 이 묶음에 보낼 회사소개서 표지 (본문은 모든 회사소개서가 같은 표준 내용)
      introTitle: b.introTitle === "" ? "" : str(b.introTitle, 60) ?? prev.introTitle,
      introSubtitle: b.introSubtitle === "" ? "" : str(b.introSubtitle, 120) ?? prev.introSubtitle,
    };
  }
  async function getGroup(gid) {
    const g = await get("OGROUP", gid);
    if (!g) throw new HttpError(404, "not_found");
    return g;
  }
  async function putGroup(b, user, prev) {
    const id = prev?.id ?? newId();
    const item = { pk: "OGROUP", sk: id, id, ...cleanGroup(b, prev), createdAt: prev?.createdAt ?? now(), updatedAt: now(), by: user.email };
    await put(item);
    return strip(item);
  }
  const placesOf = async (gid) => (await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": `OG#${gid}` } })).filter((x) => x.sk.startsWith("PLACE#"));

  function counts(places) {
    const c = { total: places.length, open: 0, contacted: 0, replied: 0 };
    for (const p of places) {
      if (OPEN_STATUS.includes(p.status)) c.open++;
      if (p.sentAt) c.contacted++;
      if (p.status === "회신" || p.status === "미팅") c.replied++;
    }
    return c;
  }

  // ---------- 모이는 곳 ----------
  function cleanPlace(b, prev = {}) {
    const name = str(b.name, 120) ?? prev.name;
    if (!name) throw new HttpError(400, "name_required");
    const email = b.email === "" ? "" : isEmail(str(b.email, 120)) ? str(b.email, 120).toLowerCase() : prev.email;
    return {
      name,
      kind: SOURCE_KINDS[b.kind] ? b.kind : prev.kind ?? "web",
      url: b.url === "" ? "" : httpUrl(b.url) ?? prev.url,
      website: b.website === "" ? "" : httpUrl(b.website) ?? prev.website,
      email,
      emailSource: b.emailSource === "" ? "" : httpUrl(b.emailSource) ?? prev.emailSource,
      phone: b.phone === "" ? "" : str(b.phone, 30) ?? prev.phone,
      contactForm: b.contactForm === "" ? "" : httpUrl(b.contactForm) ?? prev.contactForm,
      subscribers: num(b.subscribers, 0, 1e10) ?? prev.subscribers,
      videos: num(b.videos, 0, 1e7) ?? prev.videos,
      desc: str(b.desc, 1500) ?? prev.desc,
      address: b.address === "" ? "" : str(b.address, 200) ?? prev.address,
      evidence: str(b.evidence, 400) ?? prev.evidence,
      note: b.note === "" ? "" : str(b.note, 2000) ?? prev.note,
      status: oneOf(b.status, PLACE_STATUS) ?? prev.status ?? "새로 찾음",
    };
  }
  async function getPlace(gid, pid) {
    const p = await get(`OG#${gid}`, `PLACE#${pid}`);
    if (!p) throw new HttpError(404, "not_found");
    return p;
  }
  async function newPlace(gid, data, extra, user) {
    const id = newId();
    const code = code10();
    const item = { pk: `OG#${gid}`, sk: `PLACE#${id}`, id, groupId: gid, code, ...cleanPlace(data), ...extra, createdAt: now(), updatedAt: now(), by: user.email };
    // 수신거부한 주소는 처음부터 수신거부로 둡니다.
    if (item.email && (await get("OPTOUT", item.email))) item.status = "수신거부";
    await put(item);
    await put({ pk: "OCODE", sk: code, kind: "place", groupId: gid, placeId: id });
    return item;
  }
  async function savePlace(p) {
    const item = { ...p, updatedAt: now() };
    await put(item);
    return item;
  }

  // ---------- 유튜브 (YouTube Data API v3) ----------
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

  async function findYoutube(group, query, key, known, minSubs) {
    const words = query ? [query] : (group.keywords || []).slice(0, 3);
    if (!words.length) throw new HttpError(400, "keywords_required");
    const hits = new Map(); // channelId → 검색어
    for (const q of words) {
      const r = await yt("search", { part: "snippet", type: "channel", q, regionCode: "KR", relevanceLanguage: "ko", maxResults: "25" }, key);
      for (const it of r.items || []) {
        const id = it.snippet?.channelId || it.id?.channelId;
        if (id && !hits.has(id)) hits.set(id, q);
      }
    }
    const ids = [...hits.keys()].filter((id) => !known.channel.has(id));
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      const r = await yt("channels", { part: "snippet,statistics", id: ids.slice(i, i + 50).join(","), maxResults: "50" }, key);
      for (const ch of r.items || []) {
        const subs = Number(ch.statistics?.subscriberCount || 0);
        if (ch.statistics?.hiddenSubscriberCount !== true && subs < minSubs) continue;
        const desc = ch.snippet?.description || "";
        const email = (desc.match(EMAIL_RE) || [])[0]?.toLowerCase() || "";
        const site = (desc.match(URL_RE) || []).find((u) => !/youtube\.com|youtu\.be|instagram\.com|tiktok\.com|facebook\.com/i.test(u)) || "";
        out.push({
          data: {
            name: ch.snippet?.title || ch.id,
            kind: "youtube",
            url: ch.snippet?.customUrl ? `https://www.youtube.com/${ch.snippet.customUrl}` : `https://www.youtube.com/channel/${ch.id}`,
            website: site,
            email,
            emailSource: email ? `https://www.youtube.com/channel/${ch.id}/about` : "",
            subscribers: subs,
            videos: Number(ch.statistics?.videoCount || 0),
            desc: desc.slice(0, 1500),
          },
          extra: { channelId: ch.id, query: hits.get(ch.id), via: "YouTube 검색" },
        });
      }
    }
    return out.sort((a, b) => b.data.subscribers - a.data.subscribers).slice(0, 30);
  }

  async function recentVideos(channelId, key) {
    try {
      const r = await yt("search", { part: "snippet", channelId, order: "date", type: "video", maxResults: "5" }, key);
      return (r.items || []).map((x) => x.snippet?.title).filter(Boolean);
    } catch {
      return [];
    }
  }

  async function find(gid, b, user) {
    const group = await getGroup(gid);
    const kind = SOURCE_KINDS[b.kind] ? b.kind : "youtube";
    const query = str(b.query, 100) || "";
    const places = await placesOf(gid);
    const known = {
      channel: new Set(places.map((p) => p.channelId).filter(Boolean)),
      url: new Set(places.flatMap((p) => [p.url, p.website]).filter(Boolean).map(urlKey)),
      name: new Set(places.map((p) => nameKey(p.name))),
    };
    const st = await settings();
    let found = [];
    let via = "";
    let notes = "";
    const isKnown = (name, u) => known.name.has(nameKey(name)) || (u && known.url.has(urlKey(httpUrl(u) || u)));
    const fromList = (r, label, extra = {}) =>
      r.places.map((x) => ({ data: { ...x, kind }, extra: { query: label, via, ...extra } }));
    if (kind === "hira" || kind === "kakao") {
      try {
        if (kind === "hira") {
          via = "심평원 병의원 명단";
          const r = await findHira({
            key: st.dataKey,
            sido: str(b.sido, 10),
            clCd: str(b.clCd, 4),
            subject: str(b.subject, 4),
            area: str(b.area, 200) || "",
            minYears: num(b.minYears, 0, 50) ?? 0,
            name: str(b.name, 40) || "",
            max: num(b.max, 1, 300) ?? 100,
            known: isKnown,
          });
          found = fromList(r, [b.area, b.minYears ? `개원 ${b.minYears}년 이상` : ""].filter(Boolean).join(" · ") || "전체");
          notes = `명단 ${r.scanned.toLocaleString("ko-KR")}곳 중 조건에 맞는 곳을 골랐습니다.`;
        } else {
          via = "카카오맵 검색";
          const r = await findKakao({
            key: st.kakaoKey,
            keyword: query || (group.keywords || [])[0] || "",
            regions: str(b.regions, 1000) || "",
            category: str(b.category, 4),
            max: num(b.max, 1, 300) ?? 150,
            known: isKnown,
          });
          found = fromList(r, query || (group.keywords || [])[0] || "");
          notes = `검색 ${r.calls}번 (지역 ${r.queries}곳)으로 모았습니다.`;
        }
      } catch (e) {
        if (e instanceof SourceError) throw new HttpError(e.status, e.code);
        throw e;
      }
    } else if (kind === "list") {
      throw new HttpError(400, "use_import");
    } else if (kind === "youtube" && st.googleKey) {
      found = await findYoutube(group, query, st.googleKey, known, num(b.minSubs, 0, 1e9) ?? 1000);
      via = "YouTube 검색";
    } else {
      const { findPlaces } = await import("./outreach-ai.mjs");
      const r = await withAi(() => findPlaces({ apiKey: AI_KEY, group, kind, query, known: places.map((p) => p.name) }));
      notes = r.notes;
      via = "Claude 웹 검색";
      found = r.places.map((x) => ({
        data: { ...x, kind, emailSource: x.email ? x.source : "", subscribers: x.subscribers || undefined },
        extra: { query: query || (group.keywords || []).slice(0, 3).join(", "), via, foundSource: httpUrl(x.source) },
      }));
    }
    let added = 0;
    let skipped = 0;
    for (const f of found) {
      const keys = [f.data.url, f.data.website].filter(Boolean).map((u) => urlKey(httpUrl(u) || u));
      if (!f.data.name || keys.some((k) => known.url.has(k)) || known.name.has(nameKey(f.data.name))) {
        skipped++;
        continue;
      }
      try {
        await newPlace(gid, f.data, f.extra, user);
      } catch {
        skipped++;
        continue;
      }
      keys.forEach((k) => known.url.add(k));
      known.name.add(nameKey(f.data.name));
      added++;
    }
    return { added, skipped, via, notes, usage: await aiUsage() };
  }

  // 명단 파일(CSV)·문서에서 뽑은 곳을 한꺼번에 넣습니다. 한 번에 200곳까지.
  async function importRows(gid, b, user) {
    await getGroup(gid);
    const rows = Array.isArray(b.rows) ? b.rows.slice(0, 200) : [];
    if (!rows.length) throw new HttpError(400, "rows_required");
    const label = str(b.source, 80) || "명단 파일";
    const sourceUrl = httpUrl(b.sourceUrl) || "";
    const places = await placesOf(gid);
    const known = {
      url: new Set(places.flatMap((p) => [p.url, p.website]).filter(Boolean).map(urlKey)),
      name: new Set(places.map((p) => nameKey(p.name))),
    };
    let added = 0;
    let skipped = 0;
    for (const r of rows) {
      if (!r || typeof r !== "object") continue;
      const name = str(r.name, 120);
      const site = httpUrl(r.website) || (str(r.website, 120) && /^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(str(r.website, 120)) ? `http://${str(r.website, 120)}` : "");
      if (!name || known.name.has(nameKey(name)) || (site && known.url.has(urlKey(site)))) {
        skipped++;
        continue;
      }
      const email = isEmail(str(r.email, 120)) ? str(r.email, 120).toLowerCase() : "";
      try {
        await newPlace(
          gid,
          {
            name,
            kind: "list",
            website: site,
            url: httpUrl(r.url) || "",
            phone: str(r.phone, 30) || "",
            email,
            emailSource: email ? sourceUrl || site : "",
            address: str(r.address, 200) || "",
            evidence: str(r.evidence, 400) || label,
            desc: str(r.desc, 1500) || "",
          },
          { query: label, via: "명단 가져오기", foundSource: sourceUrl || undefined },
          user,
        );
      } catch {
        skipped++;
        continue;
      }
      known.name.add(nameKey(name));
      if (site) known.url.add(urlKey(site));
      added++;
    }
    return { added, skipped };
  }

  // ---------- 무료 진단 리포트 (PageSpeed Insights + 페이지 기본 점검) ----------
  async function runReport(gid, pid) {
    const p = await getPlace(gid, pid);
    const url = p.website || (p.kind !== "youtube" ? p.url : "");
    if (!url) throw new HttpError(400, "website_required");
    const st = await settings();
    const checks = [];
    let html = "";
    let ms = 0;
    let finalUrl = url;
    try {
      const t = Date.now();
      const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(12_000), headers: { "User-Agent": "Mozilla/5.0 (compatible; DotmateDiagnosis/1.0; +https://dotmate.co.kr)" } });
      ms = Date.now() - t;
      finalUrl = r.url || url;
      html = (await r.text()).slice(0, 1_500_000);
    } catch {
      checks.push({ key: "reach", ok: false, label: "사이트 접속", detail: "12초 안에 열리지 않았습니다." });
    }
    if (html) {
      const has = (re) => re.test(html);
      const title = (html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "").trim();
      checks.push(
        { key: "https", ok: finalUrl.startsWith("https://"), label: "보안 연결(HTTPS)", detail: finalUrl.startsWith("https://") ? "보안 연결로 열립니다." : "보안 연결(https)이 아닙니다. 브라우저가 '주의 요함'으로 표시할 수 있습니다." },
        { key: "viewport", ok: has(/<meta[^>]+name=["']viewport["']/i), label: "모바일 화면 대응", detail: has(/<meta[^>]+name=["']viewport["']/i) ? "모바일 화면 설정이 있습니다." : "모바일 화면 설정(viewport)이 없어 휴대폰에서 글자가 작게 보일 수 있습니다." },
        { key: "title", ok: title.length >= 5, label: "검색 제목", detail: title ? `"${title.slice(0, 60)}"` : "페이지 제목이 비어 있습니다." },
        { key: "desc", ok: has(/<meta[^>]+name=["']description["'][^>]+content=["'][^"']{20,}/i), label: "검색 설명", detail: has(/<meta[^>]+name=["']description["'][^>]+content=["'][^"']{20,}/i) ? "검색 결과에 나올 설명이 있습니다." : "검색 결과에 나올 설명(meta description)이 없거나 짧습니다." },
        { key: "og", ok: has(/<meta[^>]+property=["']og:image["']/i), label: "공유 미리보기", detail: has(/<meta[^>]+property=["']og:image["']/i) ? "카카오톡·SNS 공유 이미지가 있습니다." : "카카오톡·SNS로 공유할 때 보일 이미지가 없습니다." },
        { key: "schema", ok: has(/application\/ld\+json/i), label: "AI·검색용 구조화 정보", detail: has(/application\/ld\+json/i) ? "구조화 데이터가 있습니다." : "AI 검색과 지도에 업체 정보를 알려 주는 구조화 데이터가 없습니다." },
        { key: "booking", ok: has(/예약|booking|reserve|상담\s*신청|문의하기|카카오톡\s*상담|pf\.kakao\.com|talk\.naver\.com/i), label: "온라인 예약·상담 창구", detail: has(/예약|booking|reserve|상담\s*신청|문의하기|카카오톡\s*상담|pf\.kakao\.com|talk\.naver\.com/i) ? "예약·상담으로 이어지는 창구가 보입니다." : "첫 화면에서 예약·상담으로 바로 이어지는 창구를 찾지 못했습니다." },
        { key: "speed", ok: ms < 1500, label: "첫 응답 속도", detail: `서버 첫 응답까지 약 ${(ms / 1000).toFixed(1)}초` },
      );
    }
    // PageSpeed Insights (모바일). 키가 없으면 하루 조회가 적어 실패할 수 있어 점검만 남깁니다.
    let scores = null;
    let psiError = "";
    try {
      const qs = new URLSearchParams({ url: finalUrl, strategy: "mobile", locale: "ko" });
      for (const c of ["performance", "accessibility", "best-practices", "seo"]) qs.append("category", c);
      if (st.googleKey) qs.set("key", st.googleKey);
      const r = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${qs}`, { signal: AbortSignal.timeout(55_000) });
      const d = await r.json();
      if (!r.ok) throw new Error(d?.error?.message || String(r.status));
      const c = d.lighthouseResult?.categories || {};
      const a = d.lighthouseResult?.audits || {};
      const pct = (x) => (typeof x?.score === "number" ? Math.round(x.score * 100) : null);
      scores = {
        performance: pct(c.performance),
        accessibility: pct(c.accessibility),
        bestPractices: pct(c["best-practices"]),
        seo: pct(c.seo),
        lcp: a["largest-contentful-paint"]?.displayValue || "",
        cls: a["cumulative-layout-shift"]?.displayValue || "",
        weight: a["total-byte-weight"]?.displayValue || "",
      };
    } catch (e) {
      psiError = "google_unavailable";
      console.error("psi", String(e?.message || e).slice(0, 200));
    }
    const bad = checks.filter((c) => !c.ok);
    const parts = [];
    if (scores?.performance !== null && scores?.performance !== undefined) parts.push(`모바일 속도 ${scores.performance}점`);
    if (scores?.seo !== null && scores?.seo !== undefined) parts.push(`검색 최적화 ${scores.seo}점`);
    if (bad.length) parts.push(`개선할 점 ${bad.length}가지 (${bad.slice(0, 3).map((c) => c.label).join(", ")})`);
    const report = {
      pk: `OG#${gid}`,
      sk: `REPORT#${pid}`,
      placeId: pid,
      name: p.name,
      url: finalUrl,
      scores,
      psiError,
      checks,
      summary: parts.join(", ") || (checks.length ? `기본 점검 ${checks.length}가지를 모두 통과했습니다.` : "사이트를 열지 못했습니다."),
      at: now(),
    };
    await put(report);
    await savePlace({ ...p, hasReport: true, reportSummary: report.summary });
    return strip(report);
  }

  // 시안 HTML에서 실행될 수 있는 것은 모두 지웁니다. (공개 화면은 sandbox iframe으로 한 번 더 막습니다)
  const sanitize = (h) =>
    String(h)
      .replace(/<\s*(script|iframe|object|embed|form|link|meta|base)[\s\S]*?(<\/\s*\1\s*>|\/?>)/gi, "")
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|src|action)\s*=\s*("|')\s*(javascript|data|vbscript):[^"']*\2/gi, '$1="#"')
      .replace(/url\(\s*(["']?)(?!data:image\/svg)(https?:)?\/\/[^)]*\)/gi, "none")
      .replace(/@import[^;]+;/gi, "")
      .slice(0, 60_000);

  // ---------- 타겟 기업·회사소개서 연결 ----------
  // 첫 연락(또는 회사소개서를 붙일 때) 타겟 기업, 업무 메일 담당자, "발굴" 단계 영업 건을 만듭니다.
  async function ensureCompany(group, p, user) {
    if (p.companyId) {
      const c = await get("COMPANY", p.companyId);
      if (c) return p;
    }
    const report = p.hasReport ? await get(`OG#${group.id}`, `REPORT#${p.id}`) : null;
    const c = await putCompany(
      {
        name: p.name,
        industry: group.industry,
        website: p.website || p.url,
        source: `홍보 대상: ${group.name} (${SOURCE_KINDS[p.kind] || p.kind})`,
        memo: [
          p.evidence && `근거: ${p.evidence}`,
          p.subscribers && `구독자 ${p.subscribers.toLocaleString("ko-KR")}명`,
          p.url && `채널·출처: ${p.url}`,
          p.phone && `대표번호: ${p.phone}`,
          report?.summary && `무료 진단: ${report.summary}`,
          p.draft?.observation && `짚은 점: ${p.draft.observation}`,
          group.pitch && `제안 포인트: ${group.pitch}`,
          p.note,
        ]
          .filter(Boolean)
          .join("\n"),
        tags: [...(group.tags || []).slice(0, 4), "홍보 대상"],
      },
      user,
    );
    if (p.email) {
      const cid = newId();
      await put({ pk: `CO#${c.id}`, sk: `CONTACT#${cid}`, id: cid, companyId: c.id, name: `${p.name} 업무 메일`, email: p.email, phone: p.phone || undefined, consent: false, optOut: p.status === "수신거부", memo: p.emailSource ? `공개 출처: ${p.emailSource}` : "공개된 업무용 연락처", createdAt: now(), updatedAt: now() });
    }
    const dealId = newId();
    const next = new Date(Date.now() + 9 * 3600_000 + 4 * 86400_000).toISOString().slice(0, 10);
    await put({ pk: "DEAL", sk: dealId, id: dealId, title: `${p.name} ${group.name.slice(0, 30)}`.slice(0, 100), companyId: c.id, companyName: c.name, stage: "발굴", nextAction: "홍보 메일 회신·열람 확인", nextDate: next, createdAt: now(), updatedAt: now() });
    await addActivity(c.id, { type: "메모", body: `홍보 대상 "${group.name}"에서 등록 (영업 건: 발굴)` }, user);
    return savePlace({ ...p, companyId: c.id, dealId });
  }

  // 묶음의 표지로 이 곳 전용 회사소개서 링크를 만듭니다. 받는 곳마다 따로라 누가 열었는지 알 수 있습니다.
  async function ensureIntro(group, p, user) {
    if (p.introId) {
      const prev = await get("PROP", p.introId);
      if (prev?.code && prev.status === "sent") return p;
    }
    const id = newId();
    const code = randomBytes(9).toString("base64url");
    const company = await get("COMPANY", p.companyId);
    const item = {
      pk: "PROP",
      sk: id,
      id,
      kind: "intro",
      companyId: p.companyId,
      companyName: company?.name || p.name,
      industry: company?.industry || group.industry,
      title: `${p.name} 회사소개서`,
      blocks: { cover: { title: group.introTitle || "먼저 보고, 그다음에 정하세요", subtitle: group.introSubtitle || "닷메이트 회사소개서 · 24시간 MVP 개발 회사" } },
      flags: {},
      status: "sent",
      code,
      views: 0,
      sentAt: now(),
      expiresAt: new Date(Date.now() + 90 * 86400_000).toISOString(),
      fromOutreach: { groupId: group.id, placeId: p.id },
      createdAt: now(),
      updatedAt: now(),
      createdBy: user.email,
    };
    await put({ pk: "PCODE", sk: code, proposalId: id });
    await put(item);
    return savePlace({ ...p, introId: id, introCode: code });
  }

  // ---------- 하루 발송 기록 ----------
  async function sentToday() {
    return (await get("OSENT", today()))?.count || 0;
  }

  // ---------- 파트너 ----------
  function cleanPartner(b, prev = {}) {
    const name = str(b.name, 80) ?? prev.name;
    if (!name) throw new HttpError(400, "name_required");
    return {
      name,
      type: oneOf(b.type, PARTNER_TYPES) ?? prev.type ?? "개인 소개자",
      contact: str(b.contact, 80) ?? prev.contact,
      email: b.email === "" ? "" : isEmail(str(b.email, 120)) ? str(b.email, 120) : prev.email,
      phone: str(b.phone, 30) ?? prev.phone,
      rate: num(b.rate, 0, 50) ?? prev.rate ?? 10, // 소개 수수료 % (계약 금액 기준)
      memo: str(b.memo, 2000) ?? prev.memo,
      active: typeof b.active === "boolean" ? b.active : prev.active ?? true,
    };
  }

  async function authed(method, seg, b, user) {
    // GET /outreach
    if (seg.length === 1 && method === "GET") {
      const groups = await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "OGROUP" } });
      const withCounts = await Promise.all(groups.map(async (g) => ({ ...strip(g), counts: counts(await placesOf(g.id)) })));
      withCounts.sort((a, c) => (a.createdAt < c.createdAt ? 1 : -1));
      return { groups: withCounts, settings: publicSettings(await settings()), sentToday: await sentToday(), sources: SOURCE_KINDS, placeStatus: PLACE_STATUS, landings: LANDINGS };
    }

    // 설정
    if (seg[1] === "settings" && method === "PUT") {
      const st = await settings();
      const s0 = b.sender && typeof b.sender === "object" ? b.sender : {};
      const sender = {};
      for (const k of Object.keys(DEFAULT_SENDER)) sender[k] = str(s0[k], 200) ?? st.sender[k];
      if (!isEmail(sender.email)) throw new HttpError(400, "email_invalid");
      let googleKey = st.raw.googleKey;
      if (b.googleKey === "") googleKey = "";
      else if (typeof b.googleKey === "string") {
        if (!/^[A-Za-z0-9_-]{20,60}$/.test(b.googleKey.trim())) throw new HttpError(400, "key_invalid");
        googleKey = b.googleKey.trim();
      }
      // 공공데이터포털 키(인코딩된 것도 받음), 카카오 REST API 키
      const keyOf = (name, re) => {
        if (b[name] === "") return "";
        if (typeof b[name] !== "string") return st.raw[name] || "";
        const v = b[name].trim();
        if (!re.test(v)) throw new HttpError(400, "key_invalid");
        return v;
      };
      const dataKey = keyOf("dataKey", /^[A-Za-z0-9%+/=_-]{20,200}$/);
      const kakaoKey = keyOf("kakaoKey", /^[A-Za-z0-9]{20,64}$/);
      const item = { pk: "SETTINGS", sk: "outreach", sender, googleKey: googleKey || undefined, dataKey: dataKey || undefined, kakaoKey: kakaoKey || undefined, dailyCap: num(b.dailyCap, 1, 200) ?? st.dailyCap, updatedAt: now(), by: user.email };
      await put(item);
      return publicSettings(await settings());
    }

    // Claude에게 묶음 추천받기
    if (seg[1] === "suggest" && method === "POST") {
      const groups = await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "OGROUP" } });
      const { suggestGroups } = await import("./outreach-ai.mjs");
      const r = await withAi(() => suggestGroups({ apiKey: AI_KEY, hint: str(b.hint, 300), existing: groups.map((g) => g.name), industries: INDUSTRIES, landings: Object.keys(LANDINGS) }));
      const created = [];
      for (const g of r.groups) {
        try {
          created.push(await putGroup({ ...g, status: "추천" }, user));
        } catch {}
      }
      return { created, usage: await aiUsage() };
    }

    // 수신거부 명단
    if (seg[1] === "optouts") {
      if (method === "GET") return { items: (await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "OPTOUT" } })).map(strip) };
      if (method === "POST") {
        const email = str(b.email, 120)?.toLowerCase();
        if (!isEmail(email)) throw new HttpError(400, "email_invalid");
        await put({ pk: "OPTOUT", sk: email, email, via: "관리자 등록", at: now(), by: user.email });
        return { ok: true };
      }
      if (method === "DELETE" && seg[2]) {
        await del("OPTOUT", decodeURIComponent(seg[2]).toLowerCase());
        return { ok: true };
      }
    }

    // 묶음
    if (seg[1] === "groups") {
      if (seg.length === 2 && method === "POST") return putGroup(b, user);
      const gid = str(seg[2], 40) || "-";
      if (seg.length === 3 && method === "GET") {
        const group = strip(await getGroup(gid));
        const places = (await placesOf(gid)).map(strip).sort((a, c) => (c.subscribers || 0) - (a.subscribers || 0) || (a.createdAt < c.createdAt ? 1 : -1));
        return { group, places };
      }
      if (seg.length === 3 && method === "PUT") return putGroup(b, user, await getGroup(gid));
      if (seg.length === 3 && method === "DELETE") {
        await getGroup(gid);
        const children = await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": `OG#${gid}` } });
        const keys = [{ pk: "OGROUP", sk: gid }, ...children.map(({ pk, sk }) => ({ pk, sk })), ...children.filter((c) => c.code).map((c) => ({ pk: "OCODE", sk: c.code }))];
        for (let i = 0; i < keys.length; i += 25) {
          await db.send(new BatchWriteCommand({ RequestItems: { [TABLE]: keys.slice(i, i + 25).map((Key) => ({ DeleteRequest: { Key } })) } }));
        }
        return { ok: true };
      }
      if (seg.length === 4 && seg[3] === "find" && method === "POST") return find(gid, b, user);
      if (seg.length === 4 && seg[3] === "import" && method === "POST") return importRows(gid, b, user);
      if (seg.length === 4 && seg[3] === "extract" && method === "POST") {
        const group = await getGroup(gid);
        const pdf = typeof b.pdf === "string" && b.pdf.length < 5_500_000 && /^[A-Za-z0-9+/=]+$/.test(b.pdf.slice(0, 200)) ? b.pdf : "";
        const text = str(b.text, 60_000) || "";
        if (!pdf && text.length < 20) throw new HttpError(400, "body_required");
        const { extractCompanies } = await import("./outreach-ai.mjs");
        const r = await withAi(() => extractCompanies({ apiKey: AI_KEY, group, text, pdf, hint: str(b.hint, 300) || "" }));
        return { places: r.places, title: r.title, notes: r.notes, usage: await aiUsage() };
      }
      if (seg.length === 4 && seg[3] === "places" && method === "POST") {
        await getGroup(gid);
        return strip(await newPlace(gid, b, { via: "직접 추가" }, user));
      }
    }

    // 모이는 곳 한 건: /outreach/places/<gid>/<pid>[/action]
    if (seg[1] === "places" && seg.length >= 4) {
      const gid = str(seg[2], 40) || "-";
      const pid = str(seg[3], 40) || "-";
      const action = seg[4];
      if (!action && method === "GET") {
        const p = await getPlace(gid, pid);
        const [report, mock, prop] = await Promise.all([get(`OG#${gid}`, `REPORT#${pid}`), get(`OG#${gid}`, `MOCK#${pid}`), latestProposal(p.companyId)]);
        return { place: strip(p), report: report ? strip(report) : null, mock: mock ? { title: mock.title, concept: mock.concept, at: mock.at } : null, proposal: proposalBrief(prop) };
      }
      if (!action && method === "PUT") {
        const p = await getPlace(gid, pid);
        const next = { ...p, ...cleanPlace(b, p) };
        if (b.draft && typeof b.draft === "object") next.draft = { ...(p.draft || {}), subject: str(b.draft.subject, 120) ?? p.draft?.subject, body: str(b.draft.body, 6000) ?? p.draft?.body, edited: true };
        if (next.email && next.email !== p.email && (await get("OPTOUT", next.email))) next.status = "수신거부";
        return strip(await savePlace(next));
      }
      if (!action && method === "DELETE") {
        const p = await getPlace(gid, pid);
        await Promise.all([del(`OG#${gid}`, `PLACE#${pid}`), del(`OG#${gid}`, `REPORT#${pid}`), del(`OG#${gid}`, `MOCK#${pid}`), p.code ? del("OCODE", p.code) : null]);
        return { ok: true };
      }
      if (action === "report" && method === "POST") return { report: await runReport(gid, pid) };
      if (action === "mock" && method === "POST") {
        const [group, p] = await Promise.all([getGroup(gid), getPlace(gid, pid)]);
        const { makeMock } = await import("./outreach-ai.mjs");
        const r = await withAi(() => makeMock({ apiKey: AI_KEY, group, place: p }));
        await put({ pk: `OG#${gid}`, sk: `MOCK#${pid}`, placeId: pid, name: p.name, title: r.title, concept: r.concept, html: sanitize(r.html), model: r.model, cost: r.cost, at: now() });
        await savePlace({ ...p, hasMock: true });
        return { mock: { title: r.title, concept: r.concept, at: now() }, usage: await aiUsage() };
      }
      if (action === "draft" && method === "POST") {
        const [group, p0, st] = await Promise.all([getGroup(gid), getPlace(gid, pid), settings()]);
        if (p0.status === "수신거부") throw new HttpError(409, "opted_out");
        const withIntro = b.withIntro !== false;
        const p = withIntro ? await ensureIntro(group, await ensureCompany(group, p0, user), user) : p0;
        const report = b.withReport && p.hasReport ? await get(`OG#${gid}`, `REPORT#${pid}`) : null;
        const withMock = !!(b.withMock && p.hasMock);
        const recent = p.kind === "youtube" && p.channelId && st.googleKey ? await recentVideos(p.channelId, st.googleKey) : [];
        // 타겟 기업에 맞춤 제안서가 있으면 그 내용을 기준으로 씁니다.
        const prop = b.withProposal !== false ? await latestProposal(p.companyId) : null;
        const { draftMail } = await import("./outreach-ai.mjs");
        const r = await withAi(() =>
          draftMail({
            apiKey: AI_KEY,
            group,
            place: { ...p, recent },
            links: { report: report ? { summary: report.summary } : null, mock: withMock, intro: withIntro, proposal: prop ? { title: prop.title, blocks: prop.blocks || {}, linked: !!prop.code } : null },
            read: b.read !== false && !!(p.website || p.url),
          }),
        );
        const draft = {
          subject: r.subject,
          body: r.body,
          observation: r.observation,
          withReport: !!report,
          withMock,
          withIntro,
          proposalId: prop?.id,
          proposalTitle: prop?.title,
          proposalCode: prop?.code || undefined,
          model: r.model,
          at: now(),
        };
        const saved = await savePlace({ ...p, draft, status: p.status === "새로 찾음" ? "검토" : p.status });
        return {
          place: strip(saved),
          mail: composeMail({ sender: st.sender, place: saved, draft, links: { report: !!report, mock: withMock, intro: withIntro, proposal: draft.proposalCode }, landing: group.landing }),
          proposal: proposalBrief(prop),
          usage: await aiUsage(),
        };
      }
      if (action === "compose" && method === "POST") {
        const [group, p, st] = await Promise.all([getGroup(gid), getPlace(gid, pid), settings()]);
        if (!p.draft) throw new HttpError(400, "draft_required");
        return { mail: composeMail({ sender: st.sender, place: p, draft: p.draft, links: { report: p.draft.withReport, mock: p.draft.withMock, intro: p.draft.withIntro, proposal: p.draft.proposalCode }, landing: group.landing }) };
      }
      // 관리자가 자기 메일 앱으로 보낸 뒤 기록합니다.
      if (action === "sent" && method === "POST") {
        const [group, p0, st] = await Promise.all([getGroup(gid), getPlace(gid, pid), settings()]);
        const to = (str(b.to, 120) || p0.email || "").toLowerCase();
        if (!isEmail(to)) throw new HttpError(400, "email_invalid");
        if (p0.status === "수신거부" || (await get("OPTOUT", to))) throw new HttpError(409, "opted_out");
        const n = await sentToday();
        if (n >= st.dailyCap) throw new HttpError(429, "daily_cap");
        const p = await ensureCompany(group, p0, user);
        await put({ pk: "OSENT", sk: today(), count: n + 1, updatedAt: now() });
        const log = [...(p.log || []), { at: now(), type: "메일", to, subject: str(b.subject, 120) || p.draft?.subject || "" }].slice(-20);
        const saved = await savePlace({ ...p, sentAt: p.sentAt || now(), lastSentAt: now(), sentTo: to, status: ["새로 찾음", "검토"].includes(p.status) ? "연락함" : p.status, log });
        await addActivity(p.companyId, { type: "메일", body: `홍보 메일 발송: ${log.at(-1).subject} (${to})${p.draft?.proposalCode ? ` · 맞춤 제안서 "${p.draft.proposalTitle}"` : ""}${p.draft?.withIntro ? " · 회사소개서" : ""}${p.draft?.withReport ? " · 진단 리포트" : ""}${p.draft?.withMock ? " · 시안" : ""}` }, user).catch(() => {});
        return { place: strip(saved), sentToday: n + 1 };
      }
      // 전화·문의 폼으로 연락한 기록
      if (action === "log" && method === "POST") {
        const type = oneOf(b.type, ["전화", "문의 폼", "DM", "메모"]) ?? "메모";
        const [group, p0] = await Promise.all([getGroup(gid), getPlace(gid, pid)]);
        const p = type === "메모" ? p0 : await ensureCompany(group, p0, user);
        const text = str(b.body, 1000) || "";
        const log = [...(p.log || []), { at: now(), type, body: text }].slice(-20);
        const saved = await savePlace({ ...p, log, status: type !== "메모" && ["새로 찾음", "검토"].includes(p.status) ? "연락함" : p.status, sentAt: type !== "메모" ? p.sentAt || now() : p.sentAt });
        if (p.companyId) await addActivity(p.companyId, { type: type === "전화" ? "전화" : "메모", body: `홍보 대상 연락 (${type}) ${text}`.trim() }, user).catch(() => {});
        return { place: strip(saved) };
      }
      // CRM(타겟 기업)으로 옮기기
      if (action === "promote" && method === "POST") {
        const [group, p] = await Promise.all([getGroup(gid), getPlace(gid, pid)]);
        const saved = await ensureCompany(group, p, user);
        return { place: strip(saved), companyId: saved.companyId };
      }
    }

    throw new HttpError(404, "not_found");
  }

  async function partnerRoutes(method, seg, b, user) {
    if (seg.length === 1 && method === "GET") {
      const items = await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "PARTNER" } });
      return { items: items.map(strip).sort((a, c) => (a.createdAt < c.createdAt ? 1 : -1)), types: PARTNER_TYPES };
    }
    if (seg.length === 1 && method === "POST") {
      const id = newId();
      const code = code10();
      const item = { pk: "PARTNER", sk: id, id, code, ...cleanPartner(b), paid: {}, createdAt: now(), updatedAt: now(), by: user.email };
      await put(item);
      await put({ pk: "OCODE", sk: code, kind: "partner", partnerId: id });
      return strip(item);
    }
    const id = str(seg[1], 40) || "-";
    const prev = await get("PARTNER", id);
    if (!prev) throw new HttpError(404, "not_found");
    if (seg.length === 2 && method === "PUT") {
      const item = { ...prev, ...cleanPartner(b, prev), updatedAt: now() };
      await put(item);
      return strip(item);
    }
    if (seg.length === 2 && method === "DELETE") {
      await del("PARTNER", id);
      if (prev.code) await del("OCODE", prev.code);
      return { ok: true };
    }
    // 소개 수수료 정산 표시: { leadId, paid: true|false, amount }
    if (seg.length === 3 && seg[2] === "paid" && method === "PUT") {
      const leadId = str(b.leadId, 40);
      if (!leadId) throw new HttpError(400, "lead_required");
      const paid = { ...(prev.paid || {}) };
      if (b.paid) paid[leadId] = { at: now().slice(0, 10), amount: num(b.amount, 0, 1e11) ?? 0 };
      else delete paid[leadId];
      const item = { ...prev, paid, updatedAt: now() };
      await put(item);
      return strip(item);
    }
    throw new HttpError(404, "not_found");
  }

  // ---------- 공개 링크 (로그인 없음) ----------
  // /public/u/<code> 수신거부, /public/r/<code> 진단 리포트, /public/m/<code> 시안
  async function publicRoute(kind, code, method, b, meta) {
    if (!/^[A-Za-z0-9]{10}$/.test(code)) throw new HttpError(404, "not_found");
    const c = await get("OCODE", code);
    if (!c || c.kind !== "place") throw new HttpError(404, "not_found");
    const p = await get(`OG#${c.groupId}`, `PLACE#${c.placeId}`);
    if (!p) throw new HttpError(404, "not_found");
    const st = await settings();
    const mark = async (field, label) => {
      if (meta.preview) return;
      await savePlace({ ...p, [field]: (p[field] || 0) + 1, lastViewedAt: now() }).catch(() => {});
      if (!p[field] && p.companyId) await addActivity(p.companyId, { type: "메모", body: `고객이 ${label}을(를) 처음 열었습니다. (${meta.device || "-"})` }, { email: "system" }).catch(() => {});
    };
    if (kind === "u") {
      const masked = p.sentTo || p.email ? (p.sentTo || p.email).replace(/^(.{2}).*(@.*)$/, "$1***$2") : "";
      if (method === "GET") return { name: p.name, email: masked, done: p.status === "수신거부", sender: st.sender.company };
      if (method === "POST") {
        const emails = [p.sentTo, p.email].filter(Boolean);
        const extra = str(b.email, 120)?.toLowerCase();
        if (extra && isEmail(extra)) emails.push(extra);
        for (const e of new Set(emails)) await put({ pk: "OPTOUT", sk: e, email: e, via: "수신거부 링크", placeName: p.name, at: now() });
        if (p.companyId) {
          const contacts = (await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": `CO#${p.companyId}` } })).filter((x) => x.sk.startsWith("CONTACT#") && x.email && emails.includes(String(x.email).toLowerCase()));
          for (const x of contacts) await put({ ...x, optOut: true, updatedAt: now() });
          await addActivity(p.companyId, { type: "메모", body: "홍보 메일 수신거부 (링크)" }, { email: "system" }).catch(() => {});
        }
        await savePlace({ ...p, status: "수신거부", optOutAt: now(), log: [...(p.log || []), { at: now(), type: "수신거부", body: "수신거부 링크" }].slice(-20) });
        return { ok: true };
      }
    }
    if (kind === "r" && method === "GET") {
      const r = await get(`OG#${c.groupId}`, `REPORT#${c.placeId}`);
      if (!r) throw new HttpError(404, "not_found");
      await mark("reportViews", "무료 진단 리포트");
      return { name: r.name, url: r.url, scores: r.scores, checks: r.checks, summary: r.summary, at: r.at, src: `o-${code}`, sender: st.sender };
    }
    if (kind === "m" && method === "GET") {
      const m = await get(`OG#${c.groupId}`, `MOCK#${c.placeId}`);
      if (!m) throw new HttpError(404, "not_found");
      await mark("mockViews", "메인 화면 시안");
      return { name: m.name, title: m.title, concept: m.concept, html: m.html, at: m.at, src: `o-${code}`, sender: st.sender };
    }
    throw new HttpError(405, "method_not_allowed");
  }

  return { authed, partnerRoutes, publicRoute };
}
