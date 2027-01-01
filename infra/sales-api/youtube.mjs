// 유튜브 매일 발행: @dotmateai 채널에 하루 쇼츠 1편 + 홍보 영상 1편
//
// 매일 09:00(한국 시간) 자동:
//  1) 오늘 주제를 고릅니다. 관리자가 적어 둔 "주제 창고" → 포트폴리오 사례 → 자주 받는 질문 → 방송 주제 순으로 돌리고, 최근 30일에 쓴 소재는 건너뜁니다.
//  2) Claude가 그 소재의 사실만으로 쇼츠·홍보 영상 대본(장면별 내레이션·화면 문구·화면 녹화·이미지)과 제목·설명·태그를 씁니다.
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
const SCRIPT_MODEL = { id: "claude-sonnet-5-5", price: [2, 10] }; // 대본은 말맛이 중요해 Sonnet (하루 2회: 쓰기와 말 다듬기, 두 편 합쳐 약 100~200원)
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

// 닷메이트가 만든 MVP를 실제로 누르는 화면 녹화 (infra/video/tools/record-demos.cjs → 영상 Lambda assets/demo/<id>.mp4)
export const DEMOS = {
  settle: "온라인 판매 운영: 스마트스토어·쿠팡 주문과 매출을 한 화면에서 보고, 정산 금액이 안 맞는 건을 빨갛게 찾아 줌",
  quote: "가공 공장 견적: 고객이 도면을 올리고 가공 방법을 고르면 견적 요청이 접수됨",
  floor: "가공 공장 현장판: 장비마다 지금 무엇을 얼마나 깎았는지 보이고, 견적 근거까지 이어짐",
  knowhow: "사출 공장 노하우: 숙련자 한 사람만 알던 금형 조건을 기록해 누구나 꺼내 봄",
  counter: "공장 현장 태블릿: 작업자가 큰 버튼으로 양품과 불량을 바로 기록",
  board: "공장 사무실 현황판: 오늘 생산량, 불량률, 납기 위험을 한눈에 봄",
  partner: "협력사 납품: 엑셀과 전화 대신 협력사가 직접 출하를 등록",
  ticket: "공연 예매: 공연을 고르고 상세와 회차를 봄",
  brand: "공예 장인 브랜드 사이트: 만드는 과정을 스크롤로 보여 주는 고급스러운 화면",
  booking: "농촌 체험 예약: 체험을 고르고 날짜별 남은 자리를 봄",
  art: "그림 대여: 작품을 고르고 우리 공간에 걸어 봄",
  language: "식품 공장 기록: 외국인 직원이 자기 언어로 바꿔 온도를 기록",
  inspect: "설비 점검 앱(휴대폰): 오늘 점검할 설비와 고장 이력을 봄",
  order: "식자재 주문 앱(휴대폰): 식당 사장님이 자주 사는 품목을 눌러 담음",
  repair: "AS 접수 앱(휴대폰): 고장 증상을 눌러 고르고 방문 시간을 정함",
  campus: "대학 비교과 앱(휴대폰): 출석 QR을 열어 마일리지를 쌓음",
  defect: "불량 등록(휴대폰): 현장에서 불량 유형을 눌러 바로 등록",
};
const DEMO_IDS = Object.keys(DEMOS);
const TYPES = ["say", "demo", "image", "big", "list", "compare", "chat"];
const MOODS = ["tense", "curious", "calm", "warm", "bright", "drive"]; // 배경 음악 분위기(infra/video assets/music)
const SCENE = obj({ type: { type: "string", enum: TYPES }, say: s, cap: s, items: arr(s), demo: { type: "string", enum: ["", ...DEMO_IDS] }, image: int, mood: { type: "string", enum: MOODS } });
const VIDEO = obj({ claim: s, flow: s, title: s, hook: s, thumb: s, scenes: arr(SCENE), description: s, tags: arr(s) });
const SCRIPT_SCHEMA = obj({ topic: s, shorts: VIDEO, promo: VIDEO, facts: arr(s) });
const ONE_SCHEMA = obj({ video: VIDEO });
const LINES = arr(obj({ n: int, say: s, cap: s, items: arr(s) }));

