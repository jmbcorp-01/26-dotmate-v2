// 입찰 공고: 매일 09:00(한국 시간)에 개발 관련 입찰 공고를 모읍니다.
//  1) 나라장터(조달청 입찰공고정보서비스, 공공데이터포털 OpenAPI) 용역 공고: 공공기관·공기업이 낸 공고 전부를 받아 개발 관련만 남깁니다.
//  2) Claude 웹 검색: 나라장터 밖(대기업·중견기업·공기업 자체 구매 포털, 협회 공지)에 공개된 개발 입찰·제안요청 공고.
//     로그인이 필요한 협력사 포털은 읽지 않습니다. 공개 페이지에서 확인되는 것만 적습니다.
// 예약 실행: EventBridge 규칙 dotmate-bids-daily → 이 Lambda를 {"job":"bids"}로 호출 (infra/sales-api/deploy.sh)
//
// 저장:  pk=BID      sk=<source>#<id>   공고 한 건 (status·memo는 관리자 입력, 다시 모아도 유지)
//        pk=BIDMETA  sk=latest          마지막 실행 결과, 최근 실행 기록
//        pk=SETTINGS sk=bids            웹 검색 켜기, 더 찾을 말, 뺄 말
import { createHash } from "node:crypto";
import { ask, webSearch } from "./outreach-ai.mjs";
import { AiError } from "./ai-score.mjs";

export const BID_STATUS = { new: "새 공고", star: "관심", review: "참여 검토", applied: "참여함", skip: "제외" };
export const BID_FIELDS = ["웹", "앱", "시스템", "AI·데이터", "유지보수·운영", "기타 개발"];

// 공공데이터포털 서비스 주소가 바뀐 적이 있어(…Service → …Service02) 새 주소부터 차례로 씁니다.
const G2B_URLS = [
  "https://apis.data.go.kr/1230000/ad/BidPublicInfoService02/getBidPblancListInfoServc02",
  "https://apis.data.go.kr/1230000/ad/BidPublicInfoService/getBidPblancListInfoServc",
];
const G2B_MAX_DAYS = 6; // 한 번에 조회할 수 있는 기간이 7일로 줄었습니다(2026-11-10 공지)
const KEEP_DAYS = 30; // 마감 뒤 이 기간이 지나면 지웁니다

