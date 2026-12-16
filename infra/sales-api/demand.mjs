// 수요 신호: 개발 외주가 필요해질 가능성이 큰 중소기업·창업자를 매일 모읍니다.
//  - 투자 유치: 시드·프리A·시리즈A 소식 (투자 직후에 제품 개발 수요가 생깁니다)
//  - 지원사업 선정: 예비·초기창업패키지, 팁스(TIPS), 창업도약패키지 선정 소식 (사업비와 개발 기한이 정해져 있습니다)
//  - 개발자 채용: "첫 개발자", "창업 멤버", "CTO"를 찾는 채용공고 (외주로 먼저 시작할 가능성이 큽니다)
//
// 매일 09:00 자동(무료 출처만): 스타트업 매체 RSS(플래텀·벤처스퀘어 등), 구글 뉴스 RSS 검색(키 없음),
//   K-Startup 사업공고(공공데이터포털, 서버 DATA_GO_KR_KEY), 기업마당 지원사업 공고(기업마당 키를 넣었을 때).
//   (2026-12 네이버 검색·사람인 API는 쓸 수 없어 뺐습니다.)
// 버튼으로만(유료): Claude 웹 검색으로 공개된 선정 명단·외주 개발사 찾는 글 등을 더 찾습니다.
// 로그인이 필요한 곳은 읽지 않고, 각 서비스가 공개한 API·RSS만 씁니다.
// 예약 실행: EventBridge 규칙 dotmate-bids-daily의 두 번째 대상이 이 Lambda를 {"job":"demand"}로 호출 (infra/sales-api/deploy.sh)
//
// 저장:  pk=DEMAND     sk=<url 해시>   신호 한 건 (status·companyId는 관리자 입력, 다시 모아도 유지). AI가 뺀 것은 status=drop으로 남겨 다시 판단하지 않습니다.
//        pk=DEMANDMETA sk=latest       마지막 실행 결과, 최근 실행 기록
//        pk=SETTINGS   sk=demand       출처 키, 검색어, RSS 주소
import { createHash } from "node:crypto";
import { ask, webSearch, DOTMATE } from "./outreach-ai.mjs";
import { AiError } from "./ai-score.mjs";
import { normOrg } from "./bids.mjs";

export const DEMAND_KINDS = ["투자 유치", "지원사업 선정", "개발자 채용", "외주 의뢰", "지원사업 공고", "기타"];
// 지원사업 공고: 기업 신호는 아니지만, 선정 기업이 곧 개발을 맡기거나(창업패키지·팁스) 닷메이트가 공급기업으로 들어갈 수 있는(바우처) 공고입니다. AI를 쓰지 않습니다.
const PROGRAM_RE = /창업\s*패키지|창업도약|팁스|TIPS|바우처|사업화|시제품|MVP|고도화|소프트웨어|SW|앱|애플리케이션|개발\s*지원|개발비|디지털\s*전환|비대면|플랫폼\s*구축/i;
// K-Startup 지원분야(supt_biz_clsfc) 중 개발 외주와 먼 것
const PROGRAM_CLASS_NOISE_RE = /행사ㆍ네트워크|시설ㆍ공간ㆍ보육|멘토링ㆍ컨설팅ㆍ교육|인력|융자/;
const PROGRAM_NOISE_RE = /외국인|[Ff]oreign|[Aa]nnouncement|인턴|일자리|귀화|홍보|기사 배포|기술이전|진단|수요조사|통합공고|지원계획|수정 공고|밋업|안내|주관기관|운영기관|수행기관|운영사|위탁기관|부트캠프|교육생|아카데미|입주|공간|멘토링|네트워킹|행사|박람회|설명회|경진대회|공모전|해외|글로벌|채용박람회|융자|보증|대출/;
export const DEMAND_STATUS = { new: "새 신호", star: "관심", contacted: "연락함", skip: "제외" };

export const DEFAULT_FEEDS = ["https://platum.kr/feed", "https://www.venturesquare.net/feed"];
export const DEFAULT_NEWS = ["시드 투자 유치", "프리A 투자 유치", "시리즈A 투자 유치", "팁스 선정", "예비창업패키지 선정", "초기창업패키지 선정", "창업도약패키지 선정"];
export const DEFAULT_JOBS = ["첫 개발자 채용", "CTO 채용", "창업멤버 개발자 채용"];

const KEEP_DAYS = 60; // 손대지 않은 신호는 찾은 뒤 60일이 지나면 지웁니다 (관심·연락함·타겟 기업 연결은 남김)
const DROP_KEEP_DAYS = 14; // AI가 뺀 기사는 다시 판단하지 않도록 14일 동안 기억합니다
const NEWS_DAYS = 4; // 이보다 오래된 기사·공고는 받지 않습니다 (첫 실행·하루 빠진 날 대비 여유)

// 1차 거르기: 신호가 될 만한 기사 제목·본문 말
const SIGNAL_RE = /투자\s*유치|투자를?\s*받|시드|프리\s*-?\s*A|프리\s*시리즈|시리즈\s*A|pre-?\s*a|series\s*a|엔젤\s*투자|브릿지\s*투자|팁스|TIPS|창업\s*패키지|창업도약|예비\s*창업|초기\s*창업|딥테크|바우처|선정/i;
const NOISE_RE = /펀드\s*결성|모태펀드|출자\s*사업|상장|IPO|코스닥|코스피|인수합병|M&A|시리즈\s*[C-F]\b|채용\s*설명회|모집\s*공고|참가\s*기업\s*모집|신청\s*접수/i;