const RULES = `${BRAND}

당신은 닷메이트 유튜브 채널(@dotmateai)의 작가입니다. 닷메이트 기획자가 카메라 앞에서 아는 사장님 한 분에게 이야기하듯 씁니다.

[말]
- 영상 전체를 한 번에 읽어 녹음합니다. say를 모두 이어 붙였을 때 한 사람이 쭉 이야기하는 글이어야 합니다. 앞 문장을 받아 다음 문장이 나오게 쓰세요.
- 한 영상은 이야기 하나, 주장 하나입니다. 상황 → 왜 그런지 → 그래서 어떻게 → 마무리로 흐르게 하고, 중간에 다른 이야기를 끼우지 마세요.
- 쓰기 전에 claim에 이 영상이 시청자에게 남길 말 한 문장을, flow에 그 말까지 가는 길을 "A라서 → B이고 → 그래서 C" 꼴로 적으세요. 장면은 flow 순서대로만 씁니다. claim과 상관없는 장면은 소재에 있어도 버리세요.
- 소재에 이야기가 여러 개면 시청자(회사 일을 바꾸거나 개발을 맡기려는 사장님)에게 가장 쓸모 있는 하나만 고르세요. 뉴스나 남의 영상, 개발자 취업 이야기는 길어야 한 문장만 빌려 오고, 곧바로 "사장님 회사에서는"으로 옮겨 가세요.
- demo 장면 바로 앞 문장은 그 화면이 왜 나오는지 알게 해야 합니다. 앞에서 "전화로 받은 주문은 꼭 하나씩 빠져요"라고 했으면, 주문 화면에서 "그래서 이렇게 눌러 담게 만들어 봤어요"로 이어집니다. demo 둘이 나오면 둘 다 같은 주장을 뒷받침해야 합니다.
- 처음부터 구체적인 장면으로 시작하세요. 누가, 어디서, 무엇을 하다 막혔는지 그림이 그려져야 합니다.
- 평소 입으로 하는 말만 쓰세요. 소리 내어 읽었을 때 어색하면 고칩니다. 주로 "~요", 가끔 "~습니다". 주어와 서술어가 맞고, 조사를 빼먹지 않습니다.
- 한 문장에 내용 하나. 15~40자. 단어만 던지는 토막 문장("견적. 제각각입니다.")을 연달아 쓰지 마세요.
- 아래 같은 말은 쓰지 마세요: 솔루션, 니즈, 프로세스, 최적화, 효율화, 극대화, 혁신, 인사이트, 여정, 핵심 가치, "~의 본질은", "단순한 A가 아니라 B입니다", "~해 보시는 건 어떨까요", "여러분", "놀랍게도", "바로 이것".
- 나쁜 예: "견적 차이의 본질은 요구사항의 불명확성에 있습니다." → 좋은 예: "같은 걸 부탁했는데 금액이 이렇게 달라요. 서로 다른 걸 상상했기 때문이에요."
- 나쁜 예: "체계적인 분석 프로세스로 리스크를 최소화합니다." → 좋은 예: "먼저 눌러 보면, 빠진 게 계약 전에 보여요."
- 나쁜 예: "고객이 도면을 올리고 가공 방법을 고르면 견적 요청이 접수되는 화면을 먼저 만들어 봤어요." (꾸미는 말이 길어 숨이 참) → 좋은 예: "이건 저희가 만들어 본 공장 화면이에요. 도면 올리고 방법만 고르면, 견적 요청이 바로 들어와요."
- 위의 예시 문장은 말투 참고용입니다. 그대로 베껴 쓰지 마세요.
- 숫자와 영어는 읽는 대로 자연스럽게 들리는 것만 씁니다.

[화면]
type은 장면 종류입니다. 같은 종류를 연달아 쓰지 마세요.
  demo: 닷메이트가 만든 MVP를 실제로 누르는 화면 녹화. demo에 녹화 이름을 적습니다. 영상의 주인공이니 쇼츠 2번, 홍보 영상 3번 꼭 넣고, 한 영상 안에서 같은 녹화를 두 번 쓰지 마세요. 이때 say는 그 화면에 보이는 일을 말해야 합니다("식당 사장님이 늘 사는 걸 이렇게 눌러 담아요"). 화면과 상관없는 말을 얹지 마세요. 한 장면 4~7초 분량(30~55자).
  say: 말하는 글자. say의 낱말이 목소리에 맞춰 크게 나타남. 첫 장면과 마지막 장면은 say로. 한 편에 2~3번.
  image: 소재에 딸린 사진. 그 사례를 말할 때만.
  big: 화면 가득 큰 글자. 가장 중요한 한 문장에만, 한 편에 1번까지.
  compare: 둘 비교. items에 정확히 2개(앞이 흔한 방식, 뒤가 닷메이트 방식, 각 10자 이내), say에서 두 낱말을 그 순서로 말함. 한 편에 1번까지.
  chat: 고객과 외주사의 대화 말풍선("예시 대화"라고 표시됨). items 2~4개(각 20자 이내), 첫째·셋째는 고객, 둘째·넷째는 외주사. 묻고 답하는 말이 실제로 이어져야 합니다. say는 그 대화를 설명합니다. 한 편에 1번까지.
  list: 항목 2~4개가 말에 맞춰 쌓임. items에 말하는 순서대로 짧게(12자 이내), 각 항목의 첫 낱말은 say에 나오는 낱말과 같게. say 안에서 항목을 모두 차례로 말합니다.
- cap은 화면에 크게 뜨는 문구(demo는 12자 이내, 나머지 16자 이내, 마침표 없이). 그 자체로 뜻이 통하는 말로 쓰고 say를 그대로 옮기지 마세요. 단, say 장면의 cap은 화면에 뜨지 않고 빨간색으로 강조할 낱말 1~2개를 say에 나온 그대로 띄어쓰기로 적습니다.
- items는 list·compare·chat이 아니면 빈 배열, demo는 demo 장면이 아니면 빈 문자열, image는 image 장면의 이미지 번호(0부터), 아니면 -1.
- mood는 그 장면에 깔리는 배경 음악입니다: tense 문제·위기, curious 질문·흔한 실수, calm 차분한 설명·절차, warm 사례·공감, bright 해결책·제안·마무리, drive 빠른 전개·비교. 이어지는 장면은 같은 mood를 유지하고, 이야기가 바뀌는 곳에서만 바꿉니다(쇼츠 1번, 홍보 영상 2번까지).

[사실]
- demo 화면은 닷메이트가 업종별로 먼저 만들어 본 MVP입니다. "고객사가 쓰고 있다, 성과가 났다"고 말하지 마세요. "저희가 만들어 본 화면", "이런 식으로 먼저 만들어 보여 드려요"처럼 말합니다.
- 소재에 없는 사실·숫자·고객 이름·기간을 지어내지 마세요. 모르면 일반적인 절차와 관점으로 말하세요. 직접 겪은 일처럼 꾸미지도 마세요("지난주에 만난 대표님이", "작업자 말을 듣고 만들었어요" 금지, "이런 일이 많아요"는 가능).
- 시청자(중소기업 대표·창업자·기획 담당자)에게 도움이 되는 이야기가 먼저이고, 닷메이트 이야기는 마지막에 짧게.
- 마지막 장면은 행동 유도 한 문장: 계약 전 무료 MVP 점검을 설명란에서 신청할 수 있다는 내용.
- 매일 올라가는 영상이라 시작 방식과 전개를 소재마다 바꾸세요.

쇼츠(세로, 35~45초): 장면 6~7개, say 합계 230~300자. 첫 문장은 2초 안에 "내 얘기네" 싶게. title은 40자 이내 + 끝에 " #shorts". hook은 제목 문구(14자 이내). thumb은 빈 문자열이어도 됩니다.
홍보 영상(가로, 70~100초): 장면 9~11개, say 합계 480~650자. title은 50자 이내. hook은 20자 이내. thumb은 썸네일 큰 글씨(2줄, 줄당 7자 안팎, 줄바꿈은 \\n).
두 영상은 같은 소재를 다른 각도로 다룹니다. 쇼츠를 늘려 홍보 영상을 만들지 마세요.
description: 3~5문장 요약(링크는 넣지 마세요, 시스템이 붙입니다). tags: 한국어 태그 6~10개(# 없이).
facts: 대본에 쓴 사실의 출처를 "소재의 어느 부분" 형태로 짧게.`;