// 개발 관련 공고 거르기. 1차는 공고명·분류 말로 고르고, AI 키가 있으면 2차로 Claude가 판단·요약합니다.
const INCLUDE = [
  "시스템", "홈페이지", "웹사이트", "누리집", "웹 ", "웹진", "플랫폼", "포털", "애플리케이션", "어플리케이션", "모바일", "앱 ", "앱(", "앱개발",
  "소프트웨어", "SW", "S/W", "정보화", "전산", "데이터베이스", "DB구축", "DB 구축", "빅데이터", "데이터 구축", "인공지능", "AI", "챗봇",
  "클라우드", "ERP", "그룹웨어", "키오스크", "메타버스", "디지털 전환", "디지털전환", "DX", "AX", "API", "프로그램 개발", "전자",
];
const EXCLUDE = [
  "공사", "건축", "토목", "조경", "청소", "경비", "급식", "식자재", "인쇄", "수거", "폐기물", "측량", "감리", "도로", "하천", "상하수도",
  "학술", "연구용역", "행사", "축제", "홍보물", "현수막", "번역", "보험", "운송", "임대", "차량", "방역", "소독", "주차", "시설물", "전기안전",
  "실시설계", "기본설계", "타당성", "환경영향", "지반", "수목", "녹지", "조형물", "인테리어", "가구", "피복", "교육생", "위탁교육", "채용대행",
  "장례", "벌목", "준설", "복원", "발굴조사", "CCTV 설치", "통신공사", "케이블", "냉난방", "승강기",
];
// 공공조달분류가 소프트웨어 개발·유지 쪽이면 공고명과 상관없이 후보로 봅니다.
const IT_CATEGORY = /정보시스템개발|정보시스템유지관리|소프트웨어|데이터서비스|인공지능/;
// 이 분류는 공고명에 개발 말이 있어도 뺍니다 (장비·시설·교육·연구·인력·영상 등)
const NON_DEV_CATEGORY = /전산장비|시설설비|측량|교육서비스|연구조사|인력공급|동영상|대기오염|고객센터|사업장위탁|청소|경비|급식|설계|감리|운송|인쇄/;
// 이미 운영 중인 시스템의 유지관리만 하는 공고. "유지보수 공고도 받기"를 켜야 남깁니다.
const MAINT = /유지관리|유지보수|운영지원|위탁운영|운영 및 관리|운영관리|일상운영|ON-CALL|점검/;
const BUILD = /구축|개발|고도화|기능개선|개편|리뉴얼|재구축|전환|신규|개선 사업|플랫폼 조성|도입/;
// 경쟁 입찰이 아닌 공고 (특정 업체와 수의 협상)
const PRIVATE = /수의시담|수의계약|\[수의/;
// 이 숫자를 바꾸면 다음 수집 때 아직 손대지 않은(새 공고) 항목을 지우고 최근 3일치를 새 기준으로 다시 모읍니다.
const FILTER_VERSION = 2;

const kstNow = () => new Date(Date.now() + 9 * 3600_000);
const kstDate = () => kstNow().toISOString().slice(0, 10);
// 나라장터 조회 시각 형식: YYYYMMDDHHmm (한국 시간)
const g2bTime = (d) => d.toISOString().slice(0, 16).replace(/[-T:]/g, "");
const serviceKey = (k) => (/%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k));
const money = (v) => {
  const n = Number(String(v ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
};
// "2026-12-15 10:00:00" / "202612151000" / "2026/12/15 10:00" → "2026-12-15 10:00"
const dt = (v) => {
  const s = String(v || "").trim();
  let m = /^(\d{4})[-./]?(\d{2})[-./]?(\d{2})[ T]?(\d{2})?:?(\d{2})?/.exec(s);
  if (!m) return undefined;
  return `${m[1]}-${m[2]}-${m[3]}${m[4] ? ` ${m[4]}:${m[5] || "00"}` : ""}`;
};
const pick = (o, ...keys) => {
  for (const k of keys) if (o?.[k] !== undefined && o[k] !== null && String(o[k]).trim() !== "") return String(o[k]).trim();
  return "";
};

export function matchesDev(title, category = "", extra = [], extraExclude = [], { maint = false, method = "" } = {}) {
  const t = ` ${title} `;
  if ([...EXCLUDE, ...extraExclude].some((w) => w && t.includes(w))) return false;
  if (PRIVATE.test(t) || /수의/.test(method)) return false;
  if (category && NON_DEV_CATEGORY.test(category)) return false;
  if (!maint && MAINT.test(t) && !BUILD.test(t)) return false;
  if (category && IT_CATEGORY.test(category)) return true;
  return [...INCLUDE, ...extra].some((w) => w && t.includes(w));
}

export class BidSourceError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

// ---------- 나라장터 ----------

let g2bUrl = null; // 이번 Lambda 실행 환경에서 통한 주소

async function g2bPage(key, url, params) {
  const qs = new URLSearchParams({ ...params, type: "json" }).toString();
  let res;
  try {
    res = await fetch(`${url}?serviceKey=${serviceKey(key)}&${qs}`, { signal: AbortSignal.timeout(25_000) });
  } catch {
    throw new BidSourceError("data_unreachable");
  }
  const text = await res.text();
  if (res.status === 404 || /NO_OPENAPI_SERVICE|API not found|Unexpected errors/i.test(text)) throw new BidSourceError("g2b_no_service");
  if (/SERVICE_KEY_IS_NOT_REGISTERED|SERVICE ACCESS DENIED/.test(text)) throw new BidSourceError("g2b_not_approved");
  if (/SERVICE_KEY|Unauthorized/i.test(text) || res.status === 401 || res.status === 403) throw new BidSourceError("data_key_invalid");
  if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS/.test(text)) throw new BidSourceError("data_limit");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    console.error("g2b", res.status, text.slice(0, 300));
    throw new BidSourceError("data_error");
  }
  const head = data?.response?.header || data?.header || {};
  if (head.resultCode && !["00", "0", "000"].includes(String(head.resultCode))) {
    console.error("g2b result", head.resultCode, head.resultMsg);
    if (String(head.resultCode) === "03") return { items: [], total: 0 }; // NODATA_ERROR
    throw new BidSourceError(/12/.test(head.resultCode) ? "g2b_no_service" : /30|31|20/.test(head.resultCode) ? "g2b_not_approved" : "data_error");
  }
  const body = data?.response?.body || data?.body || {};
  const raw = Array.isArray(body.items) ? body.items : body.items?.item;
  return { items: Array.isArray(raw) ? raw : raw ? [raw] : [], total: Number(body.totalCount || 0) };
}

// 기간 안에 올라온 용역 공고 전부 (한 페이지 최대 999건)
async function g2bFetch(key, from, to) {
  const params = { inqryDiv: "1", inqryBgnDt: g2bTime(from), inqryEndDt: g2bTime(to), numOfRows: "999" };
  const urls = g2bUrl ? [g2bUrl] : G2B_URLS;
  let lastErr;
  for (const url of urls) {
    try {
      const all = [];
      for (let page = 1; page <= 10; page++) {
        const r = await g2bPage(key, url, { ...params, pageNo: String(page) });
        all.push(...r.items);
        if (r.items.length < 999 || all.length >= r.total) break;
      }
      g2bUrl = url;
      return all;
    } catch (e) {
      lastErr = e;
      if (!(e instanceof BidSourceError) || e.code !== "g2b_no_service") throw e;
    }
  }
  throw lastErr;
}

