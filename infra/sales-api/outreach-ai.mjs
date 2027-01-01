// 홍보 대상(아웃바운드 발굴)용 Claude 호출: 묶음 추천, 모이는 곳 찾기(웹 검색), 제안 메일 초안, 메인 화면 시안.
// 사실은 출처가 있는 것만, 연락처는 회사·채널이 업무용으로 공개한 것만 다룹니다.
import Anthropic from "@anthropic-ai/sdk";
import { AiError, costUsd, currentModel, fallbackOpts } from "./ai-score.mjs";

const SEARCH_USD = 0.01; // 웹 검색 1회 ($10 / 1,000회)

export const DOTMATE = `닷메이트는 2017년부터 웹·앱·쇼핑몰·사내 시스템을 만들어 온 개발 회사입니다. 중소기업과 개인 사업자의 쇼핑몰·ERP·앱·홈페이지를 만들고, AI를 써서 빠르게 만듭니다.
대표 사례: K-뷰티 자사몰을 쇼피파이에서 자체 몰로 옮겨 내부 운영 업무 90% 이상 감소, 농산물 경매 플랫폼 2개월 출시, 멈춰 있던 MBC 14F 플랫폼을 이어받아 완성하고 2년 6개월 운영(운영은 종료), 대표가 AI로 직접 만든 소셜 앱 '생각'(웹·iOS·안드로이드)을 개발 5일·출시 2일 만에 출시.
첫 제안은 24시간 MVP입니다. 요구사항을 받아 범위를 함께 정하고, 24시간 안에(주말·공휴일 제외) 핵심 화면과 핵심 기능이 동작하는 MVP를 먼저 보여 드립니다. 고객이 직접 써 본 뒤 계약을 정하고, 계약하지 않아도 비용은 없습니다(회사당 1회). 핵심 메시지: "먼저 보고, 그다음에 정하세요." 빨리 만드는 곳은 많지만, 닷메이트는 MVP를 만든 같은 팀이 본 개발·운영까지 끝까지 맡습니다.
어조: 고객을 깎아내리지 않고, 과장·지어낸 수치 없이 우리 사례로 증명합니다.`;

export const SOURCE_KINDS = {
  youtube: "유튜브",
  naver_place: "지역 업체(네이버·지도)",
  voucher: "정부지원사업 선정 기업",
  jobs: "개발자 채용 중인 기업",
  store: "스마트스토어·와디즈 셀러",
  web: "웹 검색",
  hira: "병의원 명단(심평원)",
  kakao: "카카오맵 지역 검색",
  list: "명단 파일·공고",
};

const s = { type: "string" };
const n = { type: "integer" };
const arr = (items) => ({ type: "array", items });
const obj = (props) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });

let client = null;
const anthropic = (apiKey) => {
  if (!apiKey) throw new AiError("ai_key_missing");
  client ??= new Anthropic({ apiKey, timeout: 85_000, maxRetries: 0 });
  return client;
};

function mapError(e, cost) {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return new AiError("ai_key_invalid");
  if (e instanceof Anthropic.RateLimitError) return Object.assign(new AiError("ai_rate_limited"), { cost });
  if (e instanceof Anthropic.APIConnectionError) return Object.assign(new AiError("ai_unreachable"), { cost });
  if (e instanceof Anthropic.APIError) {
    console.error("anthropic", e.status, e.message?.slice(0, 300));
    return Object.assign(new AiError(e.status === 400 && /credit|billing/i.test(e.message || "") ? "ai_billing" : "ai_error"), { cost });
  }
  return e;
}