// 두 번째 손질: 쓴 사람이 아닌 편집자 눈으로 소리 내어 읽어 보고 말만 고칩니다(장면 구성은 그대로).
const EDITOR = `당신은 유튜브 대본을 소리 내어 읽어 보며 고치는 20년 차 한국어 방송 편집자입니다. 말하는 사람은 중소기업 사장님에게 이야기하는 개발 회사 기획자입니다.
주어진 장면의 say를 처음부터 끝까지 이어 읽고, 아래에 걸리는 곳을 고치세요. 괜찮은 문장은 그대로 두세요.
1. 앞뒤가 안 이어짐: 앞 문장을 받지 않고 갑자기 나온 말, 이음말이 뜻과 안 맞는 곳
2. 뜻이 흐림: 무엇을 말하는지 한 번에 안 잡히는 말, 주어가 없거나 서술어와 안 맞는 말, 추상적인 명사를 늘어놓은 말
3. 입말이 아님: "~하는 ~하면 ~되는 화면을"처럼 꾸미는 말이 길게 붙은 문장(둘로 나누기), 번역투(~에 대한, ~를 통해, ~되어지는), 보고서 말투, 광고 말투, 토막 난 문장
4. 같은 말 반복: 같은 낱말이나 같은 문장 끝이 세 번 이상 이어짐
5. 화면과 안 맞음: demo 장면의 say는 화면 설명에 있는 일을 말해야 함. chat의 items는 묻고 답하는 말이 이어져야 함. list와 compare의 items 첫 낱말은 say에 그 순서로 나와야 함
지킬 것: 뜻과 사실을 새로 더하지 않기, 길이는 원래의 90~110%, 장면 수와 번호(n) 그대로, cap 길이 늘리지 않기, items 개수 그대로, type이 say인 장면의 cap은 고친 say에 실제로 나오는 낱말 1~2개.
모든 장면을 n 순서대로 빠짐없이 돌려주세요.`;

