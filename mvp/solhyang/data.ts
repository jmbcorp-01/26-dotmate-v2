import { dayOffset, rng, ymd } from "../shared/store";

export type Prog = { id: string; ko: string; en: string; price: number; days: number[]; nights: number; cap: number; koDesc: string; enDesc: string; img: "tea" | "walk" | "meal" };
export const PROGS: Prog[] = [
  { id: "rest", ko: "휴식형 1박 2일", en: "Rest · 1 night", price: 70000, days: [0, 1, 2, 3, 4, 5], nights: 1, cap: 26, koDesc: "예불과 공양 시간 말고는 정해진 일정이 없습니다. 쉬러 오세요.", enDesc: "Only chanting and meals are set. The rest of the time is yours.", img: "walk" },
  { id: "exp", ko: "체험형 1박 2일", en: "Experience · 1 night", price: 90000, days: [6], nights: 1, cap: 26, koDesc: "108배, 연꽃등 만들기, 스님과의 차담, 새벽 숲길 걷기.", enDesc: "108 bows, lotus lantern making, tea with a monk, dawn forest walk.", img: "tea" },
  { id: "day", ko: "당일형 3시간", en: "Day · 3 hours", price: 30000, days: [0, 6], nights: 0, cap: 20, koDesc: "사찰 안내, 발우공양, 차담. 오전 10시에 시작합니다.", enDesc: "Temple tour, monastic meal and tea. Starts at 10 a.m.", img: "meal" },
];

export type Room = { id: string; name: string; cap: number; kind: "1인실" | "2인실" | "4인실" | "단체실" };
export const ROOMS: Room[] = [
  { id: "r1", name: "송운당 1", cap: 2, kind: "2인실" },
  { id: "r2", name: "송운당 2", cap: 2, kind: "2인실" },
  { id: "r3", name: "송운당 3", cap: 2, kind: "2인실" },
  { id: "r4", name: "송운당 4", cap: 2, kind: "2인실" },
  { id: "r5", name: "죽림당 1", cap: 4, kind: "4인실" },
  { id: "r6", name: "죽림당 2", cap: 4, kind: "4인실" },
  { id: "r7", name: "죽림당 3", cap: 4, kind: "4인실" },
  { id: "r8", name: "청향실", cap: 1, kind: "1인실" },
  { id: "r9", name: "백향실", cap: 1, kind: "1인실" },
  { id: "r10", name: "운수당", cap: 12, kind: "단체실" },
];

export type Booking = { id: string; prog: string; date: string; name: string; country: string; people: number; group: "혼자" | "가족·연인" | "친구" | "단체"; gender: "여" | "남" | "혼성"; phone: string; diet?: string; room?: string; status: "확정" | "취소" };

const KO = ["김지현", "이수민", "박서준", "최유나", "정민호", "강하은", "조은서", "윤태호", "장보람", "임지우", "한세영", "오민지", "서동현", "신예린", "권나래", "황준영"];
const EN: [string, string][] = [["Emma Laurent", "프랑스"], ["Lukas Meyer", "독일"], ["Sarah Collins", "미국"], ["Kenji Sato", "일본"], ["Olivia Brown", "영국"], ["Mateo García", "스페인"], ["Chloe Martin", "캐나다"], ["Lin Wei", "대만"]];
const DIET = ["오신채 제외", "견과류 알레르기", "글루텐 없이", ""];

export function seedBookings(): Booking[] {
  const r = rng(17);
  const out: Booking[] = [];
  let k = 0;
  for (let d = -3; d <= 21; d++) {
    const day = dayOffset(d);
    const date = ymd(day);
    for (const p of PROGS) {
      if (!p.days.includes(day.getDay())) continue;
      let filled = 0;
      const target = Math.floor(p.cap * (d < 7 ? 0.55 + r() * 0.4 : 0.15 + r() * 0.35));
      while (filled < target) {
        const foreign = r() < 0.35;
        const g = r();
        const group: Booking["group"] = g < 0.35 ? "혼자" : g < 0.7 ? "가족·연인" : g < 0.92 ? "친구" : "단체";
        const people = group === "혼자" ? 1 : group === "단체" ? 6 + Math.floor(r() * 5) : 2 + Math.floor(r() * 2);
        if (filled + people > p.cap) break;
        const [en, country] = EN[Math.floor(r() * EN.length)];
        out.push({
          id: "B" + (4100 + k++),
          prog: p.id,
          date,
          name: foreign ? en : KO[Math.floor(r() * KO.length)],
          country: foreign ? country : "한국",
          people,
          group,
          gender: group === "가족·연인" ? "혼성" : r() < 0.6 ? "여" : "남",
          phone: foreign ? "+" + (33 + Math.floor(r() * 50)) + " " + (600000000 + Math.floor(r() * 99999999)) : `010-${2000 + Math.floor(r() * 7999)}-${1000 + Math.floor(r() * 8999)}`,
          diet: r() < 0.25 ? DIET[Math.floor(r() * 3)] : undefined,
          status: "확정",
        });
        filled += people;
      }
    }
  }
  return out;
}
