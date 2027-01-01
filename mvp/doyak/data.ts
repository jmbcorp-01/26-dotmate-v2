import { dayOffset, rng, ymd } from "../shared/store";
import hero from "./img/hero.webp";
import room from "./img/room.webp";
import room4 from "./img/room4.webp";
import seminar from "./img/seminar.webp";
import studio from "./img/studio.webp";

export { hero };
export const OPEN = 9; // 09:00
export const SLOTS = 26; // 30분 × 26 = 22:00까지
export const slotLabel = (s: number) => `${String(OPEN + Math.floor(s / 2)).padStart(2, "0")}:${s % 2 ? "30" : "00"}`;
export const MONTH_QUOTA = 30; // 입주사별 월 회의실 시간

export type Room = { id: string; name: string; seats: number; floor: string; img: string; approval: boolean; gear: string };
export const ROOMS: Room[] = [
  { id: "A", name: "회의실 A", seats: 4, floor: "3층", img: room4, approval: false, gear: "모니터·화이트보드" },
  { id: "B", name: "회의실 B", seats: 8, floor: "3층", img: room, approval: false, gear: "모니터·화상회의 카메라" },
  { id: "S", name: "세미나실", seats: 30, floor: "4층", img: seminar, approval: true, gear: "빔프로젝터·마이크 2" },
  { id: "V", name: "촬영 스튜디오", seats: 3, floor: "4층", img: studio, approval: true, gear: "조명 2·배경지·핀마이크" },
];

export type Tenant = { id: string; name: string; field: string; ceo: string; members: number; unit: string; stage: "예비" | "초기" | "도약"; end: number; one: string };
const T: [string, string, string][] = [
  ["리필로그", "기후·에너지", "리필 스테이션 재고·결제 관리"],
  ["케어노트", "헬스케어", "요양시설 보호자 소통 앱"],
  ["셀러핏", "커머스", "셀러 광고비 자동 배분"],
  ["클래스온", "에듀테크", "학원 출결·수납 관리"],
  ["모아정산", "핀테크", "프리랜서 세금 신고"],
  ["파킹메이트", "모빌리티", "방문 차량 사전 등록"],
  ["스튜디오팝", "콘텐츠", "숏폼 제작 외주 매칭"],
  ["오피스핏", "B2B SaaS", "사무실 이전 견적 비교"],
  ["그린박스", "기후·에너지", "다회용 배송 박스 순환"],
  ["펫로그", "라이프", "반려동물 건강 기록"],
  ["로컬잇", "푸드", "동네 반찬가게 정기 배송"],
  ["잡핏", "HR", "현장직 단기 채용 매칭"],
  ["메디톡", "헬스케어", "비대면 복약 상담"],
  ["트립온", "여행", "소도시 여행 코스 큐레이션"],
  ["코드랩", "에듀테크", "중학생 코딩 방과후"],
  ["팜링크", "농업", "농가 직거래 단체 주문"],
  ["하우스핏", "프롭테크", "원룸 하자 점검 리포트"],
  ["리유즈", "기후·에너지", "중고 가전 수거·재판매"],
  ["워크온", "B2B SaaS", "소규모 공장 작업 지시"],
  ["마음숲", "헬스케어", "청년 마음 상담 예약"],
  ["사운드캣", "콘텐츠", "AI 없는 성우 녹음 매칭"],
  ["바이크쉐어", "모빌리티", "아파트 공유 자전거"],
  ["푸드랩", "푸드", "식당 원가 계산 도구"],
  ["아트온", "콘텐츠", "신진 작가 판화 구독"],
];
const LAST = "김이박최정강조윤장임한오서신권";
const FIRST = ["지훈", "서연", "민재", "하늘", "도현", "수빈", "준호", "예린", "태민", "지아", "현우", "다인"];
export const TENANTS: Tenant[] = T.map(([name, field, one], i) => ({
  id: "t" + i,
  name,
  field,
  one,
  ceo: LAST[(i * 7) % LAST.length] + FIRST[(i * 5 + 2) % FIRST.length],
  members: 2 + ((i * 7) % 9),
  unit: `${3 + (i % 2)}층 ${(3 + (i % 2)) * 100 + 1 + Math.floor(i / 2)}호`,
  stage: (["예비", "초기", "도약"] as const)[i % 3],
  end: [12, 34, 58, 9, 120, 200, 27, 75, 160, 45, 230, 18][i % 12] + i,
}));
export const ME = TENANTS[0];
export const UNITS_TOTAL = 28;

