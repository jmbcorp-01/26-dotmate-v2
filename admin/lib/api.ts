import { freshSession, signOut } from "./auth";

const API = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}

const MESSAGES: Record<string, string> = {
  name_required: "이름을 입력해 주세요.",
  title_required: "영업 건 이름을 입력해 주세요.",
  company_required: "기업을 선택해 주세요.",
  body_required: "내용을 입력해 주세요.",
  not_found: "찾을 수 없습니다. 이미 삭제되었을 수 있습니다.",
  forbidden: "이 계정은 관리자 화면을 쓸 권한이 없습니다.",
  data_key_missing: "공공데이터포털 인증키가 서버에 설정되지 않았습니다.",
  data_not_approved: "공공데이터포털에서 이 API 활용신청이 아직 승인되지 않았습니다. 승인 후 1~2시간 뒤 다시 시도해 주세요.",
  data_limit: "공공데이터포털 하루 조회 한도를 넘었습니다. 내일 다시 시도해 주세요.",
  data_unreachable: "공공데이터포털에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  data_error: "공공데이터포털 조회 중 오류가 났습니다. 잠시 후 다시 시도해 주세요.",
  ai_key_missing: "Claude API 키가 아직 서버에 설정되지 않았습니다.",
  ai_key_invalid: "Claude API 키가 올바르지 않거나 사용이 막혀 있습니다.",
  ai_billing: "Claude API 결제 정보나 크레딧을 확인해 주세요.",
  bad_slug: "주소(slug)는 영문 소문자, 숫자, 하이픈으로 2자 이상 써 주세요.",
  slug_taken: "이미 같은 주소(slug)의 포트폴리오가 있습니다.",
  bad_image: "JPG, PNG, WebP 이미지만 올릴 수 있습니다.",
  image_too_large: "이미지가 너무 큽니다. 4MB 이하로 올려 주세요.",
  upload_not_allowed: "이미지 저장 권한이 아직 서버에 없습니다. AWS 권한 추가가 필요합니다.",
  upload_failed: "이미지를 저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
  capture_not_ready: "화면 캡처 기능이 아직 서버에 준비되지 않았습니다.",
  capture_page_failed: "MVP 주소를 열지 못했습니다. 주소가 열리는지 확인해 주세요.",
  capture_failed: "화면 캡처에 실패했습니다. 잠시 뒤 다시 시도해 주세요.",
  bad_url: "공개된 https 주소만 캡처할 수 있습니다.",
  ai_budget: "이번 달 AI 사용 예산을 다 썼습니다. 등록·설정 > AI 예산에서 한도를 올리거나 다음 달에 다시 쓸 수 있습니다.",
  ai_rate_limited: "AI 요청이 몰렸습니다. 잠시 후 다시 시도해 주세요.",
  ai_unreachable: "Claude API에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  ai_refused: "AI가 이 요청을 처리하지 않았습니다. 기업 정보나 메모를 확인해 주세요.",
  ai_error: "AI 초안을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.",
  proposal_unverified: "확인하지 않은 AI 초안 블록이 있습니다. 모든 블록을 확인한 뒤 발송해 주세요.",
  proposal_closed: "닫힌 문서입니다. 다시 열고 고쳐 주세요.",
  expired: "열람 기간이 끝난 링크입니다.",
  quote_locked: "발송했거나 승인된 견적은 고칠 수 없습니다. \"수정본 만들기\"로 새 버전을 만드세요.",
  youtube_key_invalid: "Google API 키가 올바르지 않거나 YouTube Data API가 사용 설정되지 않았습니다. \"보내는 사람·검색 키\"에서 확인해 주세요.",
  youtube_quota: "오늘 YouTube 검색 한도를 다 썼습니다. 내일 다시 하거나 Claude 웹 검색(검색 키 지우기)으로 찾으세요.",
  youtube_unreachable: "YouTube에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  youtube_error: "YouTube 검색 중 오류가 났습니다. 잠시 후 다시 시도해 주세요.",
  keywords_required: "검색어를 넣거나 묶음의 \"찾는 말\"을 채워 주세요.",
  website_required: "홈페이지 주소가 있어야 진단할 수 있습니다.",
  opted_out: "수신거부한 주소입니다. 이 곳에는 보낼 수 없습니다.",
  daily_cap: "오늘 발송 한도를 채웠습니다. 내일 이어서 보내 주세요(한도는 \"보내는 사람\"에서 바꿀 수 있음).",
  email_invalid: "메일 주소를 확인해 주세요.",
  key_invalid: "API 키 형식이 아닙니다. 발급받은 키를 공백 없이 그대로 붙여 넣어 주세요.",
  data_key_invalid: "공공데이터포털 인증키가 올바르지 않거나 아직 승인 반영 전입니다(신청 후 1~2시간 걸릴 수 있음). 병원정보서비스 활용신청도 확인해 주세요.",
  kakao_key_missing: "카카오 REST API 키가 없습니다. \"보내는 사람·검색 키\"에 넣어 주세요.",
  kakao_key_invalid: "카카오 REST API 키가 올바르지 않습니다. 앱 키 중 \"REST API 키\"를 넣어 주세요.",
  kakao_service_off: "카카오 앱에서 카카오맵(로컬) API 사용이 꺼져 있습니다. 카카오 개발자 콘솔에서 켜 주세요.",
  kakao_quota: "오늘 카카오 검색 한도를 다 썼습니다. 내일 다시 해 주세요.",
  kakao_unreachable: "카카오에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  kakao_error: "카카오 검색 중 오류가 났습니다. 잠시 후 다시 시도해 주세요.",
  use_import: "명단 파일은 \"명단 가져오기\"로 넣어 주세요.",
  rows_required: "가져올 줄이 없습니다. 조건을 확인해 주세요.",
  too_large: "파일이 너무 큽니다. PDF는 4MB 이하로 올려 주세요.",
  draft_required: "먼저 초안을 써 주세요.",
  quote_empty: "견적 금액이 0원입니다. 항목을 먼저 넣어 주세요.",
};
export const errorText = (e: unknown) =>
  e instanceof ApiError ? MESSAGES[e.code] || `요청을 처리하지 못했습니다 (${e.code}).` : "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!API) throw new ApiError(0, "api_url_missing");
  const send = async (force: boolean) => {
    const s = await freshSession(force);
    if (!s) {
      signOut();
      window.dispatchEvent(new Event("dotmate-signed-out"));
      throw new ApiError(401, "unauthorized");
    }
    return fetch(API + path, {
      method: init.method || "GET",
      headers: { Authorization: `Bearer ${s.idToken}`, ...(init.body ? { "Content-Type": "application/json" } : {}) },
      body: init.body ? JSON.stringify(init.body) : undefined,
    });
  };
  let res = await send(false);
  if (res.status === 401) res = await send(true);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    signOut();
    window.dispatchEvent(new Event("dotmate-signed-out"));
  }
  if (!res.ok) throw new ApiError(res.status, data.error || "error");
  return data as T;
}

export const won = (n?: number) => (n ? n.toLocaleString("ko-KR") + "원" : "-");
export const manwon = (n?: number) => (n ? Math.round(n / 10000).toLocaleString("ko-KR") + "만" : "0");

// 고객용 공개 링크 (로그인 없음)
export async function publicApi<T>(path: string): Promise<T> {
  if (!API) throw new ApiError(0, "api_url_missing");
  const res = await fetch(API + path);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || "error");
  return data as T;
}

export async function publicPost<T>(path: string, body: unknown): Promise<T> {
  if (!API) throw new ApiError(0, "api_url_missing");
  const res = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || "error");
  return data as T;
}