export function fromG2b(x) {
  const no = pick(x, "bidNtceNo");
  if (!no) return null;
  const ord = pick(x, "bidNtceOrd") || "000";
  const budget = money(pick(x, "asignBdgtAmt"));
  const presumed = money(pick(x, "presmptPrce"));
  const kind = pick(x, "ntceKindNm");
  return {
    source: "g2b",
    id: no,
    ord,
    title: pick(x, "bidNtceNm"),
    org: pick(x, "dminsttNm", "ntceInsttNm"), // 실제 수요기관 우선
    noticeOrg: pick(x, "ntceInsttNm"),
    budget: budget ?? presumed,
    budgetNote: budget ? "배정예산(부가세 포함)" : presumed ? "추정가격(부가세 별도)" : undefined,
    deadline: dt(pick(x, "bidClseDt", "bidClseDate")),
    openAt: dt(pick(x, "opengDt")),
    postedAt: dt(pick(x, "bidNtceDt", "rgstDt")),
    url: pick(x, "bidNtceDtlUrl", "bidNtceUrl") || undefined,
    method: pick(x, "cntrctCnclsMthdNm") || undefined,
    category: [pick(x, "pubPrcrmntClsfcNm"), pick(x, "srvceDivNm")].filter(Boolean).join(" · ") || undefined,
    kind: kind || undefined,
    cancelled: /취소/.test(kind) || undefined,
    officer: pick(x, "ntceInsttOfclNm") || undefined,
  };
}

// ---------- Claude: 개발 공고 판단·요약, 나라장터 밖 공고 찾기 ----------

const s = { type: "string" };
const obj = (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });

const JUDGE_SYSTEM = `당신은 웹·앱·사내 시스템을 개발하는 회사 닷메이트의 입찰 담당자입니다.
입찰 공고 목록을 보고 각 공고가 "소프트웨어 개발 회사가 수행할 수 있는 일"인지 판단하세요.
- dev=true: 웹사이트·홈페이지, 모바일 앱, 정보시스템·플랫폼의 새 구축·개발·고도화·기능개선, 데이터·AI 시스템 구축.
- dev=false: 장비·하드웨어 구매·유지보수, 공사·설치, 연구·조사·컨설팅·전략계획만, 콘텐츠 제작(영상·디자인·교육 콘텐츠)만, 교육·행사 운영, 인력 파견·상주 운영만, 서버·네트워크·보안 장비 운영.
- 이미 있는 소프트웨어의 유지관리·운영만 하는 공고: 아래에 "유지보수 포함"이라고 적혀 있으면 dev=true(field=유지보수·운영), 없으면 dev=false.
- field는 ${BID_FIELDS.join(", ")} 중 하나.
- summary는 무엇을 만드는 일인지 한 문장(45자 이내), 공고명에 없는 내용은 지어내지 마세요.`;

async function judge(apiKey, list, maint) {
  const schema = obj({ items: { type: "array", items: obj({ i: { type: "integer" }, dev: { type: "boolean" }, field: { type: "string", enum: BID_FIELDS }, summary: s }) } });
  const input = list
    .map((b, i) => `${i}. ${b.title} | ${b.org}${b.category ? ` | ${b.category}` : ""}${b.method ? ` | ${b.method}` : ""}${b.budget ? ` | ${Math.round(b.budget / 10000).toLocaleString()}만 원` : ""}`)
    .join("\n");
  const r = await ask({ apiKey, system: JUDGE_SYSTEM, input: `${maint ? "유지보수 포함\n" : ""}${input}`, schema, maxTokens: 8000, timeout: 90_000 });
  const map = new Map();
  for (const x of r.out.items || []) if (Number.isInteger(x.i) && list[x.i]) map.set(x.i, x);
  return { map, cost: r.cost };
}

const FIND_SYSTEM = `당신은 웹·앱·사내 시스템을 개발하는 회사 닷메이트의 입찰 담당자입니다.
웹 검색으로 지금 참여할 수 있는 "소프트웨어 개발" 입찰·제안요청(RFP)·개발 협력사 모집 공고를 찾으세요.
찾을 곳: 대기업·중견기업·공기업·공공기관의 자체 구매·조달 포털 공지, 기관 홈페이지 공지사항, 대학·병원·협회·재단의 입찰 공고, 지자체 출연기관 공고.
규칙:
- 나라장터(g2b.go.kr)에 올라온 공고는 이미 따로 모으니 빼세요.
- 오늘 기준 아직 마감되지 않은 공고만. 마감일을 확인할 수 없으면 게시일이 최근 2주 안일 때만 넣고 deadline은 빈 문자열.
- 웹·앱·시스템·플랫폼 개발이나 소프트웨어 유지보수 공고만. 공사, 장비 구매, 연구용역, 행사, 영상 제작은 빼세요.
- 로그인해야 보이는 내용은 쓰지 마세요. 공개 페이지에서 확인한 것만, 지어내지 마세요.
- company는 발주 기업·기관 이름, url은 공고 원문 주소, budget은 공고에 적힌 금액 그대로(없으면 빈 문자열), deadline은 YYYY-MM-DD.
- summary는 무엇을 만드는 일인지 한 문장(60자 이내).
- 최대 15건, 검색은 8회 이내. 찾지 못했으면 items는 비우고 notes에 어디를 찾아봤는지 한 문장.`;

