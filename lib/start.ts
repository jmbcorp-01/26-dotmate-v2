// 상담하기(/start) 화면에서 쓰는 선택지. 값은 접수 Lambda(infra/diagnosis-form/index.mjs)의 목록과 같아야 저장됩니다.
export type StartKind = "consult" | "meeting" | "request" | "review";

export const startOptions: { kind: StartKind; no: string; title: string; body: string; time: string }[] = [
  {
    kind: "request",
    no: "01",
    title: "요구사항 보내기 · 24시간 MVP",
    body: "만들고 싶은 것을 알려 주세요. 범위를 함께 정한 뒤 24시간 안에 직접 써 볼 수 있는 MVP를 보여 드립니다. 비용은 보고 나서 정합니다.",
    time: "3분",
  },
  {
    kind: "consult",
    no: "02",
    title: "가볍게 묻기",
    body: "만들 것이 아직 흐릿할 때. 질문 하나만 남겨도 요구사항 정리부터 도와 드립니다.",
    time: "1분",
  },
  {
    kind: "meeting",
    no: "03",
    title: "대표 미팅 요청",
    body: "규모가 크거나 여러 부서가 얽힌 개발이라면 대표가 직접 만나 요구사항을 함께 정의합니다.",
    time: "2분",
  },
  {
    kind: "review",
    no: "04",
    title: "AI 결과물 점검받기",
    body: "사내에서 AI로 만든 앱, 자동화, 코드가 왜 기대만큼 안 되는지 봐 드립니다. 필요하면 MVP로 다시 만들어 보여 드립니다.",
    time: "2분",
  },
];

export const BUDGETS = ["500만 원 미만", "500만~1,000만 원", "1,000만~3,000만 원", "3,000만 원 이상", "아직 모르겠음"];
export const PLACES = ["우리 회사로 방문", "닷메이트 사무실", "온라인 화상"];
export const SLOTS = ["오전", "오후", "저녁", "상관없음"];
export const REVIEW_WHAT = ["프롬프트", "자동화(업무 흐름)", "AI로 만든 코드·앱", "엑셀·문서", "기타"];
export const REQUEST_TYPES = ["앱", "쇼핑몰", "ERP·사내 시스템", "홈페이지", "AI 업무 자동화", "기타"];
export const REQUEST_FEATURES = [
  "회원·로그인",
  "결제",
  "관리자 화면",
  "AI 검색·추천",
  "AI 문서·상품 자동 작성",
  "기존 데이터 이전",
  "외부 서비스 연동",
  "앱스토어 출시",
];
export const TIMELINES = ["1개월 안", "2~3개월", "3개월 이상", "일정은 상의"];
export const DECIDES = ["MVP 확인 후 1주 안", "2주 안", "한 달 안", "아직 모르겠음"];

// 셀프 진단 결과와 보던 페이지를 상담 폼에 함께 넘깁니다(브라우저 탭 안에서만).
const KEY = "dotmate.context";
export type SelfCheckResult = {
  industry: string;
  systems: string[];
  aiWork: string[];
  level: number;
  limits: string[];
  summary: string;
};
export function saveContext(ctx: { selfcheck?: SelfCheckResult; page?: string; src?: string }) {
  try {
    const prev = loadContext();
    sessionStorage.setItem(KEY, JSON.stringify({ ...prev, ...ctx }));
  } catch {}
}
export function loadContext(): { selfcheck?: SelfCheckResult; page?: string; src?: string } {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}