export type Booking = { id: string; room: string; date: string; start: number; end: number; tid: string; title: string; people: number; status: "확정" | "승인 대기" | "노쇼" | "반려" };
const TITLES = ["주간 회의", "투자사 미팅", "고객 인터뷰", "채용 면접", "디자인 리뷰", "멘토링", "파트너 미팅", "제품 시연"];
export function seedBookings(): Booking[] {
  const r = rng(21);
  const out: Booking[] = [];
  let k = 0;
  for (let d = -12; d <= 10; d++) {
    const day = dayOffset(d);
    if (day.getDay() === 0) continue;
    const date = ymd(day);
    for (const rm of ROOMS) {
      let s = Math.floor(r() * 3);
      const busy = rm.approval ? 0.3 : 0.5;
      while (s < SLOTS - 2) {
        if (r() < busy) {
          const len = rm.id === "S" ? 4 + Math.floor(r() * 4) : 2 + Math.floor(r() * 3);
          const end = Math.min(SLOTS, s + len);
          const t = TENANTS[Math.floor(r() * TENANTS.length)];
          const status = rm.approval && d > 0 && r() < 0.15 ? "승인 대기" : d < 0 && r() < 0.05 ? "노쇼" : "확정";
          out.push({ id: "b" + k++, room: rm.id, date, start: s, end, tid: t.id === ME.id && d > 0 ? TENANTS[5].id : t.id, title: rm.id === "S" ? "세미나·데모데이 리허설" : rm.id === "V" ? "제품 소개 영상 촬영" : TITLES[Math.floor(r() * TITLES.length)], people: 2 + Math.floor(r() * rm.seats), status });
          s = end + 1 + Math.floor(r() * 3);
        } else s += 2;
      }
    }
  }
  // 우리 회사 예약 몇 건
  const mine = [
    [-6, "B", 4, 7, "투자사 미팅"],
    [-3, "A", 10, 12, "주간 회의"],
    [-1, "A", 2, 4, "고객 인터뷰"],
  ] as const;
  for (const [d, rm, s, e, title] of mine) {
    const date = ymd(dayOffset(d));
    if (!out.some((b) => b.date === date && b.room === rm && b.start < e && s < b.end)) out.push({ id: "b" + k++, room: rm, date, start: s, end: e, tid: ME.id, title, people: 3, status: "확정" });
  }
  return out;
}

export type Program = { id: string; title: string; kind: "특강" | "멘토링" | "IR" | "네트워킹"; d: number; time: string; host: string; cap: number; room: string; joined: string[]; desc: string };
const wk = (d: number) => (dayOffset(d).getDay() === 0 ? d + 1 : d);
export function seedPrograms(): Program[] {
  const pick = (n: number, seed: number) => TENANTS.filter((_, i) => (i * seed) % 7 < 4).slice(0, n).map((t) => t.id).filter((id) => id !== ME.id);
  return [
    { id: "p1", title: "투자 계약서 읽는 법", kind: "특강", d: wk(2), time: "14:00–16:00", host: "법무법인 변호사", cap: 30, room: "세미나실", joined: pick(19, 3), desc: "SAFE와 보통주 투자 계약의 주요 조항을 실제 계약서로 짚어 봅니다." },
    { id: "p2", title: "IR 피칭 클리닉", kind: "IR", d: wk(4), time: "10:00–12:00", host: "초기 투자사 심사역 2명", cap: 6, room: "회의실 B", joined: pick(6, 5), desc: "7분 피칭 후 15분 피드백. 발표 자료를 미리 올려 주세요." },
    { id: "p3", title: "세무 오피스아워", kind: "멘토링", d: wk(5), time: "15:00–18:00", host: "세무사", cap: 6, room: "회의실 A", joined: pick(3, 2), desc: "30분씩 1:1 상담. 부가세·연구소 설립·인건비 처리." },
    { id: "p4", title: "입주사 네트워킹", kind: "네트워킹", d: wk(6), time: "18:30–20:30", host: "센터 매니저", cap: 40, room: "라운지", joined: pick(22, 3), desc: "피자와 함께 이번 달 새로 들어온 팀을 소개합니다." },
    { id: "p5", title: "정부지원사업 사업계획서 첨삭", kind: "멘토링", d: wk(9), time: "14:00–17:00", host: "전문위원", cap: 8, room: "회의실 B", joined: pick(5, 4), desc: "예비·초기창업패키지 양식 기준으로 1:1 첨삭." },
  ];
}
