// "신규 문의": 홈페이지·제안 링크로 들어온 문의를 영업 건으로 바꾼 직후 단계 (받은 문의 화면에서 전환)
export const STAGES = ["신규 문의", "발굴", "진단", "미니 제안", "미팅·데모", "PoC", "본계약·운영", "보류"] as const;
export type Stage = (typeof STAGES)[number];

export const INDUSTRIES = [
  "화장품·뷰티",
  "이커머스·유통",
  "B2B 제조·수출",
  "프랜차이즈·다지점",
  "공유오피스·공간 운영",
  "교육 서비스",
  "미디어·콘텐츠",
  "전문 서비스",
  "기타",
] as const;

// 전략 문서 03장 기업별 스코어링 (합계 100점)
export const SCORE_ITEMS = [
  { key: "legacy", label: "기존 시스템 노후화", max: 20 },
  { key: "aiFit", label: "AI 전환 가능 업무", max: 20 },
  { key: "budget", label: "투자 여력", max: 20 },
  { key: "reference", label: "레퍼런스 연관성", max: 20 },
  { key: "access", label: "의사결정권자 접근성", max: 10 },
  { key: "urgency", label: "개선 시급성", max: 10 },
] as const;
export type ScoreKey = (typeof SCORE_ITEMS)[number]["key"];

export const ACTIVITY_TYPES = ["메모", "전화", "메일", "미팅", "방문", "문의 접수"] as const;

// 전략 문서 10장 월간 영업 퍼널 목표
export const FUNNEL_TARGETS: Partial<Record<Stage, number>> = {
  발굴: 100,
  진단: 60,
  "미니 제안": 30,
  "미팅·데모": 10,
  PoC: 5,
  "본계약·운영": 2,
};

export type Company = {
  id: string;
  name: string;
  bizNo?: string;
  crno?: string;
  ceo?: string;
  founded?: string;
  address?: string;
  industry: string;
  region?: string;
  revenue?: string;
  employees?: string;
  website?: string;
  platform?: string;
  source?: string;
  memo?: string;
  tags?: string[];
  score: Partial<Record<ScoreKey, number>>;
  scoreTotal: number;
  grade: "" | "A" | "B" | "C";
  createdAt: string;
  updatedAt: string;
};

export type Contact = {
  id: string;
  companyId: string;
  name: string;
  title?: string;
  phone?: string;
  email?: string;
  consent?: boolean;
  optOut?: boolean;
  memo?: string;
};

export type Activity = { id: string; companyId: string; type: string; body: string; at: string; by?: string; createdAt: string };

export type Deal = {
  id: string;
  companyId: string;
  companyName?: string;
  title: string;
  stage: Stage;
  product?: string;
  amount?: number;
  nextAction?: string;
  nextDate?: string;
  lostReason?: string;
  createdAt: string;
  updatedAt: string;
};

// 전략 문서 07장 영업 상품
export const PRODUCTS = ["24시간 MVP", "본 개발", "운영·고도화", "정밀 컨설팅"] as const;

export type AiScore = {
  companyId: string;
  score: Record<ScoreKey, number>;
  reasons: Record<ScoreKey, string>;
  total: number;
  summary: string;
  nextAction: string;
  missingInfo: string[];
  model: string;
  cost: number;
  at: string;
};

// 영업 준비 (웹 조사)
export type SalesPrep = {
  companyId: string;
  summary: string;
  website: string;
  platform: string;
  channels: { type: string; value: string; source: string }[];
  people: { name: string; title: string; source: string; note: string }[];
  findings: { issue: string; evidence: string; suggestion: string; source: string }[];
  outreach: { message: string; phone: string; followup3: string; followup7: string };
  notes: string;
  cost: number;
  searches: number;
  at: string;
};

// 홈페이지·제안 링크로 들어온 문의 (infra/diagnosis-form 이 저장, /leads 화면에서 응대)
export const LEAD_KINDS = {
  diagnosis: "무료 진단",
  consult: "가볍게 묻기",
  meeting: "대표 미팅 요청",
  request: "의뢰서",
  review: "AI 결과물 점검",
} as const;
export type LeadKind = keyof typeof LEAD_KINDS;
export const LEAD_STATUS = ["새 문의", "답장함", "미팅 확정", "영업 건 전환", "보류", "종료"] as const;
export type LeadStatus = (typeof LEAD_STATUS)[number];

export type Lead = {
  id: string;
  kind: LeadKind;
  status: LeadStatus;
  source: "인바운드" | "아웃바운드";
  route?: "" | "온라인" | "대면";
  recommendMeeting?: boolean;
  company: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  budget?: string;
  page?: string;
  ref?: string;
  src?: string; // 홍보 메일(o-코드)·소개 파트너(r-코드)
  srcLabel?: string;
  proposalTitle?: string;
  companyId?: string;
  companyName?: string;
  dealId?: string;
  memo?: string;
  meetingAt?: string;
  systems?: string[];
  meeting?: { dates: string[]; slot: string; place: string; address: string; topics: string };
  request?: { type: string; features: string[]; timeline: string; decide?: string; refUrl: string; docUrl?: string };
  review?: { what: string[]; link: string };
  selfcheck?: { industry: string; systems: string[]; aiWork: string[]; staff: string; level: number; limits: string[]; hours: number; summary: string };
  createdAt: string;
  updatedAt: string;
};