// JSON 스키마로 답을 받습니다. 웹 도구를 쓰면 pause_turn을 이어 받고, 마지막 도구 뒤의 글을 JSON으로 읽습니다.
export async function ask({ apiKey, system, input, schema, tools = [], maxTokens = 4000, timeout = 70_000, budgetMs = 45_000 }) {
  const c = anthropic(apiKey);
  const messages = [{ role: "user", content: input }];
  const acc = [];
  const started = Date.now();
  let cost = 0;
  let searches = 0;
  let res;
  try {
    for (let turn = 0; turn < 4; turn++) {
      res = await c.messages.create({
        model: currentModel(),
        max_tokens: maxTokens,
        output_config: { effort: "low", format: { type: "json_schema", schema } },
        ...(tools.length ? { tools } : {}),
        system,
        messages,
      }, { timeout });
      const sr = res.usage?.server_tool_use?.web_search_requests || 0;
      searches += sr;
      cost += costUsd(res.usage) + sr * SEARCH_USD;
      acc.push(...res.content);
      if (res.stop_reason !== "pause_turn" || Date.now() - started > budgetMs) break;
      messages.splice(1, messages.length - 1, { role: "assistant", content: [...acc] });
    }
  } catch (e) {
    throw mapError(e, cost);
  }
  if (res.stop_reason === "refusal") throw Object.assign(new AiError("ai_refused"), { cost });
  const lastTool = acc.findLastIndex((b) => b.type !== "text");
  const text = acc
    .slice(lastTool + 1)
    .map((b) => b.text || "")
    .join("");
  try {
    return { out: JSON.parse(text), cost, model: res.model, searches };
  } catch {
    console.error("anthropic bad json", res.stop_reason);
    throw Object.assign(new AiError("ai_error"), { cost });
  }
}

export const webSearch = (max) => ({ type: "web_search_20260209", name: "web_search", max_uses: max, user_location: { type: "approximate", country: "KR" } });
const webFetch = (max) => ({ type: "web_fetch_20260209", name: "web_fetch", max_uses: max });

// ---------- 1. 묶음 추천 ----------

export async function suggestGroups({ apiKey, hint, existing, industries, landings = [] }) {
  const schema = obj({
    groups: arr(
      obj({
        name: s, // 예: "상담 예약이 많은 강남 성형외과"
        industry: { type: "string", enum: industries },
        tags: arr(s),
        audience: s, // 누가 결정하는지
        description: s, // 이 묶음의 상황 두세 문장
        whyFit: s, // 닷메이트가 맞는 이유
        pitch: s, // 제안 포인트 (무엇을 만들어 줄지)
        keywords: arr(s), // 찾는 말 (유튜브·웹 검색어)
        sources: arr({ type: "string", enum: Object.keys(SOURCE_KINDS) }),
        landing: { type: "string", enum: ["", ...landings] }, // 맞는 업종별 안내 페이지
      }),
    ),
  });
  const system = `${DOTMATE}

당신은 닷메이트의 영업 전략가입니다. 닷메이트가 먼저 연락할 "홍보 대상 묶음"을 제안하세요.
좋은 묶음의 조건:
- 결정권자가 대표·원장·채널 운영자 본인이라 담당자를 찾을 필요가 적은 곳 (병원, 약국, 성형외과, 학원, 중대형 유튜버, 온라인 셀러 등)
- 예약·상담 접수, 주문·재고, 회원·강의, 굿즈 쇼핑몰처럼 개발 수요가 분명한 곳
- 업무용 연락처(채널 정보란의 비즈니스 메일, 홈페이지 문의 창구, 대표번호)를 공개하는 곳
각 묶음마다 keywords에는 유튜브·웹에서 그 사람들을 찾을 검색어 4~6개, sources에는 찾기 좋은 곳 2~3개를 고르세요.
- youtube: 유튜브 채널, naver_place: 지역 업체(네이버·지도), voucher: 정부지원사업(비대면·수출·디지털 전환 바우처) 선정 기업, jobs: 개발자를 뽑는 중소기업, store: 스마트스토어·와디즈 셀러, web: 일반 웹 검색
landing에는 홈페이지 업종별 안내 페이지 중 맞는 것(${landings.join(", ")}), 없으면 빈 문자열.
이미 있는 묶음과 겹치지 않게 6개를 만드세요. 이름은 구체적으로(지역·규모·상황), 문장은 짧게.`;
  const input = `${hint ? `요청: ${hint}\n` : ""}이미 있는 묶음: ${existing.length ? existing.join(", ") : "없음"}`;
  const r = await ask({ apiKey, system, input, schema, maxTokens: 6000 });
  return { groups: Array.isArray(r.out.groups) ? r.out.groups.slice(0, 8) : [], cost: r.cost, model: r.model };
}