const noAngle = (v, n) => String(v || "").replace(/[<>]/g, "").trim().slice(0, n);
function sceneClean(x, images) {
  const say = String(x?.say || "").trim().slice(0, 240);
  if (!say) return null;
  const i = Number.isInteger(x?.image) ? x.image : Number(x?.image);
  const demo = x?.type === "demo" && DEMO_IDS.includes(x?.demo) ? x.demo : "";
  return {
    type: x?.type === "demo" && !demo ? "big" : TYPES.includes(x?.type) ? x.type : "say",
    demo,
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
  // 말 다듬기: 실패하거나 장면 수가 어긋나면 원래 대본을 그대로 씁니다
  async function polish(videos) {
    const list = Object.entries(videos).filter(([, v]) => v?.scenes?.length);
    const input = list
      .map(([k, v]) => `[${k}] 제목: ${v.title}\n${JSON.stringify(v.scenes.map((x, n) => ({ n, type: x.type, say: x.say, cap: x.cap, items: x.items, ...(x.type === "demo" ? { 화면: DEMOS[x.demo] } : {}) })))}`)
      .join("\n\n");
    try {
      const { out, cost } = await claude(EDITOR, input, obj(Object.fromEntries(list.map(([k]) => [k, LINES]))));
      for (const [k, v] of list) {
        const fixed = out[k] || [];
        if (fixed.length !== v.scenes.length || fixed.some((x, n) => x.n !== n || !x.say?.trim())) {
          console.error("polish mismatch", k, fixed.length, v.scenes.length);
          continue;
        }
        v.scenes = v.scenes.map((x, n) => ({ ...x, say: fixed[n].say, cap: fixed[n].cap, items: fixed[n].items.length === x.items.length ? fixed[n].items : x.items }));
      }
      return cost;
    } catch (e) {
      console.error("polish", e.code || e.message);
      return 0;
    }
  }
  function topicInput(topic, recentTitles, instruction) {
    return [
      `오늘 소재: ${topic.title}`,
      `소재 내용:\n${topic.facts.map((f) => `- ${f}`).join("\n")}`,
      `쓸 수 있는 MVP 화면 녹화(demo 이름: 보이는 것). 이야기에 가장 가까운 것을 고르세요:\n${DEMO_IDS.map((k) => `${k}: ${DEMOS[k]}`).join("\n")}`,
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
  async function make({ date = todayKst(), topic: forced = "", keep = null, dry = false, kinds, by = "schedule", instruction = "" } = {}) {
    const st = await settings();
    kinds = (kinds || st.kinds).filter((k) => KINDS.includes(k));
    if (!kinds.length) throw new HttpError(400, "bad_kind");
    if (!st.elevenKey) throw new HttpError(400, "voice_missing"); // 대본 비용이 나가기 전에 확인
    await aiLeft();
    const items = await recent();
    const since = ymd(new Date(Date.now() - 30 * 86400_000));
    const recentRefs = new Set(items.filter((x) => x.sk >= since).map((x) => x.topic?.ref).filter(Boolean));
    const recentTitles = [...new Set(items.map((x) => x.script?.title).filter(Boolean))];
    const topic = keep || (await withFillerImages(await pickTopic(st, recentRefs, str(forced, 200))));
    const { out, cost: writeCost } = await claude(RULES, topicInput(topic, recentTitles, instruction), SCRIPT_SCHEMA);
    const cost = writeCost + (await polish(Object.fromEntries(kinds.map((k) => [k, out[k]]))));
    if (dry) return kinds.map((k) => ({ kind: k, cost, ...out[k] })); // 대본만 보기: 저장·음성 비용 없음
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
    const { out, cost: writeCost } = await claude(RULES, input, ONE_SCHEMA);
    const cost = writeCost + (await polish({ video: out.video }));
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
      demos: DEMOS,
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

  // 오늘 영상을 같은 소재로 다시 쓰고 다시 만들기 (운영 점검용: Lambda를 {"job":"youtube","remake":true}로 직접 부를 때만)
  async function remake({ date = todayKst(), dry = false, topic = "" } = {}) {
    const have = (await Promise.all(KINDS.map((k) => get("YTV", itemKey(date, k))))).filter((x) => x && !x.youtube?.id);
    if (!have.length) return { skipped: "nothing_to_remake" };
    const t = have[0].topic;
    const made = await make({ date, dry, topic, kinds: have.map((x) => x.kind), by: "remake", keep: topic ? null : { source: t.source, ref: t.ref, title: t.title, facts: t.material || t.facts || [], images: have[0].images || [] } });
    if (dry) return { made };
    return { made: made.map((x) => ({ sk: x.sk, status: x.status, aiCost: x.aiCost, topic: x.topic.title, script: x.script })) };
  }

  return { authed, scheduled, remake, refreshStats };
}
