import { dayOffset, rng, ymd } from "../shared/store";

export const FIELDS = ["B2B SaaS", "커머스", "헬스케어", "에듀테크", "핀테크", "기후·에너지", "모빌리티", "콘텐츠"];
export const STAGES = ["아이디어", "MVP", "초기 매출", "시리즈 A 준비"];
export type AppStatus = "접수" | "서류 통과" | "인터뷰" | "선정" | "탈락";
export type Applicant = {
  id: string;
  company: string;
  ceo: string;
  field: string;
  stage: string;
  team: number;
  mrr: number; // 만원
  oneLiner: string;
  date: string;
  status: AppStatus;
  scores: Record<string, number[]>; // 심사위원 → [팀, 시장, 제품, 성장]
};
export const JUDGES = ["김현수 파트너", "이지은 심사역", "박도윤 대표"];
export const CRITERIA = ["팀", "시장", "제품", "성장"];

const NAMES = [
  ["리필로그", "리필 스테이션 재고·결제 관리", "기후·에너지"],
  ["케어노트", "요양시설 보호자 소통 앱", "헬스케어"],
  ["셀러핏", "온라인 셀러 광고비 자동 배분", "커머스"],
  ["클래스온", "학원 출결·수납 관리", "에듀테크"],
  ["모아정산", "프리랜서 세금 신고 대행", "핀테크"],
  ["파킹메이트", "아파트 방문 차량 사전 등록", "모빌리티"],
  ["스튜디오팝", "숏폼 제작 외주 매칭", "콘텐츠"],
  ["오피스핏", "사무실 이전 견적 비교", "B2B SaaS"],
  ["그린박스", "다회용 배송 상자 회수", "기후·에너지"],
  ["닥터링크", "동네 병원 비대면 재진 예약", "헬스케어"],
  ["펫밀", "반려견 맞춤 사료 정기배송", "커머스"],
  ["코딩짝", "초등 코딩 방과후 강사 매칭", "에듀테크"],
  ["페이로그", "소상공인 매출·대출 한도 분석", "핀테크"],
  ["라이드원", "출퇴근 셔틀 공동 운영", "모빌리티"],
  ["웹툰랩", "웹툰 작가 연재 일정·정산 관리", "콘텐츠"],
  ["채용온", "중소기업 채용 공고 자동 배포", "B2B SaaS"],
  ["솔라잇", "공장 지붕 태양광 수익 분석", "기후·에너지"],
  ["마음온", "기업 임직원 상담 연결", "헬스케어"],
  ["로컬픽", "동네 반찬가게 공동 주문", "커머스"],
  ["리딩메이트", "독서 토론 수업 운영 도구", "에듀테크"],
  ["택스봇", "법인 경비 증빙 자동 정리", "핀테크"],
  ["바이크온", "전기자전거 구독", "모빌리티"],
  ["팟캐스트랩", "오디오 콘텐츠 광고 판매", "콘텐츠"],
  ["미팅룸", "회의록 요약·액션 아이템 공유", "B2B SaaS"],
  ["업사이클랩", "폐원단 수거·재판매", "기후·에너지"],
  ["재활온", "재활 운동 원격 처방", "헬스케어"],
  ["와인픽", "와인 구독 큐레이션", "커머스"],
  ["튜터링크", "대학생 과외 매칭", "에듀테크"],
  ["렌트체크", "월세 납부 기록·신용 반영", "핀테크"],
  ["트럭메이트", "화물차 공차 매칭", "모빌리티"],
  ["굿즈팩토리", "크리에이터 굿즈 소량 생산", "콘텐츠"],
  ["계약온", "소상공인 전자계약", "B2B SaaS"],
  ["워터로그", "건물 누수 센서 관제", "기후·에너지"],
  ["슬립케어", "수면 패턴 코칭", "헬스케어"],
  ["플라워데이", "꽃 정기구독", "커머스"],
  ["랩노트", "대학 연구실 실험 기록", "에듀테크"],
];
const SUR = "김이박최정강조윤장임한오서신권황안송전홍";
const GIV = ["민준", "서연", "지호", "하윤", "도현", "수아", "예준", "지민", "건우", "서윤", "우진", "채원"];

export function seedApplicants(): Applicant[] {
  const r = rng(707);
  return NAMES.map(([company, oneLiner, field], i) => {
    const stage = STAGES[Math.floor(r() * 4)];
    const st: AppStatus = i < 12 ? "선정" : i < 18 ? "인터뷰" : i < 24 ? "서류 통과" : i < 30 ? "접수" : "탈락";
    const base = st === "선정" ? 3.8 : st === "인터뷰" ? 3.4 : 2.8;
    const scores: Record<string, number[]> = {};
    if (st !== "접수")
      for (const j of JUDGES) scores[j] = CRITERIA.map(() => Math.max(1, Math.min(5, Math.round((base + (r() - 0.4) * 1.6) * 2) / 2)));
    return {
      id: `A${String(i + 1).padStart(3, "0")}`,
      company,
      ceo: SUR[Math.floor(r() * SUR.length)] + GIV[(i * 5) % GIV.length],
      field,
      stage,
      team: 2 + Math.floor(r() * 9),
      mrr: stage === "아이디어" ? 0 : Math.floor(r() * (stage === "시리즈 A 준비" ? 9000 : 1800)),
      oneLiner,
      date: ymd(dayOffset(-40 + Math.floor(r() * 25))),
      status: st,
      scores,
    };
  });
}

// 보육 기업 월별 지표 (최근 6개월)
export type Kpi = { month: string; mrr: number; users: number; hires: number };
export function seedKpi(ids: string[]): Record<string, Kpi[]> {
  const r = rng(808);
  const out: Record<string, Kpi[]> = {};
  const now = new Date();
  for (const id of ids) {
    let mrr = 200 + Math.floor(r() * 1500);
    let users = 300 + Math.floor(r() * 3000);
    out[id] = Array.from({ length: 6 }, (_, k) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + k, 1);
      mrr = Math.round(mrr * (1.02 + r() * 0.22));
      users = Math.round(users * (1.03 + r() * 0.25));
      return { month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, mrr, users, hires: r() < 0.3 ? 1 : 0 };
    });
  }
  return out;
}
