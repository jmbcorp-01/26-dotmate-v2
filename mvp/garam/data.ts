import { rng } from "../shared/store";
import hero from "./img/hero.webp";
import phone from "./img/phone.webp";
import pottery from "./img/pottery.webp";
import yoga from "./img/yoga.webp";
import calli from "./img/calli.webp";
import cook from "./img/cook.webp";
import kiosk from "./img/kiosk.webp";
import lecture from "./img/lecture.webp";
import walk from "./img/walk.webp";
import paint from "./img/paint.webp";

export { hero };
export const FIELDS = ["인문·교양", "디지털", "건강·생활", "예술·공예", "요리"] as const;
export const SLOTS = ["오전", "오후", "저녁"] as const;
export const DAYS = ["월", "화", "수", "목", "금", "토"] as const;
export const LOTTERY_DAY = 5; // 오늘부터 며칠 뒤 추첨
export const START_DAY = 20; // 개강

export type Course = {
  id: string;
  title: string;
  field: (typeof FIELDS)[number];
  teacher: string;
  days: string[];
  time: string;
  slot: (typeof SLOTS)[number];
  weeks: number;
  fee: number;
  material?: string;
  cap: number;
  method: "추첨" | "선착순";
  room: string;
  img: string;
  target: string;
  intro: string;
  plan: string[];
  drawn?: boolean;
};

export const COURSES: Course[] = [
  { id: "c01", title: "스마트폰 첫걸음", field: "디지털", teacher: "윤가영", days: ["화", "목"], time: "10:00–11:50", slot: "오전", weeks: 8, fee: 0, cap: 20, method: "추첨", room: "디지털배움터", img: phone, target: "스마트폰이 처음이거나 자주 헤매는 분", intro: "전화·문자부터 사진 보내기, 카카오톡, 병원 예약 앱까지 한 사람씩 옆에서 짚어 드립니다. 보조 강사가 함께 들어갑니다.", plan: ["전화·문자·연락처 정리", "사진 찍고 보내기", "카카오톡 대화와 영상통화", "지도와 버스 도착 정보", "병원·관공서 예약 앱", "키오스크 주문 연습", "보이스피싱 막는 법", "배운 것 다시 해 보기"] },
  { id: "c02", title: "생활 도자기", field: "예술·공예", teacher: "한도윤", days: ["수"], time: "19:00–21:00", slot: "저녁", weeks: 10, fee: 30000, material: "재료비 40,000원 별도", cap: 12, method: "추첨", room: "공예실 1", img: pottery, target: "흙을 처음 만져 보는 분도 괜찮습니다", intro: "물레 기초부터 접시·머그를 직접 빚어 가마에 굽습니다. 마지막 주에 완성품을 가져갑니다.", plan: ["흙 다루기와 꼬막밀기", "판 성형 접시", "물레 중심 잡기", "물레로 컵 빚기", "굽 깎기", "손잡이 붙이기", "화장토 장식", "유약 바르기", "가마 소성 견학", "완성품 나눔"] },
  { id: "c03", title: "몸이 가벼워지는 아침 스트레칭", field: "건강·생활", teacher: "서하린", days: ["월", "수", "금"], time: "07:00–07:50", slot: "오전", weeks: 12, fee: 20000, cap: 25, method: "선착순", room: "다목적강당", img: yoga, target: "무릎·허리가 불편한 분도 따라 할 수 있는 수준", intro: "의자와 매트를 함께 써서 관절에 무리가 없는 동작만 합니다. 운동복이 없어도 됩니다.", plan: ["호흡과 목·어깨", "허리 풀기", "고관절", "무릎 주변 근력", "균형 잡기", "전신 연결 동작"] },
  { id: "c04", title: "붓으로 쓰는 한글 서예", field: "예술·공예", teacher: "이정호", days: ["화"], time: "14:00–16:00", slot: "오후", weeks: 10, fee: 20000, material: "붓·벼루 대여 가능", cap: 16, method: "선착순", room: "인문강의실 2", img: calli, target: "처음 붓을 잡는 분", intro: "궁체 정자부터 시작해 마지막에 가훈 한 점을 완성합니다. 붓과 벼루는 빌려 드립니다.", plan: ["붓 잡는 법과 선 긋기", "자음 쓰기", "모음 쓰기", "받침 있는 글자", "낱말 쓰기", "문장 쓰기", "흘림 맛보기", "가훈 초안", "가훈 완성", "작품 나눔"] },
  { id: "c05", title: "아빠 반찬 교실", field: "요리", teacher: "정민수", days: ["토"], time: "10:00–12:30", slot: "오전", weeks: 6, fee: 30000, material: "재료비 회당 8,000원", cap: 14, method: "추첨", room: "요리실", img: cook, target: "부엌이 아직 낯선 아빠·할아버지", intro: "일주일 반찬 세 가지를 직접 만들어 도시락통에 담아 갑니다.", plan: ["칼질과 기본 양념", "나물 무침 세 가지", "볶음 반찬", "조림 반찬", "국 하나 끓이기", "한 상 차리기"] },
  { id: "c06", title: "수채화로 그리는 동네 풍경", field: "예술·공예", teacher: "김소연", days: ["목"], time: "14:00–16:00", slot: "오후", weeks: 10, fee: 30000, material: "재료 목록은 첫 시간 안내", cap: 18, method: "추첨", room: "미술실", img: paint, target: "그림 경험이 없어도 됩니다", intro: "학습관 주변 골목과 공원을 사진으로 찍고, 그 사진을 보며 수채화로 옮깁니다.", plan: ["물감과 붓 익히기", "번지기와 겹치기", "하늘과 나무", "건물 그리기", "사람 넣기", "동네 사진 고르기", "스케치", "채색 1", "채색 2", "작은 전시"] },
  { id: "c07", title: "키오스크·온라인 민원 따라 하기", field: "디지털", teacher: "윤가영", days: ["금"], time: "14:00–15:50", slot: "오후", weeks: 4, fee: 0, cap: 15, method: "선착순", room: "디지털배움터", img: kiosk, target: "스마트폰 기본 사용이 가능한 분", intro: "실제와 같은 연습용 키오스크로 주문·발권을 연습하고, 정부24로 등본을 떼 봅니다.", plan: ["패스트푸드·카페 키오스크", "기차·버스 발권", "정부24 가입과 등본", "병원 무인 수납"] },
  { id: "c08", title: "인문학 산책: 조선의 편지", field: "인문·교양", teacher: "박세원", days: ["수"], time: "10:00–11:50", slot: "오전", weeks: 8, fee: 10000, cap: 40, method: "선착순", room: "대강의실", img: lecture, target: "누구나", intro: "정약용, 김정희가 가족과 벗에게 보낸 편지를 함께 읽고, 마지막 주에 내 편지를 씁니다.", plan: ["편지로 읽는 조선", "정약용의 유배지 편지", "추사의 편지", "어머니의 한글 편지", "벗에게 보낸 편지", "편지 속 음식", "편지 속 병과 약", "내 편지 쓰기"] },
  { id: "c09", title: "저녁 걷기 모임", field: "건강·생활", teacher: "서하린", days: ["화", "목"], time: "19:30–20:30", slot: "저녁", weeks: 8, fee: 0, cap: 30, method: "선착순", room: "학습관 앞마당 집결", img: walk, target: "퇴근 후 같이 걸을 사람", intro: "동네 하천길 4km를 바른 자세로 걷습니다. 비 오는 날은 강당에서 근력 운동을 합니다.", plan: ["바른 걷기 자세", "하천길 4km", "속도 걷기", "계단 오르기", "근력 운동", "5km 도전"] },
]