const kstNow = () => new Date(Date.now() + 9 * 3600_000);
const kstDate = () => kstNow().toISOString().slice(0, 10);
const hash = (v) => createHash("sha1").update(String(v).replace(/#.*$/, "").replace(/[?&]utm_[^&]+/g, "")).digest("hex").slice(0, 16);
const daysAgo = (n) => new Date(Date.now() - n * 86400_000);

// HTML 태그·엔티티를 걷어낸 글
export function plain(v) {
  return String(v || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&#39;|&apos;|&#8217;|&#8216;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

// RSS 2.0 / Atom의 글 목록 (외부 라이브러리 없이 필요한 칸만 읽습니다)
export function parseFeed(xml) {
  const out = [];
  const blocks = String(xml).match(/<(item|entry)\b[\s\S]*?<\/\1>/g) || [];
  const tag = (b, name) => {
    const m = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`).exec(b);
    return m ? m[1] : "";
  };
  for (const b of blocks) {
    let link = plain(tag(b, "link"));
    if (!link) link = /<link\b[^>]*href="([^"]+)"/.exec(b)?.[1] || "";
    const title = plain(tag(b, "title"));
    if (!title || !/^https?:\/\//.test(link)) continue;
    const date = new Date(plain(tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date")));
    out.push({
      title,
      url: link,
      text: plain(tag(b, "description") || tag(b, "summary") || tag(b, "content:encoded")).slice(0, 400),
      date: Number.isNaN(date.getTime()) ? undefined : date.toISOString(),
    });
  }
  return out;
}

export class DemandSourceError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

async function getText(url, init = {}) {
  let res;
  try {
    res = await fetch(url, { ...init, headers: { "User-Agent": "dotmate-admin/1.0 (+https://dotmate.co.kr)", ...(init.headers || {}) }, signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new DemandSourceError("unreachable");
  }
  return { status: res.status, text: await res.text() };
}

// ---------- 출처별 수집 ----------

async function fromFeed(url) {
  const r = await getText(url, { headers: { Accept: "application/rss+xml, application/xml, text/xml" } });
  if (r.status >= 400) throw new DemandSourceError(`http_${r.status}`);
  const name = new URL(url).hostname.replace(/^www\./, "");
  return parseFeed(r.text).map((x) => ({ ...x, source: "rss", sourceName: name }));
}

// 구글 뉴스 RSS 검색: 키 없이 씁니다. "when:Nd"로 최근 기사만, 제목 끝의 " - 매체"는 떼어 냅니다.
export function gnewsUrl(query, days = NEWS_DAYS) {
  return `https://news.google.com/rss/search?${new URLSearchParams({ q: `${query} when:${days}d`, hl: "ko", gl: "KR", ceid: "KR:ko" })}`;
}
export function parseGnews(xml) {
  const blocks = String(xml).match(/<item\b[\s\S]*?<\/item>/g) || [];
  const src = blocks.map((b) => plain(/<source\b[^>]*>([\s\S]*?)<\/source>/.exec(b)?.[1] || ""));
  return parseFeed(xml).map((x, i) => {
    const pub = src[i] || "";
    const title = pub && x.title.endsWith(` - ${pub}`) ? x.title.slice(0, -(pub.length + 3)) : x.title.replace(/\s+-\s+[^-]{1,30}$/, "");
    // description은 제목 링크를 반복할 뿐이라 쓰지 않습니다
    return { ...x, title, text: "", source: "gnews", sourceName: pub || "구글 뉴스" };
  });
}
async function fromGnews(query, { jobs = false } = {}) {
  const r = await getText(gnewsUrl(query), { headers: { Accept: "application/rss+xml, application/xml, text/xml" } });
  if (r.status === 429 || r.status === 503) throw new DemandSourceError("gnews_limit");
  if (r.status >= 400) throw new DemandSourceError(`http_${r.status}`);
  return parseGnews(r.text).map((x) => (jobs ? { ...x, jobs: true } : x));
}

// 날짜 모양(20261216, 2026-12-16, 2026.12.16 등)을 YYYY-MM-DD로
export function ymd(v) {
  const m = /(\d{4})[-.\/년\s]*(\d{1,2})[-.\/월\s]*(\d{1,2})/.exec(String(v || ""));
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : undefined;
}
const pick = (o, ...names) => {
  for (const n of names) if (o?.[n] != null && String(o[n]).trim()) return plain(o[n]);
  return "";
};

// K-Startup 사업공고 (창업진흥원, 공공데이터포털 15125364): 모집 중인 공고. 2.0 주소를 먼저, 안 되면 1.0.
export const KSTARTUP_URLS = [
  "https://apis.data.go.kr/B552735/kisedKstartupService02/getAnnouncementInformation02",
  "https://apis.data.go.kr/B552735/kisedKstartupService01/getAnnouncementInformation01",
];
const serviceKey = (k) => (/%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k));
export function kstartupItem(o) {
  const id = pick(o, "pbanc_sn", "id");
  const url = pick(o, "detl_pg_url", "biz_gdnc_url") || (id ? `https://www.k-startup.go.kr/web/contents/bizpbanc-ongoing.do?schM=view&pbancSn=${id}` : "");
  const start = ymd(pick(o, "pbanc_rcpt_bgng_dt", "rcpt_bgng_dt"));
  const end = ymd(pick(o, "pbanc_rcpt_end_dt", "rcpt_end_dt"));
  const org = pick(o, "pbanc_ntrp_nm", "sprv_inst", "biz_prch_dprt_nm");
  return {
    source: "kstartup",
    sourceName: "K-Startup",
    kindHint: "지원사업 공고",
    title: pick(o, "biz_pbanc_nm", "intg_pbanc_biz_nm", "pbanc_nm"),
    org,
    url,
    text: [org, pick(o, "supt_biz_clsfc"), pick(o, "aply_trgt"), pick(o, "supt_regin")].filter(Boolean).join(" · ").slice(0, 300),
    date: start ? `${start}T00:00:00+09:00` : undefined,
    deadline: end,
  };
}
async function fromKstartup(key) {
  const out = [];
  let lastErr = "kstartup_error";
  for (const base of KSTARTUP_URLS) {
    const qs = new URLSearchParams({ page: "1", perPage: "200", returnType: "json", "cond[rcrt_prgs_yn::EQ]": "Y" });
    const r = await getText(`${base}?serviceKey=${serviceKey(key)}&${qs}`, { headers: { Accept: "application/json" } });
    let data;
    try {
      data = JSON.parse(r.text);
    } catch {
      lastErr = /SERVICE_KEY_IS_NOT_REGISTERED|등록되지 않은/i.test(r.text) ? "kstartup_not_registered" : /SERVICE ERROR|LIMITED_NUMBER/i.test(r.text) ? "kstartup_limit" : r.status === 401 || r.status === 403 ? "kstartup_not_registered" : "kstartup_error";
      console.log("demand kstartup", base.split("/").slice(-2).join("/"), r.status, r.text.slice(0, 200));
      continue;
    }
    const errMsg = data?.OpenAPI_ServiceResponse?.cmmMsgHeader?.errMsg || (r.status >= 400 ? `http_${r.status}` : "");
    if (errMsg) {
      lastErr = /NOT_REGISTERED/.test(errMsg) ? "kstartup_not_registered" : /LIMITED|EXCEEDS/.test(errMsg) ? "kstartup_limit" : "kstartup_error";
      console.log("demand kstartup", base.split("/").slice(-2).join("/"), r.status, errMsg);
      continue;
    }
    const rows = Array.isArray(data?.data) ? data.data : Array.isArray(data?.response?.body?.items?.item) ? data.response.body.items.item : [];
    for (const o of rows) out.push(kstartupItem(o));
    return out;
  }
  throw new DemandSourceError(lastErr);
}

// 기업마당 지원사업 공고: bizinfo.go.kr "API 사용 신청"에서 받은 crtfcKey (공공데이터포털 키와 다릅니다).
export function bizinfoItem(o) {
  const [start, end] = String(o.reqstBeginEndDe || "").split("~").map((v) => ymd(v));
  const created = ymd(o.creatPnttm);
  const org = pick(o, "excInsttNm", "jrsdInsttNm", "author");
  return {
    source: "bizinfo",
    sourceName: "기업마당",
    kindHint: "지원사업 공고",
    title: pick(o, "pblancNm", "title"),
    org,
    url: pick(o, "pblancUrl", "link") || (o.pblancId ? `https://www.bizinfo.go.kr/web/lay1/bbs/S1T122C128/AS/74/view.do?pblancId=${o.pblancId}` : ""),
    text: [org, pick(o, "pldirSportRealmLclasCodeNm"), pick(o, "trgetNm"), pick(o, "bsnsSumryCn").slice(0, 160)].filter(Boolean).join(" · ").slice(0, 300),
    date: (created || start) ? `${created || start}T00:00:00+09:00` : undefined,
    deadline: end,
  };
}
async function fromBizinfo(key) {
  // 06 창업, 02 기술 분야만
  const out = [];
  for (const lclas of ["06", "02"]) {
    const qs = new URLSearchParams({ crtfcKey: key, dataType: "json", searchCnt: "100", searchLclasId: lclas });
    const r = await getText(`https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do?${qs}`, { headers: { Accept: "application/json" } });
    if (r.status >= 400) throw new DemandSourceError(r.status === 401 || r.status === 403 ? "bizinfo_key_invalid" : "bizinfo_error");
    let data;
    try {
      data = JSON.parse(r.text);
    } catch {
      console.log("demand bizinfo", r.status, r.text.slice(0, 200));
      throw new DemandSourceError(/인증|crtfc|key/i.test(r.text) ? "bizinfo_key_invalid" : "bizinfo_error");
    }
    const arr = data?.jsonArray;
    const rows = Array.isArray(arr) ? arr : Array.isArray(arr?.item) ? arr.item : arr?.item ? [arr.item] : [];
    if (!rows.length && /인증|crtfc|key/i.test(JSON.stringify(data).slice(0, 300))) throw new DemandSourceError("bizinfo_key_invalid");
    for (const o of rows) out.push(bizinfoItem(o));
  }
  return out;
}

// 지원사업 공고 중 닷메이트와 이어질 만한 것만 (마감 지난 것·교육·행사·융자 등은 뺌)
export function programFits(x, today = kstDate()) {
  if (x.deadline && x.deadline < today) return false;
  // 상시 모집처럼 오래 열려 있는 공고는 빼고, 접수를 시작한 지 30일 안의 공고만
  if (x.date && x.date.slice(0, 10) < new Date(Date.parse(today) - 30 * 86400_000).toISOString().slice(0, 10)) return false;
  const t = `${x.title} ${x.text || ""}`;
  return PROGRAM_RE.test(t) && !PROGRAM_NOISE_RE.test(x.title) && !PROGRAM_CLASS_NOISE_RE.test(x.text || "");
}

// 운영 점검용: 출처마다 몇 건이 오고 첫 원본이 어떻게 생겼는지 (Lambda를 {"job":"demand-probe"}로 직접 호출할 때만)
export async function probeSources(dataKey, bizinfoKey) {
  const out = {};
  const run = async (name, f) => {
    try {
      const items = await f();
      out[name] = { n: items.length, fits: items.filter((x) => (x.kindHint ? programFits(x) : true)).length, sample: items.slice(0, 3) };
    } catch (e) {
      out[name] = { error: e.code || String(e?.message || e) };
    }
  };
  await run("gnews", () => fromGnews(DEFAULT_NEWS[0]));
  if (dataKey) {
    for (const base of KSTARTUP_URLS) {
      const qs = new URLSearchParams({ page: "1", perPage: "2", returnType: "json", "cond[rcrt_prgs_yn::EQ]": "Y" });
      try {
        const r = await getText(`${base}?serviceKey=${serviceKey(dataKey)}&${qs}`, { headers: { Accept: "application/json" } });
        out[base.split("/").slice(-2).join("/")] = { status: r.status, body: r.text.slice(0, 1500) };
      } catch (e) {
        out[base] = { error: e.code };
      }
    }
    await run("kstartup", () => fromKstartup(dataKey));
  }
  if (bizinfoKey) await run("bizinfo", () => fromBizinfo(bizinfoKey));
  return out;
}

// ---------- Claude: 기사에서 기업·신호 뽑기, 웹 검색 ----------

const s = { type: "string" };
const obj = (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });
const AI_KINDS = DEMAND_KINDS.filter((k) => k !== "지원사업 공고");
const KOREA = { type: "boolean" };
const KOREA_RULE = `- korea: 한국에 본사를 두고 한국에서 사업하는 한국 기업이면 true. 해외 기업, 외국 스타트업, 한국 법인이 없는 곳, 미국·일본·중국·유럽 등 외국 회사 소식(외국 회사의 한국 진출 포함)이면 false. 외국 회사라는 단서가 없는 국내 스타트업 소식이면 true.`;
const ENTRY = {
  i: { type: "integer" },
  company: s,
  korea: KOREA,
  kind: { type: "string", enum: AI_KINDS },
  stage: s,
  fit: { type: "integer", enum: [1, 2, 3] },
  summary: s,
  pitch: s,
};

const EXTRACT_SYSTEM = `${DOTMATE}

당신은 닷메이트의 영업 리서처입니다. 기사·채용공고 목록에서 "곧 웹·앱·시스템 개발을 맡길 가능성이 큰 한국 중소기업·스타트업"을 골라내세요.
각 줄(i)마다, 신호의 주인공 기업 하나당 한 항목을 만드세요. 기사 하나에 여러 기업이 나오면(선정 기업 명단 등) 기업마다 항목을 만드세요(한 기사에서 최대 10곳).
- company: 투자를 받은·선정된·채용하는 기업 이름. 투자사·운용사·기관·대기업 이름은 쓰지 마세요. 기사에 이름이 없으면 그 줄은 빼세요.
${KOREA_RULE}
- kind: 투자 유치(시드·프리A·시리즈A·엔젤·브릿지), 지원사업 선정(예비·초기창업패키지, 팁스, 창업도약, 바우처, 지자체·기관 육성 프로그램), 개발자 채용, 외주 의뢰(개발사를 찾는다는 글), 기타.
- stage: 투자 단계·금액이나 사업 이름을 짧게 (예: "시드 5억", "팁스", "예비창업패키지"). 모르면 빈 문자열.
- fit: 3 = 창업 초기·소규모라 외주 개발 수요가 뚜렷함(앱·플랫폼·서비스를 만들어야 함), 2 = 가능성 있음, 1 = 약함(이미 개발 조직이 큰 회사, 제조·바이오처럼 소프트웨어 수요가 적은 곳).
- summary: 무슨 회사이고 무슨 일이 있었는지 한 문장(60자 이내). 목록에 없는 사실은 지어내지 마세요.
- pitch: 닷메이트가 제안할 만한 것 한 구절(40자 이내, 예: "투자 후 MVP 앱 개발", "사업비로 플랫폼 구축").
빼야 할 것: 투자사·펀드 소식, 상장·인수합병, 시리즈B 이상 대형 투자, 해외 기업, 행사·모집 공고·칼럼처럼 특정 기업의 신호가 아닌 글, 개발과 무관한 직무 채용.
해당 없는 줄은 항목을 만들지 않으면 됩니다.`;

async function extract(apiKey, list) {
  const schema = obj({ items: { type: "array", items: obj(ENTRY) } });
  const input = list
    .map((x, i) => `${i}. [${x.sourceName}] ${x.company ? `${x.company} | ` : ""}${x.title}${x.text ? ` | ${x.text.slice(0, 220)}` : ""}`)
    .join("\n");
  const r = await ask({ apiKey, system: EXTRACT_SYSTEM, input, schema, maxTokens: 8000, timeout: 90_000 });
  const out = [];
  for (const x of r.out.items || []) if (Number.isInteger(x.i) && list[x.i] && String(x.company || "").trim() && x.korea === true) out.push(x);
  return { items: out, cost: r.cost };
}

const WEB_SYSTEM = `${DOTMATE}

당신은 닷메이트의 영업 리서처입니다. 웹 검색으로 최근 14일 안에 공개된 "개발 외주 수요" 신호를 찾으세요.
찾을 것:
- 지원사업 선정: 창업진흥원·K-Startup·지자체 창업지원센터·테크노파크가 공개한 예비·초기창업패키지, 팁스, 창업도약패키지, 바우처 선정 기업 명단이나 선정 소식
- 투자 유치: 시드·프리A·시리즈A 투자를 받은 국내 초기 스타트업 (더브이씨·혁신의숲 공개 페이지, 스타트업 매체)
- 외주 의뢰: 공개 커뮤니티(디스콰이엇 등)·공개 게시판에 올라온 "개발사·외주 개발 찾습니다" 글
규칙:
- 로그인해야 보이는 내용은 쓰지 마세요. 검색 결과에서 실제로 확인한 것만, 지어내지 마세요.
- 한국 기업만 찾으세요. ${KOREA_RULE.slice(2)}
- company는 신호의 주인공 기업(투자사·기관 이름 말고), url은 원문 주소, date는 YYYY-MM-DD(모르면 빈 문자열).
- fit·summary·pitch 기준: fit 3 = 초기·소규모라 외주 개발 수요가 뚜렷함, 2 = 가능성, 1 = 약함. summary 60자 이내, pitch 40자 이내.
- 이미 알고 있는 기업은 빼세요. 최대 15건, 검색은 8회 이내. 못 찾았으면 items를 비우고 notes에 찾아본 곳을 한 문장.`;

async function findWeb(apiKey, { extra, known }) {
  const schema = obj({
    items: { type: "array", items: obj({ company: s, korea: KOREA, kind: { type: "string", enum: AI_KINDS }, stage: s, fit: { type: "integer", enum: [1, 2, 3] }, title: s, summary: s, pitch: s, url: s, date: s }) },
    notes: s,
  });
  const input = [
    `오늘 날짜: ${kstDate()}`,
    extra.length ? `특히 이런 신호를 더 찾으세요: ${extra.join(", ")}` : null,
    known.length ? `이미 알고 있는 기업(빼세요): ${known.slice(0, 80).join(", ")}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const r = await ask({ apiKey, system: WEB_SYSTEM, input, schema, tools: [webSearch(8)], maxTokens: 8000, timeout: 90_000, budgetMs: 80_000 });
  const items = Array.isArray(r.out.items) ? r.out.items.slice(0, 15) : [];
  console.log("demand web", JSON.stringify({ searches: r.searches, found: items.length, notes: String(r.out.notes || "").slice(0, 300) }));
  return { items, cost: r.cost };
}

// AI 없이 쓸 때: 제목 말로 종류만 짐작합니다.
export function guessKind(x) {
  if (x.kindHint) return x.kindHint;
  const t = `${x.title} ${x.text || ""}`;
  if (/투자\s*유치|투자를?\s*받|시드|프리\s*-?\s*A|시리즈\s*A|pre-?\s*a|series\s*a|엔젤|브릿지/i.test(t)) return "투자 유치";
  if (/팁스|TIPS|창업\s*패키지|창업도약|예비\s*창업|초기\s*창업|바우처|선정/i.test(t)) return "지원사업 선정";
  return "기타";
}

// ---------- 라우트·예약 실행 ----------

export function makeDemandRoutes(ctx) {
  const { db, TABLE, HttpError, GetCommand, PutCommand, BatchWriteCommand, queryAll, strip, now, newId, str, aiUsage, addAiUsage, AI_KEY, AI_MONTHLY_USD, putCompany, addActivity, DATA_KEY = "" } = ctx;
  const get = async (pk, sk) => (await db.send(new GetCommand({ TableName: TABLE, Key: { pk, sk } }))).Item;
  const put = (Item) => db.send(new PutCommand({ TableName: TABLE, Item }));
  const lines = (v, max = 30) =>
    String(v || "")
      .split(/[,\n]/)
      .map((w) => w.trim())
      .filter(Boolean)
      .slice(0, max);

  async function writeAll(items) {
    for (let i = 0; i < items.length; i += 25) {
      await db.send(new BatchWriteCommand({ RequestItems: { [TABLE]: items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } })) } }));
    }
  }
  async function deleteAll(keys) {
    for (let i = 0; i < keys.length; i += 25) {
      await db.send(new BatchWriteCommand({ RequestItems: { [TABLE]: keys.slice(i, i + 25).map((Key) => ({ DeleteRequest: { Key } })) } }));
    }
  }
  const aiLeft = async () => (AI_KEY ? (await aiUsage()).usd < AI_MONTHLY_USD : false);

  async function settings() {
    const r = (await get("SETTINGS", "demand")) || {};
    return {
      feeds: r.feeds ?? DEFAULT_FEEDS.join("\n"),
      news: r.news ?? DEFAULT_NEWS.join(", "),
      jobs: r.jobs ?? DEFAULT_JOBS.join(", "),
      exclude: r.exclude || "",
      minFit: r.minFit || 1,
      gnews: r.gnews !== false,
      kstartup: r.kstartup !== false,
      bizinfoKey: r.bizinfoKey || "",
      raw: r,
    };
  }
  const mask = (k) => (k ? `${k.slice(0, 3)}…${k.slice(-3)}` : "");
  const publicSettings = (st) => ({ feeds: st.feeds, news: st.news, jobs: st.jobs, exclude: st.exclude, minFit: st.minFit, gnews: st.gnews, kstartup: st.kstartup, bizinfoKey: mask(st.bizinfoKey), dataKey: !!DATA_KEY });

  // 타겟 기업 이름표 (이미 등록한 회사면 배지와 링크)
  async function companyIndex() {
    const map = new Map();
    for (const c of await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "COMPANY" } })) {
      const k = normOrg(c.name);
      if (k.length >= 2) map.set(k, { id: c.sk, name: c.name, grade: c.grade || undefined });
    }
    return map;
  }

  function toItem(raw, e, at) {
    const company = str(e?.company ?? raw.company, 100) || "";
    const url = str(raw.url, 500);
    const id = hash(`${url}|${normOrg(company)}`);
    return {
      pk: "DEMAND",
      sk: id,
      id,
      source: raw.source,
      sourceName: raw.sourceName,
      company,
      companyKey: normOrg(company),
      kind: DEMAND_KINDS.includes(e?.kind) ? e.kind : guessKind(raw),
      stage: str(e?.stage, 60) || undefined,
      fit: [1, 2, 3].includes(e?.fit) ? e.fit : undefined,
      title: str(raw.title, 200),
      summary: str(e?.summary, 160) || str(raw.text, 160) || undefined,
      org: str(raw.org, 100) || undefined,
      pitch: str(e?.pitch, 80) || undefined,
      url,
      date: raw.date ? new Date(Date.parse(raw.date) + 9 * 3600_000).toISOString().slice(0, 10) : undefined,
      deadline: raw.deadline,
      checked: e ? "ai" : "keyword",
      status: "new",
      foundAt: at,
    };
  }

  // 한 번 모으기. by: "schedule" 또는 관리자 이메일. web=true면 Claude 웹 검색도 합니다(버튼).
  async function collect(by, { web = false } = {}) {
    const started = Date.now();
    const st = await settings();
    const meta = (await get("DEMANDMETA", "latest")) || {};
    const existing = await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "DEMAND" } });
    const urlSeen = new Set(existing.map((x) => hash(x.url)));
    const errors = [];
    const extraEx = lines(st.exclude);
    const since = daysAgo(NEWS_DAYS).toISOString();
    const counts = { rss: 0, gnews: 0, kstartup: 0, bizinfo: 0, web: 0 };

    // 1) 무료 출처를 함께
    const jobs = [];
    for (const f of lines(st.feeds, 10).filter((u) => /^https?:\/\//.test(u))) {
      jobs.push(fromFeed(f).catch((e) => (errors.push({ source: "rss", code: e.code || "error", detail: new URL(f).hostname }), [])));
    }
    if (st.gnews) {
      const gErr = new Set();
      const g = (q, o) => fromGnews(q, o).catch((e) => (gErr.has(e.code) || (gErr.add(e.code), errors.push({ source: "gnews", code: e.code || "error" })), []));
      // 한꺼번에 부르면 구글이 일부를 막으니(429·503) 차례로, 사이를 조금 띄워 부릅니다
      const qs = [...lines(st.news, 15).map((q) => [q, {}]), ...lines(st.jobs, 10).map((q) => [q, { jobs: true }])];
      jobs.push(
        (async () => {
          const all = [];
          for (const [q, o] of qs) {
            all.push(...(await g(q, o)));
            await new Promise((r) => setTimeout(r, 700));
          }
          return all;
        })(),
      );
    }
    if (st.kstartup && DATA_KEY) jobs.push(fromKstartup(DATA_KEY).catch((e) => (errors.push({ source: "kstartup", code: e.code || "kstartup_error" }), [])));
    if (st.bizinfoKey) jobs.push(fromBizinfo(st.bizinfoKey).catch((e) => (errors.push({ source: "bizinfo", code: e.code || "bizinfo_error" }), [])));
    const raw = (await Promise.all(jobs)).flat();
    const fresh = [];
    const programs = []; // 지원사업 공고: AI 없이 그대로 저장
    const batchSeen = new Set();
    for (const x of raw) {
      if (!x.url || !/^https?:\/\//.test(x.url) || !x.title) continue;
      if (x.date && x.date < since && x.kindHint !== "지원사업 공고") continue;
      const h = hash(x.url);
      if (urlSeen.has(h) || batchSeen.has(h)) continue;
      batchSeen.add(h);
      const t = `${x.title} ${x.text || ""}`;
      if (extraEx.some((w) => t.includes(w))) continue;
      if (x.kindHint === "지원사업 공고") {
        if (!programFits(x)) continue;
        counts[x.source]++;
        programs.push(x);
        continue;
      }
      if (!x.jobs && (!SIGNAL_RE.test(t) || NOISE_RE.test(x.title))) continue;
      counts[x.source]++;
      fresh.push(x);
    }

    // 2) Claude가 기업 이름·종류·적합도를 뽑습니다 (기사 40건씩, 최대 240건)
    const at = now();
    const writes = [];
    let aiCost = 0;
    const canAi = await aiLeft();
    const list = fresh.slice(0, 240);
    if (list.length && canAi) {
      const batches = [];
      for (let i = 0; i < list.length; i += 40) batches.push(list.slice(i, i + 40));
      await Promise.all(
        batches.map(async (batch) => {
          try {
            const r = await extract(AI_KEY, batch);
            aiCost += r.cost;
            const used = new Set();
            for (const e of r.items) {
              used.add(e.i);
              writes.push(toItem(batch[e.i], e, at));
            }
            // 신호가 없다고 본 기사는 다시 판단하지 않도록 기억만 해 둡니다
            batch.forEach((x, i) => {
              if (!used.has(i)) writes.push({ pk: "DEMAND", sk: hash(x.url), id: hash(x.url), url: str(x.url, 500), title: str(x.title, 200), source: x.source, status: "drop", foundAt: at });
            });
          } catch (e) {
            if (!(e instanceof AiError)) throw e;
            aiCost += e.cost || 0;
            errors.push({ source: "ai", code: e.code });
            for (const x of batch) writes.push(toItem(x, null, at));
          }
        }),
      );
    } else {
      if (list.length) errors.push({ source: "ai", code: AI_KEY ? "ai_budget" : "ai_key_missing" });
      for (const x of list) writes.push(toItem(x, null, at));
    }

    for (const x of programs.slice(0, 60)) writes.push({ ...toItem(x, null, at), company: "", companyKey: "", checked: "program" });

    // 3) 버튼: Claude 웹 검색
    if (web) {
      if (!canAi) errors.push({ source: "web", code: AI_KEY ? "ai_budget" : "ai_key_missing" });
      else {
        try {
          const known = [...new Set(existing.filter((x) => x.company && x.status !== "drop").map((x) => x.company))];
          const r = await findWeb(AI_KEY, { extra: lines(st.news, 10), known });
          aiCost += r.cost;
          for (const x of r.items) {
            if (!/^https?:\/\//.test(x.url || "") || !x.company || x.korea !== true || urlSeen.has(hash(x.url))) continue;
            counts.web++;
            writes.push(toItem({ source: "web", sourceName: "웹 검색", title: x.title || x.summary, url: x.url, date: x.date ? `${x.date.slice(0, 10)}T00:00:00Z` : undefined }, x, at));
          }
        } catch (e) {
          if (!(e instanceof AiError)) throw e;
          aiCost += e.cost || 0;
          errors.push({ source: "web", code: e.code });
        }
      }
    }
    if (aiCost) await addAiUsage(aiCost);

    // 4) 이미 있는 신호는 그대로(상태 유지), 타겟 기업과 이름이 같으면 연결 표시
    const have = new Set(existing.map((x) => x.sk));
    const uniq = new Map();
    for (const w of writes) if (!have.has(w.sk) && !uniq.has(w.sk)) uniq.set(w.sk, w);
    let added = 0;
    try {
      const cos = await companyIndex();
      for (const w of uniq.values()) {
        if (w.status === "drop") continue;
        added++;
        const m = w.companyKey && cos.get(w.companyKey);
        if (m) w.match = m;
      }
    } catch (e) {
      console.error("demand match", e?.message);
    }
    await writeAll([...uniq.values()]);

    // 5) 정리
    const cut = daysAgo(KEEP_DAYS).toISOString();
    const dropCut = daysAgo(DROP_KEEP_DAYS).toISOString();
    const old = existing.filter(
      (x) =>
        (x.status === "drop" ? String(x.foundAt) < dropCut : ["new", "skip"].includes(x.status) && !x.companyId && String(x.foundAt) < cut) ||
        // 손대지 않은 지원사업 공고는 마감이 지나거나 거르기 기준에 맞지 않게 되면 지웁니다
        (x.kind === "지원사업 공고" && x.status === "new" && !programFits({ title: x.title, text: x.summary, deadline: x.deadline, date: x.date })),
    );
    await deleteAll(old.map((x) => ({ pk: x.pk, sk: x.sk })));

    const run = { at, by, web, ms: Date.now() - started, fetched: raw.length, candidates: fresh.length, added, counts, removed: old.length, aiCost: Math.round(aiCost * 10000) / 10000, errors };
    await put({ pk: "DEMANDMETA", sk: "latest", ...run, history: [run, ...(meta.history || [])].slice(0, 14) });
    console.log("demand", JSON.stringify({ ...run, by: by === "schedule" ? by : "admin" }));
    return run;
  }

  async function list() {
    const [items, meta, st] = await Promise.all([queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "DEMAND" } }), get("DEMANDMETA", "latest"), settings()]);
    return {
      items: items.filter((x) => x.status !== "drop").map(strip),
      meta: meta ? strip(meta) : null,
      settings: publicSettings(st),
      status: DEMAND_STATUS,
      kinds: DEMAND_KINDS,
    };
  }

  // 같은 기업의 신호를 타겟 기업 하나로: 있으면 연결, 없으면 만들고 "발굴" 영업 건을 엽니다.
  async function link(companyKey, user) {
    const all = (await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "DEMAND" } })).filter((x) => x.companyKey === companyKey && x.status !== "drop");
    if (!all.length) throw new HttpError(404, "not_found");
    const cos = await companyIndex();
    let company = cos.get(companyKey);
    let created = false;
    const first = [...all].sort((a, b) => (b.fit || 0) - (a.fit || 0))[0];
    const evidence = all.map((x) => `- [${x.kind}${x.stage ? ` · ${x.stage}` : ""}] ${x.title} (${x.date || x.foundAt.slice(0, 10)}) ${x.url}`).join("\n");
    if (!company) {
      const c = await putCompany(
        {
          name: first.company,
          source: `수요 신호: ${[...new Set(all.map((x) => x.kind))].join(", ")}`,
          memo: [first.summary, first.pitch && `제안 포인트: ${first.pitch}`, `신호:\n${evidence}`].filter(Boolean).join("\n").slice(0, 3000),
          tags: ["수요 신호", first.kind],
        },
        user,
      );
      company = { id: c.id, name: c.name };
      created = true;
      const dealId = newId();
      const next = new Date(Date.now() + 9 * 3600_000 + 2 * 86400_000).toISOString().slice(0, 10);
      const action = first.kind === "투자 유치" ? "투자 축하와 함께 제품 개발 제안" : first.kind === "지원사업 선정" ? "선정 축하와 함께 사업비 개발 일정 제안" : first.kind === "개발자 채용" ? "채용 전 외주로 먼저 시작하는 방안 제안" : "첫 연락";
      await put({ pk: "DEAL", sk: dealId, id: dealId, title: `${c.name} ${first.pitch || first.kind}`.slice(0, 100), companyId: c.id, companyName: c.name, stage: "발굴", nextAction: action, nextDate: next, createdAt: now(), updatedAt: now() });
      await addActivity(c.id, { type: "메모", body: `수요 신호에서 등록 (영업 건: 발굴)\n${evidence}`.slice(0, 2000) }, user);
    } else {
      await addActivity(company.id, { type: "메모", body: `수요 신호 연결\n${evidence}`.slice(0, 2000) }, user);
    }
    const at = now();
    const updated = all.map((x) => ({ ...x, companyId: company.id, match: { id: company.id, name: company.name, grade: company.grade }, status: x.status === "new" ? "star" : x.status, updatedAt: at }));
    await writeAll(updated);
    return { companyId: company.id, created, items: updated.map(strip) };
  }

  async function authed(method, seg, body, user) {
    if (method === "GET" && seg.length === 1) return list();
    if (method === "POST" && seg[1] === "run" && seg.length === 2) {
      const run = await collect(user.email, { web: body.web === true });
      return { run, ...(await list()) };
    }
    if (method === "POST" && seg[1] === "link" && seg.length === 2) {
      const key = str(body.companyKey, 120);
      if (!key) throw new HttpError(400, "company_required");
      return link(key, user);
    }
    if (method === "PUT" && seg[1] === "settings" && seg.length === 2) {
      const prev = await settings();
      const keyOf = (name, re) => {
        if (body[name] === "") return "";
        if (typeof body[name] !== "string" || body[name].includes("…")) return prev.raw[name] || "";
        const v = body[name].trim();
        if (!re.test(v)) throw new HttpError(400, "key_invalid");
        return v;
      };
      const item = {
        pk: "SETTINGS",
        sk: "demand",
        feeds: str(body.feeds, 2000) ?? prev.feeds,
        news: str(body.news, 1000) ?? prev.news,
        jobs: str(body.jobs, 1000) ?? prev.jobs,
        exclude: str(body.exclude, 1000) ?? prev.exclude,
        minFit: [1, 2, 3].includes(body.minFit) ? body.minFit : prev.minFit,
        gnews: typeof body.gnews === "boolean" ? body.gnews : prev.gnews,
        kstartup: typeof body.kstartup === "boolean" ? body.kstartup : prev.kstartup,
        bizinfoKey: keyOf("bizinfoKey", /^[A-Za-z0-9_+\/=-]{8,120}$/) || undefined,
        updatedAt: now(),
        by: user.email,
      };
      await put(item);
      return { settings: publicSettings(await settings()) };
    }
    // PUT /demand/<id> { status, memo }
    if (method === "PUT" && seg.length === 2) {
      const prev = await get("DEMAND", decodeURIComponent(seg[1]));
      if (!prev || prev.status === "drop") throw new HttpError(404, "not_found");
      const item = {
        ...prev,
        status: Object.keys(DEMAND_STATUS).includes(body.status) ? body.status : prev.status,
        memo: typeof body.memo === "string" ? str(body.memo, 1000) : prev.memo,
        updatedAt: now(),
      };
      await put(item);
      return { item: strip(item) };
    }
    throw new HttpError(404, "not_found");
  }

  // 이미 모은 신호 중 해외 기업을 한 번 걸러 냅니다 (운영 점검용 {"job":"demand-korea-check"}). 손대지 않은 신호만 지웁니다.
  async function koreaCheck() {
    const all = (await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "DEMAND" } })).filter(
      (x) => x.status === "new" && !x.companyId && x.company && x.kind !== "지원사업 공고",
    );
    if (!all.length || !(await aiLeft())) return { checked: 0, removed: [] };
    const schema = obj({ items: { type: "array", items: obj({ i: { type: "integer" }, korea: KOREA }) } });
    const system = `목록의 각 줄(i)에 나온 기업이 한국 기업인지 판단하세요.\n${KOREA_RULE}\n모든 줄에 대해 한 항목씩 답하세요.`;
    const removed = [];
    let cost = 0;
    for (let k = 0; k < all.length; k += 60) {
      const part = all.slice(k, k + 60);
      const r = await ask({ apiKey: AI_KEY, system, input: part.map((x, i) => `${i}. ${x.company} | ${x.title}${x.summary ? ` | ${x.summary}` : ""}`).join("\n"), schema, maxTokens: 4000, timeout: 60_000 });
      cost += r.cost;
      for (const e of r.out.items || []) if (e.korea === false && part[e.i]) removed.push(part[e.i]);
    }
    if (cost) await addAiUsage(cost);
    await deleteAll(removed.map((x) => ({ pk: x.pk, sk: x.sk })));
    return { checked: all.length, removed: removed.map((x) => `${x.company} | ${x.title}`), cost };
  }

  return { authed, collect, koreaCheck };
}