async function findOutside(apiKey, { extra, known }) {
  const schema = obj({
    items: { type: "array", items: obj({ company: s, title: s, summary: s, budget: s, deadline: s, postedAt: s, url: s, field: { type: "string", enum: BID_FIELDS } }) },
    notes: s,
  });
  const input = [
    `오늘 날짜: ${kstDate()}`,
    extra.length ? `특히 이런 공고를 더 찾으세요: ${extra.join(", ")}` : null,
    known.length ? `이미 알고 있는 공고(빼세요): ${known.slice(0, 60).join(" / ")}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const r = await ask({ apiKey, system: FIND_SYSTEM, input, schema, tools: [webSearch(8)], maxTokens: 8000, timeout: 90_000, budgetMs: 80_000 });
  const items = Array.isArray(r.out.items) ? r.out.items.slice(0, 15) : [];
  console.log("bids web", JSON.stringify({ searches: r.searches, found: items.length, notes: String(r.out.notes || "").slice(0, 300) }));
  return { items, cost: r.cost };
}

// ---------- 타겟 기업 개발 신호 (주 1회, 기업별 웹 검색) ----------

export const SIGNAL_KINDS = ["입찰·제안요청", "개발자 채용", "리뉴얼·신규 서비스", "투자·확장", "기타"];

const SIGNAL_SYSTEM = `당신은 웹·앱·사내 시스템을 개발하는 회사 닷메이트의 영업 리서처입니다.
주어진 기업 한 곳에 대해, 웹 검색으로 최근 90일 안에 나온 "개발 외주 수요" 신호를 찾으세요.
찾을 것:
- 입찰·제안요청: 그 기업이 낸 웹·앱·시스템 개발 입찰, RFP, 개발 협력사 모집 공고
- 개발자 채용: 웹·앱·백엔드 개발자, 쇼핑몰 운영 개발자 채용 공고(사람인·원티드·잡코리아 등)
- 리뉴얼·신규 서비스: 홈페이지·쇼핑몰·앱 리뉴얼이나 새 온라인 서비스 계획·출시 소식
- 투자·확장: 투자 유치, 정부지원사업 선정, 신사업·해외 진출처럼 시스템 수요가 생길 소식
규칙:
- 바로 그 기업에 대한 내용만. 이름이 같은 다른 회사는 빼세요.
- 실제로 검색 결과에서 확인한 것만, url은 원문 주소, date는 YYYY-MM-DD(모르면 빈 문자열).
- 오늘 기준 90일보다 오래된 소식과 이미 마감된 공고는 빼세요.
- summary는 닷메이트가 무엇을 제안할 수 있는지가 보이게 한 문장(60자 이내).
- 없으면 signals는 비우세요. 최대 5건, 검색은 4회 이내.`;

async function findSignals(apiKey, company) {
  const schema = obj({
    signals: { type: "array", items: obj({ kind: { type: "string", enum: SIGNAL_KINDS }, title: s, summary: s, url: s, date: s }) },
  });
  const input = [
    `오늘 날짜: ${kstDate()}`,
    `기업: ${company.name}`,
    company.website && `홈페이지: ${company.website}`,
    company.industry && `산업: ${company.industry}`,
    company.region && `지역: ${company.region}`,
    company.address && `주소: ${company.address}`,
  ]
    .filter(Boolean)
    .join("\n");
  const r = await ask({ apiKey, system: SIGNAL_SYSTEM, input, schema, tools: [webSearch(4)], maxTokens: 4000, timeout: 70_000, budgetMs: 45_000 });
  return { signals: Array.isArray(r.out.signals) ? r.out.signals.slice(0, 5) : [], cost: r.cost };
}

// 회사 이름 맞추기: (주)·주식회사·재단법인·공백 등을 뺍니다.
export const normOrg = (v) =>
  String(v || "")
    .replace(/[（(][^)）]*[)）]|주식회사|유한회사|재단법인|사단법인|학교법인|의료법인|㈜|\s/g, "")
    .toLowerCase();

// ---------- 라우트·예약 실행 ----------

export function makeBidRoutes(ctx) {
  const { db, TABLE, HttpError, GetCommand, PutCommand, DeleteCommand, BatchWriteCommand, queryAll, strip, now, str, aiUsage, addAiUsage, AI_KEY, AI_MONTHLY_USD, dataKey, INDUSTRIES = [] } = ctx;
  const get = async (pk, sk) => (await db.send(new GetCommand({ TableName: TABLE, Key: { pk, sk } }))).Item;
  const put = (Item) => db.send(new PutCommand({ TableName: TABLE, Item }));
  const words = (v) =>
    String(v || "")
      .split(/[,\n]/)
      .map((w) => w.trim())
      .filter(Boolean)
      .slice(0, 40);

  async function settings() {
    const r = (await get("SETTINGS", "bids")) || {};
    return { web: r.web !== false, aiFilter: r.aiFilter !== false, maint: r.maint === true, webDaily: r.webDaily === true, include: r.include || "", exclude: r.exclude || "", updatedAt: r.updatedAt };
  }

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

  const aiLeft = async () => {
    if (!AI_KEY) return false;
    const u = await aiUsage();
    return u.usd < u.cap;
  };

  // 타겟 기업(직접 관리) + 타겟 DB(국민연금 사업장, 마지막 불러오기분) 이름표
  async function loadTargets() {
    const companies = new Map();
    for (const c of await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "COMPANY" } })) {
      const k = normOrg(c.name);
      if (k.length >= 2) companies.set(k, { type: "company", id: c.sk, name: c.name, grade: c.grade || undefined });
    }
    const prospects = new Map();
    const meta = (await get("PROSMETA", "latest")) || null;
    if (meta) {
      for (const industry of INDUSTRIES) {
        const rows = await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": `PROS#${industry}` }, ProjectionExpression: "#n, industry, bizNo, loadId, ym", ExpressionAttributeNames: { "#n": "name" } });
        for (const r of rows) {
          if (meta.loadId ? r.loadId !== meta.loadId : r.ym !== meta.ym) continue;
          const k = normOrg(r.name);
          if (k.length >= 3 && !prospects.has(k)) prospects.set(k, { type: "prospect", name: r.name, industry: r.industry, bizNo: r.bizNo || undefined });
        }
      }
    }
    return {
      size: companies.size + prospects.size,
      find(org) {
        const k = normOrg(org);
        if (k.length < 2) return null;
        return companies.get(k) || prospects.get(k) || null;
      },
    };
  }

  // 타겟 기업 개발 신호: A·B등급 기업을 7일에 한 번씩, 한 번 실행에 몇 곳씩 웹 검색합니다.
  async function signals(by, { companyId } = {}) {
    const started = Date.now();
    if (!AI_KEY) return { checked: 0, found: 0, errors: [{ source: "signal", code: "ai_key_missing" }] };
    const companies = (await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "COMPANY" } })).map((c) => ({ ...c, id: c.sk }));
    const checks = new Map((await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "SIGCHECK" } })).map((x) => [x.sk, x.at]));
    const weekAgo = new Date(Date.now() - 6.5 * 86400_000).toISOString();
    const queue = companyId
      ? companies.filter((c) => c.id === companyId)
      : companies
          .filter((c) => ["A", "B"].includes(c.grade) && (checks.get(c.id) || "") < weekAgo)
          .sort((a, b) => String(checks.get(a.id) || "").localeCompare(String(checks.get(b.id) || "")) || (b.scoreTotal || 0) - (a.scoreTotal || 0));
    const known = new Set((await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "SIGNAL" }, ProjectionExpression: "sk" })).map((x) => x.sk));
    let cost = 0;
    let found = 0;
    let checked = 0;
    const errors = [];
    const one = async (c) => {
      if (!(await aiLeft())) {
        errors.push({ source: "signal", code: "ai_budget" });
        return;
      }
      try {
        const r = await findSignals(AI_KEY, c);
        cost += r.cost;
        const at = now();
        const items = [];
        for (const x of r.signals) {
          const url = str(x.url, 500);
          const title = str(x.title, 200);
          if (!url || !/^https?:\/\//.test(url) || !title) continue;
          const sk = `${c.id}#${createHash("sha1").update(url.replace(/#.*$/, "")).digest("hex").slice(0, 12)}`;
          if (known.has(sk)) continue;
          known.add(sk);
          items.push({ pk: "SIGNAL", sk, companyId: c.id, companyName: c.name, grade: c.grade || undefined, kind: SIGNAL_KINDS.includes(x.kind) ? x.kind : "기타", title, summary: str(x.summary, 160), url, date: dt(x.date)?.slice(0, 10), status: "new", foundAt: at });
        }
        await writeAll([...items, { pk: "SIGCHECK", sk: c.id, at, found: items.length }]);
        found += items.length;
        checked++;
      } catch (e) {
        if (e instanceof AiError) {
          cost += e.cost || 0;
          errors.push({ source: "signal", code: e.code });
        } else throw e;
      }
    };
    // 동시에 4곳씩, 60초가 지나면 새로 시작하지 않습니다 (Lambda 150초 안에 끝내기)
    const list = queue.slice(0, companyId ? 1 : 12);
    for (let i = 0; i < list.length; i += 4) {
      if (i && Date.now() - started > 60_000) break;
      await Promise.all(list.slice(i, i + 4).map(one));
    }
    if (cost) await addAiUsage(cost, "signals");
    // 90일 지난 신호 정리 (관심 표시한 것은 남김)
    const cut = new Date(Date.now() - 90 * 86400_000).toISOString();
    const stale = (await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "SIGNAL" } })).filter((x) => x.status !== "star" && String(x.foundAt) < cut);
    await deleteAll(stale.map((x) => ({ pk: x.pk, sk: x.sk })));
    const run = { at: now(), by, checked, waiting: Math.max(0, queue.length - checked), found, aiCost: Math.round(cost * 10000) / 10000, errors: [...new Map(errors.map((e) => [e.code, e])).values()] };
    await put({ pk: "BIDMETA", sk: "signals", ...run });
    console.log("signals", JSON.stringify({ ...run, by: by === "schedule" ? by : "admin" }));
    return run;
  }

  // 한 번 모으기. by: "schedule" 또는 관리자 이메일
  async function collect(by) {
    const started = Date.now();
    const st = await settings();
    const meta = (await get("BIDMETA", "latest")) || {};
    let existing = await queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "BID" } });
    // 거르는 기준이 바뀌었으면: 손대지 않은 새 공고를 지우고 최근 3일치를 다시 모읍니다 (관심·메모 단 공고는 그대로).
    let reset = 0;
    if ((meta.filterVersion || 1) !== FILTER_VERSION) {
      const drop = existing.filter((x) => x.status === "new" && !x.memo);
      await deleteAll(drop.map((x) => ({ pk: x.pk, sk: x.sk })));
      existing = existing.filter((x) => !drop.includes(x));
      reset = drop.length;
      delete meta.g2bUntil;
    }
    const bySk = new Map(existing.map((x) => [x.sk, x]));
    const errors = [];
    const extra = words(st.include);
    const extraEx = words(st.exclude);
    let aiCost = 0;
    let fetched = 0;

    // 1) 나라장터: 지난번 조회 끝 시각부터 지금까지 (처음이면 3일, 최대 6일)
    const to = kstNow();
    const minFrom = new Date(to.getTime() - G2B_MAX_DAYS * 86400_000);
    // kstNow()는 한국 시각을 UTC 자리에 둔 값입니다. g2bUntil도 같은 방식으로 저장합니다.
    let from = meta.g2bUntil ? new Date(meta.g2bUntil) : new Date(to.getTime() - 3 * 86400_000);
    if (!(from >= minFrom)) from = minFrom;
    let candidates = [];
    let g2bOk = false;
    const key = await dataKey();
    if (!key) errors.push({ source: "g2b", code: "data_key_missing" });
    else {
      try {
        const raw = await g2bFetch(key, from, to);
        fetched = raw.length;
        // 같은 공고의 정정(차수)이 여러 번 오면 마지막 차수만
        const latest = new Map();
        for (const x of raw.map(fromG2b).filter(Boolean)) {
          const prev = latest.get(x.id);
          if (!prev || x.ord > prev.ord) latest.set(x.id, x);
        }
        for (const b of latest.values()) {
          const known = bySk.get(`g2b#${b.id}`);
          // 이미 있는 공고: 정정·취소 내용만 갱신 (판단은 다시 하지 않음)
          if (known) {
            if (b.ord !== known.ord || b.cancelled !== known.cancelled) candidates.push({ ...b, _update: known });
            continue;
          }
          if (matchesDev(b.title, b.category, extra, extraEx, { maint: st.maint, method: b.method })) candidates.push(b);
        }
        g2bOk = true;
      } catch (e) {
        if (!(e instanceof BidSourceError)) throw e;
        errors.push({ source: "g2b", code: e.code });
      }
    }

    // 2) Claude 판단(나라장터 새 후보) + 웹 검색(나라장터 밖)을 함께
    const fresh = candidates.filter((b) => !b._update);
    const canAi = await aiLeft();
    const tasks = [];
    if (fresh.length && canAi && st.aiFilter) {
      const batches = [];
      const list = fresh.slice(0, 360);
      for (let i = 0; i < list.length; i += 60) batches.push(list.slice(i, i + 60));
      tasks.push(
        Promise.all(
          batches.map(async (batch) => {
            try {
              const r = await judge(AI_KEY, batch, st.maint);
              aiCost += r.cost;
              batch.forEach((b, i) => {
                const j = r.map.get(i);
                if (!j) return;
                b.dev = j.dev;
                b.field = j.field;
                b.summary = str(j.summary, 120);
              });
            } catch (e) {
              if (e instanceof AiError) {
                aiCost += e.cost || 0;
                errors.push({ source: "ai", code: e.code });
              } else throw e;
            }
          }),
        ),
      );
    }
    let outside = [];
    let webFound = 0;
    // 웹 검색은 비용이 대부분이라 "지금 가져오기"로 직접 돌릴 때만 합니다 (설정에서 매일 자동에도 켤 수 있음).
    const useWeb = st.web && (by !== "schedule" || st.webDaily);
    if (useWeb && canAi) {
      const known = existing.filter((x) => x.source === "web").map((x) => `${x.org} ${x.title}`);
      tasks.push(
        findOutside(AI_KEY, { extra, known })
          .then((r) => {
            aiCost += r.cost;
            outside = r.items;
            webFound = r.items.length;
          })
          .catch((e) => {
            if (e instanceof AiError) {
              aiCost += e.cost || 0;
              errors.push({ source: "web", code: e.code });
            } else throw e;
          }),
      );
    } else if (useWeb && !AI_KEY) errors.push({ source: "web", code: "ai_key_missing" });
    else if (useWeb) errors.push({ source: "web", code: "ai_budget" });
    await Promise.all(tasks);
    if (aiCost) await addAiUsage(aiCost, "bids");

    // 3) 저장
    const at = now();
    const writes = [];
    let added = 0;
    for (const b of candidates) {
      if (b._update) {
        const k = b._update;
        writes.push({ ...k, ord: b.ord, kind: b.kind, cancelled: b.cancelled, deadline: b.deadline || k.deadline, budget: b.budget ?? k.budget, url: b.url || k.url, updatedAt: at });
        continue;
      }
      if (b.dev === false) continue; // AI가 개발 공고가 아니라고 본 것
      added++;
      writes.push({
        pk: "BID",
        sk: `g2b#${b.id}`,
        ...b,
        field: b.field || "기타 개발",
        summary: b.summary || [b.category, b.method].filter(Boolean).join(" · ") || undefined,
        checked: b.dev === true ? "ai" : "keyword",
        status: "new",
        firstSeenAt: at,
        updatedAt: at,
      });
    }
    // 같은 발주처의 같은 공고명(재공고)은 한 건으로: 먼저 있던 것에 새 마감일·링크를 붙입니다.
    const sameKey = (x) => `${x.org}|${String(x.title || "").replace(/\s|\(재공고\)|\[재공고\]|재공고/g, "")}`;
    const seen = new Map(existing.filter((x) => x.source === "g2b").map((x) => [sameKey(x), x]));
    for (let i = 0; i < writes.length; i++) {
      const w = writes[i];
      if (w.source !== "g2b" || w.firstSeenAt !== at || w.updatedAt !== at || bySk.has(w.sk)) continue;
      const k = sameKey(w);
      const prev = seen.get(k);
      if (!prev) {
        seen.set(k, w);
        continue;
      }
      if ((w.deadline || "") > (prev.deadline || "")) Object.assign(prev, { deadline: w.deadline, url: w.url || prev.url, updatedAt: at });
      if (!writes.includes(prev)) writes.push(prev);
      writes.splice(i--, 1);
      added--;
    }
    const today = kstDate();
    for (const x of outside) {
      const url = str(x.url, 500);
      const title = str(x.title, 200);
      if (!url || !/^https?:\/\//.test(url) || !title || /g2b\.go\.kr/.test(url)) continue;
      const deadline = dt(x.deadline);
      if (deadline && deadline.slice(0, 10) < today) continue;
      const id = createHash("sha1").update(url.replace(/#.*$/, "")).digest("hex").slice(0, 16);
      if (bySk.has(`web#${id}`)) continue;
      if (extraEx.some((w) => title.includes(w))) continue;
      added++;
      writes.push({
        pk: "BID",
        sk: `web#${id}`,
        source: "web",
        id,
        title,
        org: str(x.company, 100) || "확인 필요",
        budgetText: str(x.budget, 60) || undefined,
        deadline,
        postedAt: dt(x.postedAt),
        url,
        field: BID_FIELDS.includes(x.field) ? x.field : "기타 개발",
        summary: str(x.summary, 160),
        checked: "web",
        status: "new",
        firstSeenAt: at,
        updatedAt: at,
      });
    }
    // 발주처가 타겟 기업·타겟 DB에 있는 공고 표시 (이름이 같을 때만)
    let matched = 0;
    try {
      const targets = await loadTargets();
      const byKey = new Map(writes.map((w) => [w.sk, w]));
      const all = [...existing.filter((x) => !byKey.has(x.sk)), ...writes];
      for (const b of all) {
        const m = targets.find(b.org) || targets.find(b.noticeOrg);
        const prev = b.match ? JSON.stringify(b.match) : "";
        const next = m ? JSON.stringify(m) : "";
        if (m) matched++;
        if (prev === next) continue;
        b.match = m || undefined;
        if (!byKey.has(b.sk)) {
          byKey.set(b.sk, b);
          writes.push(b);
        }
      }
    } catch (e) {
      console.error("bids match", e?.message);
    }
    await writeAll(writes);

    // 4) 오래된 공고 정리: 마감 뒤 30일, 마감일 모르는 웹 공고는 찾은 뒤 30일. 관심·참여 표시한 것은 남깁니다.
    const cut = new Date(Date.now() + 9 * 3600_000 - KEEP_DAYS * 86400_000).toISOString().slice(0, 10);
    const old = existing.filter((x) => !["star", "review", "applied"].includes(x.status) && (x.deadline ? x.deadline.slice(0, 10) < cut : String(x.firstSeenAt || "").slice(0, 10) < cut));
    await deleteAll(old.map((x) => ({ pk: x.pk, sk: x.sk })));

    const run = {
      at,
      by,
      ms: Date.now() - started,
      fetched,
      candidates: candidates.filter((b) => !b._update).length,
      added,
      updated: candidates.filter((b) => b._update).length,
      removed: old.length + reset,
      webFound,
      matched,
      aiCost: Math.round(aiCost * 10000) / 10000,
      errors,
    };
    const history = [run, ...(meta.history || [])].slice(0, 14);
    await put({ pk: "BIDMETA", sk: "latest", ...run, g2bUntil: g2bOk ? to.toISOString() : meta.g2bUntil, filterVersion: FILTER_VERSION, history });
    console.log("bids", JSON.stringify({ ...run, by: by === "schedule" ? by : "admin" }));
    return run;
  }

  async function list() {
    const [items, meta, st, sigs, sigMeta] = await Promise.all([
      queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "BID" } }),
      get("BIDMETA", "latest"),
      settings(),
      queryAll({ KeyConditionExpression: "pk = :p", ExpressionAttributeValues: { ":p": "SIGNAL" } }),
      get("BIDMETA", "signals"),
    ]);
    return {
      items: items.map(strip),
      meta: meta ? strip(meta) : null,
      settings: st,
      status: BID_STATUS,
      fields: BID_FIELDS,
      signals: sigs.map((x) => ({ ...strip(x), key: x.sk })),
      signalMeta: sigMeta ? strip(sigMeta) : null,
    };
  }

  async function authed(method, seg, body, user) {
    if (method === "GET" && seg.length === 1) return list();
    if (method === "POST" && seg[1] === "run" && seg.length === 2) {
      const run = await collect(user.email);
      return { run, ...(await list()) };
    }
    if (method === "POST" && seg[1] === "signals" && seg.length === 2) {
      const run = await signals(user.email, { companyId: str(body.companyId, 40) });
      return { run, ...(await list()) };
    }
    // PUT /bids/signals/<companyId#hash> { status }
    if (method === "PUT" && seg[1] === "signals" && seg.length === 3) {
      const sk = decodeURIComponent(seg[2]);
      const prev = await get("SIGNAL", sk);
      if (!prev) throw new HttpError(404, "not_found");
      const item = { ...prev, status: ["new", "star", "skip"].includes(body.status) ? body.status : prev.status, updatedAt: now() };
      await put(item);
      return { item: { ...strip(item), key: sk } };
    }
    if (method === "PUT" && seg[1] === "settings" && seg.length === 2) {
      const prev = await settings();
      const item = {
        pk: "SETTINGS",
        sk: "bids",
        web: typeof body.web === "boolean" ? body.web : prev.web,
        aiFilter: typeof body.aiFilter === "boolean" ? body.aiFilter : prev.aiFilter,
        maint: typeof body.maint === "boolean" ? body.maint : prev.maint,
        webDaily: typeof body.webDaily === "boolean" ? body.webDaily : prev.webDaily,
        include: str(body.include, 1000) ?? prev.include,
        exclude: str(body.exclude, 1000) ?? prev.exclude,
        updatedAt: now(),
        by: user.email,
      };
      await put(item);
      return { settings: await settings() };
    }
    // PUT /bids/<source>/<id>  { status, memo }
    if (method === "PUT" && seg.length === 3) {
      const sk = `${seg[1]}#${decodeURIComponent(seg[2])}`;
      const prev = await get("BID", sk);
      if (!prev) throw new HttpError(404, "not_found");
      const item = {
        ...prev,
        status: Object.keys(BID_STATUS).includes(body.status) ? body.status : prev.status,
        memo: typeof body.memo === "string" ? str(body.memo, 2000) : prev.memo,
        updatedAt: now(),
        by: user.email,
      };
      await put(item);
      return { item: strip(item) };
    }
    if (method === "DELETE" && seg.length === 3) {
      const sk = `${seg[1]}#${decodeURIComponent(seg[2])}`;
      await db.send(new DeleteCommand({ TableName: TABLE, Key: { pk: "BID", sk } }));
      return { ok: true };
    }
    throw new HttpError(404, "not_found");
  }

  return { authed, collect, signals, companySignals: async (id) => (await queryAll({ KeyConditionExpression: "pk = :p AND begins_with(sk, :c)", ExpressionAttributeValues: { ":p": "SIGNAL", ":c": `${id}#` } })).map((x) => ({ ...strip(x), key: x.sk })) };
}