// ---------- 2. 모이는 곳 찾기 (웹 검색) ----------

const FIND_HOW = {
  youtube: "유튜브에서 이 묶음에 해당하는 한국 채널(구독자 1천 명 이상)을 찾으세요. url은 채널 주소(youtube.com/@... 또는 /channel/...). 채널 정보란이나 영상 설명에 공개된 비즈니스 메일이 보이면 email에 적으세요.",
  naver_place: "네이버 지도·플레이스, 지역 검색에서 이 묶음에 해당하는 업체를 찾으세요. 지도 화면은 검색 결과에 잘 잡히지 않으니 '지역+업종' 검색, 업종 디렉터리(병원은 모두닥·굿닥·강남언니 등), 지역 협회·상가 명단처럼 여러 곳이 한 번에 나오는 목록형 페이지에서 모으세요. 홈페이지가 없거나 낡은 곳, 예약을 전화로만 받는 곳을 우선하고 evidence에 그 사실을 쓰세요.",
  voucher: "중소벤처기업부·창업진흥원·정보통신산업진흥원 등의 비대면 바우처, 수출바우처, 디지털 전환·스마트 상점 지원사업 선정 결과 공고에서 이 묶음에 해당하는 기업을 찾으세요. 오늘 기준 최근 2년 안의 선정 공고만 쓰세요. evidence에 어떤 사업에 선정됐는지와 공고 연도를 쓰세요.",
  jobs: "사람인·원티드·잡코리아 등에서 웹·앱 개발자나 쇼핑몰 운영 개발자를 뽑고 있는 이 묶음의 중소기업을 찾으세요. 오늘 기준 최근 3개월 안에 올라왔고 아직 마감되지 않은 공고만 쓰세요. 마감이 지났거나 날짜를 확인할 수 없는 공고는 빼세요. evidence에 공고 제목과 게시일·마감일을 쓰세요. 연락처는 회사 대표 연락처만.",
  store: "네이버 스마트스토어(브랜드스토어), 와디즈 펀딩에서 이 묶음에 해당하는 셀러·브랜드를 찾으세요. 리뷰·펀딩 금액이 늘어 자사몰이나 주문 관리가 필요해 보이는 곳을 우선하고 evidence에 근거를 쓰세요.",
  web: "웹 검색으로 이 묶음에 해당하는 사업체를 찾으세요.",
};

