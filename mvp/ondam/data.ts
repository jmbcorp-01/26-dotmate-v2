import { dayOffset, rng, ymd } from "../shared/store";

export type Resident = { id: string; name: string; room: string; floor: number; grade: string; age: number; family: string };
export const RESIDENTS: Resident[] = [
  { id: "r1", name: "김순자", room: "301", floor: 3, grade: "3등급", age: 86, family: "딸 이정미" },
  { id: "r2", name: "박영호", room: "302", floor: 3, grade: "2등급", age: 82, family: "아들 박준석" },
  { id: "r3", name: "최말순", room: "305", floor: 3, grade: "4등급", age: 91, family: "아들 최동훈" },
  { id: "r4", name: "이복례", room: "307", floor: 3, grade: "3등급", age: 88, family: "딸 김수현" },
  { id: "r5", name: "정태식", room: "401", floor: 4, grade: "2등급", age: 79, family: "딸 정유리" },
  { id: "r6", name: "한옥분", room: "403", floor: 4, grade: "3등급", age: 93, family: "손녀 한지원" },
  { id: "r7", name: "윤기철", room: "405", floor: 4, grade: "4등급", age: 84, family: "아들 윤상민" },
  { id: "r8", name: "강정숙", room: "406", floor: 4, grade: "3등급", age: 87, family: "딸 강미영" },
];
// 보호자 앱은 김순자 어르신의 딸 이정미 님이 보는 화면
export const ME = RESIDENTS[0];

export type Kind = "식사" | "투약" | "활동" | "건강" | "메모";
export type Entry = {
  id: string;
  rid: string;
  date: string;
  time: string;
  kind: Kind;
  title: string;
  detail?: string;
  meal?: number; // 0~100
  bp?: string;
  temp?: number;
  photo?: "garden" | "art" | "music" | "exercise" | "tea";
  by: string;
};

const STAFF = ["요양보호사 오미숙", "요양보호사 김현정", "간호사 박지은", "사회복지사 이도윤", "물리치료사 장민호"];

export function seedEntries(): Entry[] {
  const r = rng(301);
  const out: Entry[] = [];
  let n = 0;
  const push = (e: Omit<Entry, "id">) => out.push({ ...e, id: `e${n++}` });
  const prog = [
    { t: "원예 활동", d: "봄에 심을 구근을 화분에 옮겨 심었습니다.", p: "garden" as const },
    { t: "수채화 교실", d: "창밖 소나무를 그리셨어요. 색을 고르실 때 오래 고민하셨습니다.", p: "art" as const },
    { t: "음악 시간", d: "'고향의 봄'을 같이 불렀습니다. 2절 가사를 다 기억하셨어요.", p: "music" as const },
    { t: "오전 체조", d: "의자에 앉아 하는 스트레칭 20분, 끝까지 따라 하셨습니다.", p: "exercise" as const },
    { t: "다과 모임", d: "같은 층 어르신들과 유자차를 드시며 이야기를 나누셨어요.", p: "tea" as const },
  ];
  for (let d = -13; d <= 0; d++) {
    const date = ymd(dayOffset(d));
    for (const res of RESIDENTS) {
      const isMe = res.id === ME.id;
      const meals = [
        ["07:40", "아침 식사", "흰죽, 계란찜, 백김치"],
        ["12:10", "점심 식사", "현미밥, 소고기뭇국, 가지나물, 연두부"],
        ["17:40", "저녁 식사", "잡곡밥, 생선조림, 시금치무침"],
      ];
      for (const [time, title, menu] of meals) {
        if (d === 0 && time > "13:00") continue;
        const meal = [50, 75, 75, 100, 100][Math.floor(r() * 5)];
        push({ rid: res.id, date, time, kind: "식사", title, detail: menu, meal, by: STAFF[Math.floor(r() * 2)] });
      }
      push({ rid: res.id, date, time: "08:10", kind: "투약", title: "아침 약 복용", detail: "혈압약, 관절 영양제", by: STAFF[2] });
      const sys = 118 + Math.floor(r() * 20);
      push({ rid: res.id, date, time: "09:30", kind: "건강", title: "아침 건강 체크", bp: `${sys}/${70 + Math.floor(r() * 12)}`, temp: Math.round((36.2 + r() * 0.6) * 10) / 10, by: STAFF[2] });
      if (isMe || r() < 0.6) {
        const pr = prog[(d + 13 + (isMe ? 0 : 2)) % prog.length];
        push({ rid: res.id, date, time: "10:30", kind: "활동", title: pr.t, detail: pr.d, photo: pr.p, by: STAFF[3] });
      }
      if (isMe && (d === 0 || d === -2 || d === -5)) {
        push({
          rid: res.id,
          date,
          time: d === 0 ? "11:20" : "15:00",
          kind: "메모",
          title: "담당 보호사 메모",
          detail: d === 0 ? "오늘 아침 기분이 좋으셔서 따님 이야기를 많이 하셨어요. 주말 면회를 기다리고 계십니다." : d === -2 ? "밤에 한 번 깨셨지만 금방 다시 주무셨어요. 낮잠은 30분으로 줄였습니다." : "새 털신을 마음에 들어 하세요. 복도 산책 때 꼭 신으십니다.",
          by: STAFF[0],
        });
      }
    }
  }
  return out;
}

export type Visit = { id: string; rid: string; date: string; time: string; who: string; people: number; status: "예약" | "완료" | "취소" };
export function seedVisits(): Visit[] {
  return [
    { id: "v1", rid: "r1", date: ymd(dayOffset(-6)), time: "14:00", who: "이정미", people: 2, status: "완료" },
    { id: "v2", rid: "r1", date: ymd(dayOffset(4)), time: "11:00", who: "이정미", people: 3, status: "예약" },
    { id: "v3", rid: "r2", date: ymd(dayOffset(1)), time: "15:00", who: "박준석", people: 2, status: "예약" },
    { id: "v4", rid: "r5", date: ymd(dayOffset(2)), time: "14:00", who: "정유리", people: 1, status: "예약" },
    { id: "v5", rid: "r6", date: ymd(dayOffset(4)), time: "14:00", who: "한지원", people: 2, status: "예약" },
  ];
}
export const VISIT_TIMES = ["10:00", "11:00", "14:00", "15:00", "16:00"];
export const VISIT_ROOMS = 3; // 시간대마다 면회실 3곳

export type Consult = { id: string; date: string; time: string; name: string; phone: string; relation: string; grade: string; note: string; status: "새 신청" | "상담 확정" | "상담 완료" };
export function seedConsults(): Consult[] {
  return [
    { id: "c1", date: ymd(dayOffset(1)), time: "10:30", name: "문서영", phone: "010-4821-3390", relation: "딸", grade: "3등급", note: "치매 초기, 낮에는 거동 가능", status: "상담 확정" },
    { id: "c2", date: ymd(dayOffset(2)), time: "14:00", name: "오재훈", phone: "010-7712-0458", relation: "아들", grade: "2등급", note: "뇌졸중 후 재활 중, 휠체어 사용", status: "새 신청" },
    { id: "c3", date: ymd(dayOffset(3)), time: "11:00", name: "신혜원", phone: "010-3307-8812", relation: "며느리", grade: "등급 신청 중", note: "입소 시기 내년 2월 희망", status: "새 신청" },
    { id: "c4", date: ymd(dayOffset(-2)), time: "15:30", name: "배윤정", phone: "010-5521-9067", relation: "딸", grade: "4등급", note: "1인실 문의", status: "상담 완료" },
  ];
}
export const CONSULT_TIMES = ["10:30", "11:00", "14:00", "15:30", "16:30"];