export type AppStatus = "접수" | "확정" | "대기" | "낙첨" | "취소";
export type App = { id: string; cid: string; name: string; phone: string; birth: number; resident: boolean; at: number; status: AppStatus; wait?: number };

const LAST = "김이박최정강조윤장임한오서신권황안송";
const FIRST = ["영숙", "정희", "순자", "명수", "경자", "민호", "미경", "성호", "은주", "상철", "혜진", "영호", "선영", "광수", "미숙", "재훈", "옥순", "현정", "동수", "지현"];
export const nameAt = (i: number) => LAST[(i * 7) % LAST.length] + FIRST[(i * 11 + 5) % FIRST.length];
export const DEMO_PHONE = "010-2481-7730";

// 강좌별 신청 수 (정원 대비)
const DEMAND: Record<string, number> = { c01: 47, c02: 31, c03: 31, c04: 13, c05: 22, c06: 29, c07: 19, c08: 26, c09: 18 };

export function seedApps(): App[] {
  const r = rng(5);
  const out: App[] = [];
  let k = 0;
  const now = Date.now();
  for (const c of COURSES) {
    const n = DEMAND[c.id];
    for (let i = 0; i < n; i++) {
      k++;
      const fc = c.method === "선착순";
      const over = fc && i >= c.cap;
      out.push({
        id: "A" + (1000 + k),
        cid: c.id,
        name: nameAt(k),
        phone: `010-${String(2000 + ((k * 731) % 7900)).padStart(4, "0")}-${String(1000 + ((k * 377) % 8900)).padStart(4, "0")}`,
        birth: 1948 + Math.floor(r() * 40),
        resident: r() > 0.22,
        at: now - (n - i) * 3600_000 * (2 + r() * 3),
        status: fc ? (over ? "대기" : "확정") : "접수",
        wait: over ? i - c.cap + 1 : undefined,
      });
    }
  }
  // 데모용: 조회 번호로 두 건
  out.push({ id: "A0901", cid: "c01", name: "이순자", phone: DEMO_PHONE, birth: 1956, resident: true, at: now - 86400_000 * 2, status: "접수" });
  out.push({ id: "A0902", cid: "c03", name: "이순자", phone: DEMO_PHONE, birth: 1956, resident: true, at: now - 86400_000 * 3, status: "대기", wait: 2 });
  return out;
}

// 지금 진행 중인 강좌의 출석부 (지난 분기)
export const RUNNING = [
  { id: "r1", title: "스마트폰 첫걸음 4기", sessions: 16, done: 13, teacher: "윤가영" },
  { id: "r2", title: "한글 서예 3기", sessions: 10, done: 8, teacher: "이정호" },
];
export type Roll = Record<string, { name: string; marks: boolean[] }[]>;
export function seedRoll(): Roll {
  const r = rng(9);
  const roll: Roll = {};
  RUNNING.forEach((c, ci) => {
    roll[c.id] = Array.from({ length: ci ? 14 : 18 }, (_, i) => {
      const steady = r();
      return { name: nameAt(200 + ci * 40 + i), marks: Array.from({ length: c.sessions }, (_, s) => (s < c.done ? r() < 0.72 + steady * 0.28 : false)) };
    });
  });
  return roll;
}