export async function findPlaces({ apiKey, group, kind, query, known }) {
  const schema = obj({
    places: arr(
      obj({
        name: s,
        url: s, // 채널·플레이스·공고 등 찾은 곳 주소
        website: s, // 공식 홈페이지 (없으면 "")
        email: s, // 공개된 업무용 메일 (없으면 "")
        phone: s, // 대표번호 (없으면 "")
        contactForm: s, // 문의 폼 주소 (없으면 "")
        subscribers: n, // 유튜브 구독자 수, 모르면 0
        evidence: s, // 제안 근거 한 줄
        source: s, // 연락처·근거를 확인한 출처 주소
      }),
    ),
    notes: s,
  });
  const system = `${DOTMATE}

당신은 닷메이트의 영업 리서처입니다. 주어진 홍보 대상 묶음에 해당하는 연락 후보를 웹 검색으로 찾으세요.
${FIND_HOW[kind] || FIND_HOW.web}

원칙:
- 실제로 검색 결과에서 확인한 곳만 적으세요. 이름이나 주소, 연락처를 지어내지 마세요.
- 연락처는 사업체·채널이 업무용으로 공개한 것만: 비즈니스 메일, 대표번호, 문의 폼. 개인 휴대폰·개인 메일·집 주소는 찾더라도 적지 마세요. 없으면 빈 문자열.
- 이미 알고 있는 후보 목록에 있는 곳은 빼세요.
- 10~15곳, 검색은 10회 이내. 한 번 검색에 여러 곳이 나오는 목록형 결과(순위, 디렉터리, 명단, 기사 속 사례 모음)를 우선하고, 한 곳을 확인하려고 검색을 여러 번 쓰지 마세요.
- 묶음 이름의 세부 조건(개원·창업 n년, 매출, 직원 수, 구독자 범위 등)은 검색 결과에서 바로 확인되지 않으면 그 곳을 빼지 말고 evidence 끝에 "(개원 연도 확인 필요)"처럼 적으세요. 분명히 어긋나는 곳만 빼세요.
- 업종 자체가 맞지 않는 곳, 폐업한 곳, 대기업·프랜차이즈 본사는 빼세요.
- evidence는 한 문장(80자 이내). notes는 두 문장 이내로, 관리자가 다음에 할 일만 쓰세요.`;
  const input = [
    `오늘 날짜: ${new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)}`,
    `묶음: ${group.name}`,
    group.description && `상황: ${group.description}`,
    group.pitch && `제안 포인트: ${group.pitch}`,
    `검색어: ${query || (group.keywords || []).join(", ")}`,
    known.length ? `이미 알고 있는 후보: ${known.slice(0, 80).join(", ")}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const r = await ask({ apiKey, system, input, schema, tools: [webSearch(10)], maxTokens: 10000, budgetMs: 75_000 });
  return { places: Array.isArray(r.out.places) ? r.out.places.slice(0, 15) : [], notes: String(r.out.notes || "").slice(0, 300), cost: r.cost, model: r.model, searches: r.searches };
}

// ---------- 2-1. 명단 문서(공고 PDF·붙여 넣은 글)에서 기업 뽑기 ----------

export async function extractCompanies({ apiKey, group, text, pdf, hint }) {
  const schema = obj({
    places: arr(obj({ name: s, website: s, phone: s, email: s, address: s, evidence: s })),
    title: s,
    notes: s,
  });
  const system = `당신은 닷메이트의 영업 리서처입니다. 주어진 문서(정부지원사업 선정 결과 공고, 박람회 참가사 명단, 협회 회원사 목록 등)에서 기업·기관 이름을 빠짐없이 뽑으세요.
규칙:
- 문서에 실제로 적힌 곳만. 이름을 고치거나 지어내지 마세요. "(주)", "주식회사"는 빼고 적으세요.
- 연락처(홈페이지, 대표번호, 업무용 메일)와 주소는 문서에 적혀 있을 때만. 개인 휴대폰·개인 메일은 적지 마세요. 없으면 빈 문자열.
- evidence에는 이 문서에서 그 곳이 무엇으로 나왔는지 한 줄(예: "2025 비대면 서비스 바우처 수요기업 선정", "2025 코스메틱 박람회 참가"). 분야·지역이 적혀 있으면 함께.
- 관리자가 준 조건이 있으면 그 조건에 맞는 곳만 고르세요.
- 최대 300곳. title은 문서 제목, notes는 한 문장.`;
  const head = [`묶음: ${group.name}`, group.description && `상황: ${group.description}`, hint && `관리자 조건: ${hint}`].filter(Boolean).join("\n");
  const input = pdf
    ? [
        { type: "document", source: { type: "base64", media_type: "application/pdf", data: pdf } },
        { type: "text", text: head },
      ]
    : `${head}\n\n## 문서\n${String(text || "").slice(0, 60_000)}`;
  const r = await ask({ apiKey, system, input, schema, maxTokens: 16000, timeout: 120_000, budgetMs: 120_000 });
  return {
    places: Array.isArray(r.out.places) ? r.out.places.filter((x) => x && x.name).slice(0, 300) : [],
    title: String(r.out.title || "").slice(0, 120),
    notes: String(r.out.notes || "").slice(0, 300),
    cost: r.cost,
    model: r.model,
  };
}

// ---------- 3. 제안 메일 초안 ----------

// 제안서 블록을 메일 초안 입력용 글로 줄입니다.
function proposalText(b = {}) {
  const rows = (v, f) => (Array.isArray(v) ? v.slice(0, 5).map(f).filter(Boolean).join("\n") : "");
  return [
    b.cover?.title && `제목: ${b.cover.title}${b.cover.subtitle ? ` / ${b.cover.subtitle}` : ""}`,
    rows(b.situation, (x) => `- 현황: ${x}`),
    rows(b.problems, (x) => `- 문제: ${x.problem} → 해법: ${x.solution}`),
    rows(b.areas, (x) => `- 적용 영역: ${x.title}: ${x.body}`),
    rows(b.roi?.items, (x) => `- 기대 효과: ${x.label} ${x.value}`),
    rows(b.plan, (x) => `- 단계: ${x.phase} (${x.period}) ${x.body}`),
    rows(b.nextStep, (x) => `- 다음 단계: ${x}`),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 3000);
}

export async function draftMail({ apiKey, group, place, links, read }) {
  const schema = obj({ subject: s, body: s, observation: s });
  const system = `${DOTMATE}

당신은 닷메이트 대표 이름으로 나갈 첫 제안 메일을 씁니다. 받는 사람은 ${SOURCE_KINDS[place.kind] || "사업체"}입니다.
규칙:
- 첫 문장은 상대의 구체적인 상황 하나를 짚습니다(채널 주제, 사이트의 예약 단계, 상담 창구, 쇼핑몰 구조 등). 확인한 사실만 쓰고, 모르면 일반론 대신 질문으로 바꾸세요. observation에는 그 근거를 한 줄로 적으세요.
- 그 상황에 맞는 닷메이트의 제안 한 가지와 비슷한 사례 하나를 짧게.
- 부탁은 하나: 만들고 싶은 것(요구사항)을 보내 주시면 24시간 안에 MVP로 먼저 보여 드린다는 제안, 또는 회신. "AX", "AI 전환" 같은 말은 쓰지 마세요. AI는 빠르게 만드는 이유로만 짧게 언급하세요. 함께 보낼 링크가 있으면 본문에서 "아래 링크"라고 자연스럽게 언급만 하세요(주소는 시스템이 붙입니다).
- "맞춤 제안서" 내용이 주어지면 메일은 그 제안서의 요약이어야 합니다. 제안하는 시스템·범위·단계·사례를 제안서와 똑같이 쓰고, 제안서에 없는 다른 제안이나 사례를 새로 꺼내지 마세요. 핵심 한두 가지만 짚고 "자세한 내용은 아래 맞춤 제안서"로 넘기세요. 이때 묶음 제안 포인트보다 제안서가 우선입니다.
- 존댓말, 짧은 문장, 본문 8~12줄. 이모지·느낌표·과장 금지. 가격 약속 금지.
- 제목은 25자 이내, "(광고)"는 넣지 마세요(시스템이 붙입니다). 맺음말 서명과 회사 정보, 수신거부 안내도 쓰지 마세요(시스템이 붙입니다). 본문은 "안녕하세요, {상대 이름} 님."으로 시작하고 "닷메이트 대표 이은정 드림"으로 끝내세요.`;
  const input = [
    `받는 곳: ${place.name} (${SOURCE_KINDS[place.kind] || place.kind})`,
    place.url && `주소: ${place.url}`,
    place.website && `홈페이지: ${place.website}`,
    place.subscribers ? `구독자: ${place.subscribers.toLocaleString("ko-KR")}명` : null,
    place.desc && `소개: ${String(place.desc).slice(0, 800)}`,
    place.recent?.length ? `최근 영상: ${place.recent.slice(0, 5).join(" / ")}` : null,
    place.evidence && `찾은 근거: ${place.evidence}`,
    place.note && `메모: ${place.note}`,
    `묶음: ${group.name}`,
    group.pitch && `묶음 제안 포인트: ${group.pitch}`,
    group.whyFit && `닷메이트가 맞는 이유: ${group.whyFit}`,
    links.report && `함께 보낼 것: 이 회사 사이트 무료 점검 리포트 (속도·모바일·검색 점수)`,
    links.report?.summary && `리포트 요약: ${links.report.summary}`,
    links.mock && `함께 보낼 것: 이 회사 이름을 넣어 미리 만든 메인 화면 시안 (24시간 MVP는 이보다 깊게, 실제로 눌러 보는 수준이라고 연결하세요)`,
    links.intro && `함께 보낼 것: 닷메이트 회사소개서 링크`,
    links.proposal && (links.proposal.linked ? `함께 보낼 것: 이 곳을 위한 맞춤 제안서 링크` : `참고: 맞춤 제안서는 아직 링크가 없어 본문에서 링크를 언급하지 마세요`),
    links.proposal && `## 맞춤 제안서 "${links.proposal.title}" (메일은 이 내용을 기준으로)\n${proposalText(links.proposal.blocks)}`,
  ]
    .filter(Boolean)
    .join("\n");
  const r = await ask({ apiKey, system, input, schema, tools: read ? [webFetch(2)] : [], maxTokens: 3000, budgetMs: 35_000 });
  return {
    subject: String(r.out.subject || "").replace(/^\s*\(광고\)\s*/, "").slice(0, 80),
    body: String(r.out.body || "").slice(0, 4000),
    observation: String(r.out.observation || "").slice(0, 300),
    cost: r.cost,
    model: r.model,
  };
}

// ---------- 4. 메인 화면 시안 ----------

export async function makeMock({ apiKey, group, place }) {
  const schema = obj({ title: s, html: s, concept: s });
  const system = `당신은 닷메이트의 웹 디자이너입니다. 받는 회사를 위해 "이렇게 바뀔 수 있다"는 메인 화면 시안 한 장을 HTML로 만듭니다.
규칙:
- <body> 안에 들어갈 HTML 조각과 <style> 하나만. <script>, 외부 이미지·폰트·링크, iframe, form 금지. 이미지는 CSS 그라디언트·도형으로 대신하세요.
- 섹션 4개 이내: 상단 바, 히어로(회사 이름과 핵심 문구, 대표 버튼), 핵심 기능 3가지(예약·상담·주문 등 그 업종에 맞는 AI 기능), 하단 문의.
- 한국어, 글꼴은 system-ui. 폭 1200px 기준이지만 모바일에서도 깨지지 않게. 전체 6,000자 이내로 간결하게.
- 회사 정보는 주어진 것만 쓰고, 가짜 수치·후기·가격을 넣지 마세요. 버튼과 링크는 동작하지 않아도 됩니다(href="#").
- concept에는 이 시안의 의도를 두 문장으로.`;
  const input = [
    `회사: ${place.name}`,
    place.desc && `소개: ${String(place.desc).slice(0, 600)}`,
    place.evidence && `상황: ${place.evidence}`,
    `업종 묶음: ${group.name}`,
    group.pitch && `제안 포인트: ${group.pitch}`,
  ]
    .filter(Boolean)
    .join("\n");
  const r = await ask({ apiKey, system, input, schema, maxTokens: 6000, timeout: 80_000 });
  return { title: String(r.out.title || place.name).slice(0, 100), html: String(r.out.html || ""), concept: String(r.out.concept || "").slice(0, 400), cost: r.cost, model: r.model };
}
