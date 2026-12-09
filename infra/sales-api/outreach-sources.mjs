// 홍보 대상 대량 수집: 공공 명단 API와 카카오 로컬 검색.
// 키는 관리자 화면(홍보 대상 > 보내는 사람·검색 키)에 넣고, 서버 설정(SETTINGS/outreach)에 저장됩니다.

// 건강보험심사평가원 병원정보서비스 (공공데이터포털)
// https://www.data.go.kr/data/15001698/openapi.do
const HIRA_URL = "https://apis.data.go.kr/B551182/hospInfoServicev2/getHospBasisList";

export const SIDO = {
  110000: "서울",
  310000: "경기",
  220000: "인천",
  210000: "부산",
  230000: "대구",
  240000: "광주",
  250000: "대전",
  260000: "울산",
  410000: "세종",
  320000: "강원",
  330000: "충북",
  340000: "충남",
  350000: "전북",
  360000: "전남",
  370000: "경북",
  380000: "경남",
  390000: "제주",
};
export const HOSP_CLASS = { 31: "의원", 21: "병원", 11: "종합병원", 51: "치과의원", 41: "치과병원", 93: "한의원", 92: "한방병원" };
export const HOSP_SUBJECT = {
  14: "피부과",
  "08": "성형외과",
  12: "안과",
  "05": "정형외과",
  10: "산부인과",
  11: "소아청소년과",
  13: "이비인후과",
  15: "비뇨의학과",
  "01": "내과",
  23: "가정의학과",
  "09": "마취통증의학과",
  21: "재활의학과",
};

