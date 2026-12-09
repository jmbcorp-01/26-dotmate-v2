// 홍보 대상·소개 파트너 화면에서 쓰는 형식 (서버: infra/sales-api/outreach.mjs)

export const SOURCE_KINDS = {
  youtube: "유튜브",
  naver_place: "지역 업체(네이버·지도)",
  voucher: "정부지원사업 선정 기업",
  jobs: "개발자 채용 중인 기업",
  store: "스마트스토어·와디즈 셀러",
  web: "웹 검색",
} as const;
export type SourceKind = keyof typeof SOURCE_KINDS;
export const SOURCE_SHORT: Record<SourceKind, string> = { youtube: "유튜브", naver_place: "지역 업체", voucher: "지원사업", jobs: "채용공고", store: "셀러", web: "웹" };

// 홈페이지 업종별 안내 페이지 (dotmate.co.kr/industry/<slug>/), 제안 메일에 링크로 붙습니다.
export const LANDINGS: Record<string, string> = {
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

export const PLACE_STATUS = ["새로 찾음", "검토", "연락함", "회신", "미팅", "제외", "수신거부"] as const;
export type PlaceStatus = (typeof PLACE_STATUS)[number];
export const OPEN_STATUS: PlaceStatus[] = ["새로 찾음", "검토", "연락함", "회신", "미팅"];
export const GROUP_STATUS = ["추천", "활성", "보관"] as const;

export type Group = {
  id: string;
  name: string;
  status: (typeof GROUP_STATUS)[number];
  industry: string;
  tags: string[];
  audience?: string;
  description?: string;
  whyFit?: string;
  pitch?: string;
  keywords: string[];
  sources: SourceKind[];
  landing?: string;
  introTitle?: string;
  introSubtitle?: string;
  counts?: { total: number; open: number; contacted: number; replied: number };
  createdAt: string;
};

export type Draft = { subject: string; body: string; observation?: string; withReport?: boolean; withMock?: boolean; withIntro?: boolean; proposalId?: string; proposalTitle?: string; proposalCode?: string; model?: string; at?: string; edited?: boolean };

export type ProposalBrief = { id: string; title: string; code: string | null; status: string };

export type Place = {
  id: string;
  groupId: string;
  code: string;
  kind: SourceKind;
  name: string;
  url?: string;
  website?: string;
  email?: string;
  emailSource?: string;
  phone?: string;
  contactForm?: string;
  subscribers?: number;
  videos?: number;
  desc?: string;
  evidence?: string;
  note?: string;
  status: PlaceStatus;
  via?: string;
  query?: string;
  foundSource?: string;
  draft?: Draft;
  hasReport?: boolean;
  reportSummary?: string;
  hasMock?: boolean;
  reportViews?: number;
  mockViews?: number;
  sentAt?: string;
  lastSentAt?: string;
  sentTo?: string;
  companyId?: string;
  dealId?: string;
  introId?: string;
  introCode?: string;
  log?: { at: string; type: string; to?: string; subject?: string; body?: string }[];
  createdAt: string;
};

export type Report = {
  name: string;
  url: string;
  scores: { performance: number | null; accessibility: number | null; bestPractices: number | null; seo: number | null; lcp: string; cls: string; weight: string } | null;
  checks: { key: string; ok: boolean; label: string; detail: string }[];
  summary: string;
  at: string;
};

export type Sender = { company: string; name: string; title: string; address: string; phone: string; email: string; site: string };
export type OutreachSettings = { sender: Sender; dailyCap: number; googleKey: string };

export type Partner = {
  id: string;
  code: string;
  name: string;
  type: string;
  contact?: string;
  email?: string;
  phone?: string;
  rate: number;
  memo?: string;
  active: boolean;
  paid: Record<string, { at: string; amount: number }>;
  createdAt: string;
};

export const fmtNum = (n?: number) => (n ? (n >= 10000 ? `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}만` : n.toLocaleString("ko-KR")) : "");
export const fmtDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("ko-KR", { month: "short", day: "numeric" }) : "");

// 한국 시간 21시~8시는 광고성 정보를 보내지 않습니다 (별도 야간 동의가 없으면).
export const isNight = () => {
  const h = new Date(Date.now() + 9 * 3600_000).getUTCHours();
  return h >= 21 || h < 8;
};