export class SourceError extends Error {
  constructor(code, status = 502) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

// 공공데이터포털 키는 "일반 인증키(Decoding)"와 "Encoding" 두 가지로 나옵니다. %가 있으면 이미 인코딩된 키입니다.
const serviceKey = (k) => (/%[0-9A-Fa-f]{2}/.test(k) ? k : encodeURIComponent(k));

async function hiraPage(key, params) {
  const qs = new URLSearchParams({ ...params, _type: "json" }).toString();
  let res;
  try {
    res = await fetch(`${HIRA_URL}?serviceKey=${serviceKey(key)}&${qs}`, { signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new SourceError("data_unreachable");
  }
  const text = await res.text();
  // 키 미승인·트래픽 초과 등은 XML 오류로 옵니다.
  if (/SERVICE_KEY_IS_NOT_REGISTERED|SERVICE ACCESS DENIED|NO_OPENAPI_SERVICE/.test(text)) throw new SourceError("data_not_approved");
  if (/SERVICE_KEY|Unauthorized/i.test(text) || res.status === 401 || res.status === 403) throw new SourceError("data_key_invalid");
  if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS/.test(text)) throw new SourceError("data_limit", 429);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    console.error("hira", res.status, text.slice(0, 200));
    throw new SourceError("data_error");
  }
  const body = data?.response?.body || {};
  const raw = body.items?.item;
  return { items: Array.isArray(raw) ? raw : raw ? [raw] : [], total: Number(body.totalCount || 0) };
}

const ymd = (v) => {
  const s = String(v || "");
  return /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : "";
};

// 병의원 명단. area는 주소에 들어가야 하는 말(예: "강남구, 서초구"), minYears는 개원 n년 이상.
export async function findHira({ key, sido, clCd, subject, area, minYears = 0, name = "", max = 100, known }) {
  if (!key) throw new SourceError("data_key_missing", 400);
  const areas = String(area || "")
    .split(/[,\s/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const cutoff = minYears > 0 ? new Date(Date.now() - minYears * 365.25 * 86400_000).toISOString().slice(0, 10) : "";
  const params = { numOfRows: "1000" };
  if (SIDO[sido]) params.sidoCd = String(sido);
  if (HOSP_CLASS[clCd]) params.clCd = String(clCd);
  if (subject && HOSP_SUBJECT[subject]) params.dgsbjtCd = String(subject);
  if (name) params.yadmNm = name;
  const out = [];
  let scanned = 0;
  let total = 0;
  for (let page = 1; page <= 8 && out.length < max; page++) {
    const r = await hiraPage(key, { ...params, pageNo: String(page) });
    total = r.total;
    for (const h of r.items) {
      scanned++;
      const addr = String(h.addr || "");
      const opened = ymd(h.estbDd);
      if (areas.length && !areas.some((a) => addr.includes(a) || String(h.sgguCdNm || "").includes(a))) continue;
      if (cutoff && (!opened || opened > cutoff)) continue;
      if (known(h.yadmNm, h.hospUrl)) continue;
      const years = opened ? Math.floor((Date.now() - Date.parse(opened)) / (365.25 * 86400_000)) : null;
      out.push({
        name: String(h.yadmNm || "").trim(),
        website: h.hospUrl && /^https?:\/\//i.test(h.hospUrl) ? h.hospUrl : h.hospUrl ? `http://${h.hospUrl}` : "",
        phone: String(h.telno || "").trim(),
        address: addr,
        evidence: [h.clCdNm, opened && `개원 ${opened}${years !== null ? ` (${years}년)` : ""}`, h.drTotCnt ? `의사 ${h.drTotCnt}명` : ""].filter(Boolean).join(" · "),
        desc: [h.sidoCdNm, h.sgguCdNm, h.clCdNm, params.dgsbjtCd ? HOSP_SUBJECT[subject] : ""].filter(Boolean).join(" "),
      });
      if (out.length >= max) break;
    }
    if (r.items.length < 1000 || page * 1000 >= total) break;
  }
  return { places: out, scanned, total };
}

// 카카오 로컬: 키워드로 장소 검색. 검색어 하나에 최대 45곳(15곳 × 3쪽)이라 지역을 나눠 여러 번 찾습니다.
// https://developers.kakao.com/docs/latest/ko/local/dev-guide
export const KAKAO_CATEGORY = { HP8: "병원", PM9: "약국", AC5: "학원", FD6: "음식점", CE7: "카페", AD5: "숙박", CT1: "문화시설", AG2: "중개업소" };

async function kakaoPage(key, params) {
  let res;
  try {
    res = await fetch(`https://dapi.kakao.com/v2/local/search/keyword.json?${new URLSearchParams(params)}`, {
      headers: { Authorization: `KakaoAK ${key}` },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new SourceError("kakao_unreachable");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    console.error("kakao", res.status, data?.msg || data?.message);
    throw new SourceError(/disabled|OPEN_MAP_AND_LOCAL/i.test(String(data?.msg || data?.message || "")) ? "kakao_service_off" : "kakao_key_invalid");
  }
  if (res.status === 429) throw new SourceError("kakao_quota", 429);
  if (!res.ok) throw new SourceError("kakao_error");
  return data;
}

export async function findKakao({ key, keyword, regions, category, max = 150, known }) {
  if (!key) throw new SourceError("kakao_key_missing", 400);
  const kw = String(keyword || "").trim();
  if (!kw) throw new SourceError("keywords_required", 400);
  const list = String(regions || "")
    .split(/[,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 25);
  const queries = list.length ? list.map((r) => `${r} ${kw}`) : [kw];
  const seen = new Set();
  const out = [];
  let calls = 0;
  for (const q of queries) {
    for (let page = 1; page <= 3 && out.length < max; page++) {
      const params = { query: q, page: String(page), size: "15" };
      if (KAKAO_CATEGORY[category]) params.category_group_code = category;
      const r = await kakaoPage(key, params);
      calls++;
      for (const d of r.documents || []) {
        if (seen.has(d.id)) continue;
        seen.add(d.id);
        if (known(d.place_name, d.place_url)) continue;
        out.push({
          name: String(d.place_name || "").trim(),
          url: d.place_url || "",
          phone: d.phone || "",
          address: d.road_address_name || d.address_name || "",
          evidence: `카카오맵 "${q}" 검색 · ${String(d.category_name || "").split(" > ").slice(-2).join(" > ")}`,
          desc: d.category_name || "",
        });
        if (out.length >= max) break;
      }
      if (r.meta?.is_end !== false) break;
    }
    if (out.length >= max) break;
  }
  return { places: out, calls, queries: queries.length };
}
